import React, { useState, useEffect } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  Download,
  Play,
  Code2,
  Eye,
  Terminal,
  ExternalLink,
  Sparkles,
  Columns,
  Loader2,
  Send,
  Sun,
  Moon,
} from 'lucide-react';
import { api } from '../services/api';

export interface ArtifactData {
  title: string;
  content: string;
  language: string;
}

interface ArtifactCanvasModalProps {
  artifact: ArtifactData | null;
  onClose: () => void;
  onOpenInCodeLab?: (code: string, language: string) => void;
  isSplitView?: boolean;
  onToggleSplitView?: () => void;
  language?: string;
}

export const ArtifactCanvasModal: React.FC<ArtifactCanvasModalProps> = ({
  artifact,
  onClose,
  onOpenInCodeLab,
  isSplitView = false,
  onToggleSplitView,
  language = 'en',
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [editableCode, setEditableCode] = useState(artifact?.content || '');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [executionOutput, setExecutionOutput] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [previewLight, setPreviewLight] = useState(false);

  // ChatGPT Canvas AI Refinement bar
  const [refinePrompt, setRefinePrompt] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);

  useEffect(() => {
    if (!artifact) return;
    setEditableCode(artifact.content);
    setExecutionOutput(null);
    setRefineError(null);
    const isHtmlOrSvg = ['html', 'htm', 'svg', 'xml'].includes(artifact.language.toLowerCase());
    setActiveTab(isHtmlOrSvg ? 'preview' : 'code');
  }, [artifact]);

  useEffect(() => {
    if (!artifact) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else if (!isSplitView) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [artifact, isFullscreen, isSplitView, onClose]);

  if (!artifact) return null;

  const isHtml = ['html', 'htm'].includes(artifact.language.toLowerCase());
  const isSvg = artifact.language.toLowerCase() === 'svg' || editableCode.trim().startsWith('<svg');
  const isRunnable = ['javascript', 'js', 'typescript', 'ts', 'python', 'py'].includes(
    artifact.language.toLowerCase()
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(editableCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const extMap: Record<string, string> = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      html: 'html',
      svg: 'svg',
      json: 'json',
      csv: 'csv',
      sql: 'sql',
      markdown: 'md',
    };
    const ext = extMap[artifact.language.toLowerCase()] || 'txt';

    const blob = new Blob([editableCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${artifact.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setExecutionOutput(null);
    try {
      const res = await api.runCode(artifact.language, editableCode);
      if (res.error) {
        setExecutionOutput(`[Execution Error]: ${res.error}`);
      } else {
        const logs = Array.isArray(res.logs) ? res.logs.join('\n') : res.logs || '';
        const ret =
          res.returnValue !== undefined
            ? `[Return]: ${res.returnValue}`
            : res.result !== undefined
            ? `[Return]: ${JSON.stringify(res.result, null, 2)}`
            : '';
        setExecutionOutput(logs ? `${logs}\n${ret}` : ret || 'Executed successfully.');
      }
    } catch (err: any) {
      setExecutionOutput(`[Failed to run code]: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleRefine = async (instructionText?: string) => {
    const instruction = (instructionText || refinePrompt).trim();
    if (!instruction || isRefining) return;
    setIsRefining(true);
    setRefineError(null);
    try {
      const res = await api.refineCanvas(editableCode, artifact.language, instruction);
      if (res.error) {
        setRefineError(res.error);
      } else if (res.updatedCode) {
        setEditableCode(res.updatedCode);
        if (!instructionText) setRefinePrompt('');
      }
    } catch (e: any) {
      setRefineError(e.message || 'Failed to apply Canvas edit');
    } finally {
      setIsRefining(false);
    }
  };

  const generatePreviewDoc = () => {
    const bg = previewLight ? '#f8fafc' : '#0f172a';
    const fg = previewLight ? '#0f172a' : '#f8fafc';
    if (isSvg) {
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { margin: 0; padding: 24px; background: ${bg}; display: flex; align-items: center; justify-content: center; min-height: 100vh; color: ${fg}; font-family: sans-serif; }
    svg { max-width: 100%; max-height: 85vh; }
  </style>
</head>
<body>${editableCode}</body>
</html>`;
    }

    if (isHtml) {
      const trimmed = editableCode.trim().toLowerCase();
      return trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')
        ? editableCode
        : `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: ${bg}; color: ${fg}; padding: 1.5rem; }
  </style>
</head>
<body>
  ${editableCode}
</body>
</html>`;
    }

    return '';
  };

  const uzL = language === 'uz_latn';
  const uzC = language === 'uz_cyrl';
  const ru = language === 'ru';

  const quickEdits = [
    {
      label: uzL ? 'Optimizatsiya' : uzC ? 'Оптимизация' : ru ? 'Оптимизировать' : 'Optimize & Clean',
      prompt: 'Refactor and optimize for clarity, performance, and best practices.',
    },
    {
      label: uzL ? 'Izoh qoʻshish' : uzC ? 'Изоҳ қўшиш' : ru ? 'Комментарии' : 'Add Comments',
      prompt: 'Add clear, concise inline documentation and comments.',
    },
    {
      label: uzL ? 'Oʻzbekcha matn' : uzC ? 'Ўзбекча матн' : ru ? 'На русском' : 'Uzbek Labels',
      prompt: ru
        ? 'Translate visible UI labels and comments into clean Russian.'
        : 'Translate visible UI labels and comments into clean Uzbek (Lotin).',
    },
  ];

  const innerNode = (
    <div
      className={`animate-umidjon-modal-enter bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] flex flex-col overflow-hidden transition-all duration-200 ${
        isSplitView
          ? 'w-full h-full rounded-none border-l'
          : isFullscreen
          ? 'w-full h-full rounded-none'
          : 'w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl'
      }`}
    >
      {/* Top Header */}
      <div className="px-4 py-3 bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-black/5 dark:bg-white/10 text-[var(--text-primary)] shrink-0">
            <Code2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
              {artifact.title}
            </h2>
            <p className="text-[11px] font-mono text-[var(--text-muted)]">
              Canvas · {artifact.language}
            </p>
          </div>
        </div>

        {/* Action buttons & tabs */}
        <div className="flex items-center gap-1.5 shrink-0">
          {(isHtml || isSvg) && (
            <div className="flex items-center bg-black/5 dark:bg-white/5 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'preview'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('code')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'code'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Code</span>
              </button>
              {activeTab === 'preview' && (
                <button
                  type="button"
                  onClick={() => setPreviewLight((p) => !p)}
                  className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  title={previewLight ? 'Dark preview backdrop' : 'Light preview backdrop'}
                >
                  {previewLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
          )}

          {isRunnable && (
            <button
              type="button"
              onClick={handleRunCode}
              disabled={isRunning}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
              title="Run in sandbox"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>{isRunning ? 'Running...' : 'Run'}</span>
            </button>
          )}

          {onOpenInCodeLab && (
            <button
              type="button"
              onClick={() => {
                onOpenInCodeLab(editableCode, artifact.language);
                onClose();
              }}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 text-xs transition-colors whitespace-nowrap"
              title="Open in Coding Lab"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Lab</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            title="Copy"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>

          {onToggleSplitView && (
            <button
              type="button"
              onClick={onToggleSplitView}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors hidden lg:flex"
              title={isSplitView ? 'Pop out to modal' : 'Dock side-by-side'}
            >
              <Columns className="w-4 h-4" />
            </button>
          )}

          {!isSplitView && (
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            title="Close Canvas"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas Body */}
      <div className="flex-1 flex flex-col overflow-hidden relative bg-[var(--bg-canvas)]">
        {activeTab === 'preview' && (isHtml || isSvg) ? (
          <iframe
            title="Artifact Live Sandbox Preview"
            srcDoc={generatePreviewDoc()}
            sandbox="allow-scripts"
            className="w-full flex-1 border-0 bg-slate-950"
          />
        ) : (
          <div className="w-full h-full flex flex-col sm:flex-row overflow-hidden">
            <div className="flex-1 flex flex-col border-r border-[var(--border-subtle)] overflow-hidden">
              <div className="px-3.5 py-1.5 bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)] flex items-center justify-between tabular-nums">
                <span>Editable Workspace</span>
                <span>{editableCode.split('\n').length} lines</span>
              </div>
              <textarea
                value={editableCode}
                onChange={(e) => setEditableCode(e.target.value)}
                className="flex-1 w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] font-mono text-xs p-4 leading-relaxed outline-none resize-none"
                spellCheck={false}
              />
            </div>

            {isRunnable && (
              <div className="w-full sm:w-72 border-t sm:border-t-0 border-[var(--border-subtle)] flex flex-col bg-[var(--bg-sidebar)] shrink-0">
                <div className="px-3.5 py-1.5 border-b border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Console Output</span>
                </div>
                <div className="flex-1 p-3 font-mono text-xs overflow-y-auto whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">
                  {executionOutput ? (
                    <span className={executionOutput.includes('[Execution Error]') ? 'text-red-500' : 'text-emerald-500'}>
                      {executionOutput}
                    </span>
                  ) : (
                    <span className="text-[var(--text-muted)] italic">Click Run to execute.</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ChatGPT-style Ask AI to Refine Canvas Bar */}
      <div className="p-3 bg-[var(--bg-sidebar)] border-t border-[var(--border-subtle)] space-y-2 shrink-0">
        {refineError && (
          <div className="text-[11px] text-red-500 px-1">{refineError}</div>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          {quickEdits.map((q) => (
            <button
              key={q.label}
              type="button"
              disabled={isRefining}
              onClick={() => handleRefine(q.prompt)}
              className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:opacity-90 text-[11px] font-medium text-[var(--text-primary)] transition-opacity disabled:opacity-50"
            >
              {q.label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRefine();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Sparkles className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={refinePrompt}
              onChange={(e) => setRefinePrompt(e.target.value)}
              disabled={isRefining}
              placeholder={
                uzL
                  ? 'Kanvasni oʻzgartirish uchun buyruq yozing...'
                  : uzC
                  ? 'Канвасни ўзгартириш учун буйруқ ёзинг...'
                  : ru
                  ? 'Опишите, как улучшить или изменить холст...'
                  : "Ask UmidjonAi to modify this Canvas (e.g. 'Add error handling' or 'Improve layout')..."
              }
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={!refinePrompt.trim() || isRefining}
            className="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium disabled:opacity-40 flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            {isRefining ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>
              {isRefining
                ? uzL
                  ? 'Kutilmoqda...'
                  : uzC
                  ? 'Кутилмоқда...'
                  : ru
                  ? 'Применяю...'
                  : 'Editing...'
                : uzL
                ? 'Qoʻllash'
                : uzC
                ? 'Қўллаш'
                : ru
                ? 'Применить'
                : 'Apply'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );

  if (isSplitView) return innerNode;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6">
      {innerNode}
    </div>
  );
};
