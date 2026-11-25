import React, { useState, useEffect } from 'react';
import {
  Code2,
  Play,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  Copy,
  Check,
  Terminal,
  Sparkles,
  AlertTriangle,
  Wand2,
  MessageSquare,
} from 'lucide-react';
import { api } from '../services/api';

interface CodingLabViewProps {
  initialCode?: string;
  initialLanguage?: string;
  language?: string;
  onSendToChat?: (prompt: string) => void;
}

export const CodingLabView: React.FC<CodingLabViewProps> = ({
  initialCode,
  initialLanguage,
  language: uiLang = 'en',
  onSendToChat,
}) => {
  const [codeLang, setCodeLang] = useState(initialLanguage || 'javascript');
  const [code, setCode] = useState(
    initialCode ||
      `// UmidjonAi Vector Cosine Similarity Implementation
function calculateCosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
}

const v1 = [0.85, 0.12, 0.44, 0.76];
const v2 = [0.82, 0.10, 0.41, 0.79];
const similarity = calculateCosineSimilarity(v1, v2);

console.log("Cosine Similarity:", (similarity * 100).toFixed(2) + "%");
return similarity;`
  );

  useEffect(() => {
    if (initialCode !== undefined) {
      setCode(initialCode);
    }
    if (initialLanguage) {
      const langLower = initialLanguage.toLowerCase();
      if (['javascript', 'js'].includes(langLower)) setCodeLang('javascript');
      else if (['typescript', 'ts'].includes(langLower)) setCodeLang('typescript');
      else if (['python', 'py'].includes(langLower)) setCodeLang('python');
      else if (['sql'].includes(langLower)) setCodeLang('sql');
      else if (['json'].includes(langLower)) setCodeLang('json');
      else setCodeLang(langLower);
    }
  }, [initialCode, initialLanguage]);

  const [output, setOutput] = useState<string>('');
  const [execDurationMs, setExecDurationMs] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [auditResult, setAuditResult] = useState<any | null>(null);
  const [isAuditing, setIsAuditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const isUzLat = uiLang === 'uz_latn';
  const isUzCyr = uiLang === 'uz_cyrl';
  const isRu = uiLang === 'ru';

  const t = {
    title: isUzLat ? 'UmidjonAi Kod Laboratoriyasi' : isUzCyr ? 'UmidjonAi Код Лабораторияси' : isRu ? 'Код-лаборатория UmidjonAi' : 'UmidjonAi Coding Lab',
    copy: isUzLat ? 'Nusxalash' : isUzCyr ? 'Нусхалаш' : isRu ? 'Копировать' : 'Copy',
    copied: isUzLat ? 'Nusxalandi' : isUzCyr ? 'Нусхаланди' : isRu ? 'Скопировано' : 'Copied',
    audit: isUzLat ? 'AI Xavfsizlik Auditi' : isUzCyr ? 'AI Хавфсизлик Аудити' : isRu ? 'AI Аудит кода' : 'AI Security Audit',
    auditing: isUzLat ? 'Tekshirilmoqda...' : isUzCyr ? 'Текширилмоқда...' : isRu ? 'Проверка...' : 'Auditing...',
    run: isUzLat ? 'Kodni ishlatish' : isUzCyr ? 'Кодни ишлатиш' : isRu ? 'Запустить' : 'Run Code',
    explainChat: isUzLat ? 'Chatda tushuntirish' : isUzCyr ? 'Чатда тушунтириш' : isRu ? 'Разобрать в чате' : 'Explain in Chat',
    consoleTitle: isUzLat ? 'Bajarilish natijasi (stdout)' : isUzCyr ? 'Бажарилиш натижаси (stdout)' : isRu ? 'Консоль вывода (stdout)' : 'Execution Console (stdout)',
    consolePlaceholder: isUzLat
      ? 'Natijani ko‘rish uchun "Kodni ishlatish" tugmasini bosing (JS, TS va SQL real rejimda ishlaydi)...'
      : isUzCyr
      ? 'Натижани кўриш учун "Кодни ишлатиш" тугмасини босинг...'
      : isRu
      ? 'Нажмите «Запустить», чтобы увидеть вывод (JS, TS и SQL выполняются в реальном времени)...'
      : 'Click "Run Code" to execute JavaScript, TypeScript, or live SQL queries...',
    auditTitle: isUzLat ? 'Senior AI Kod Auditi' : isUzCyr ? 'Senior AI Код Аудити' : isRu ? 'Отчёт AI-аудита' : 'Senior AI Code Audit',
    timeComp: isUzLat ? 'Vaqt murakkabligi' : isUzCyr ? 'Вақт мураккаблиги' : isRu ? 'Временная сложность' : 'Time Complexity',
    spaceComp: isUzLat ? 'Xotira murakkabligi' : isUzCyr ? 'Хотира мураккаблиги' : isRu ? 'Пространственная сложность' : 'Space Complexity',
    secFindings: isUzLat ? 'Xavfsizlik tekshiruvi' : isUzCyr ? 'Хавфсизлик текшируви' : isRu ? 'Безопасность' : 'Security Check',
    suggestions: isUzLat ? 'Optimallashtirish tavsiyalari' : isUzCyr ? 'Оптималлаштириш тавсиялари' : isRu ? 'Рекомендации' : 'Optimization Suggestions',
    applyFix: isUzLat ? 'Yaxshilangan kodni qo‘llash' : isUzCyr ? 'Яхшиланган кодни қўллаш' : isRu ? 'Применить улучшенный код' : 'Apply Optimized Code',
  };

  const handleRun = async () => {
    setIsRunning(true);
    setOutput('');
    setExecDurationMs(null);
    try {
      const res = await api.runCode(codeLang, code);
      if (typeof res.durationMs === 'number') setExecDurationMs(res.durationMs);
      if (res.error) {
        setOutput(`[Execution Error]: ${res.error}`);
      } else {
        setOutput(
          res.logs +
            (res.returnValue !== undefined ? `\n\n→ Return value: ${res.returnValue}` : '')
        );
      }
    } catch (e: any) {
      setOutput(`Error: ${e.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleAudit = async () => {
    setIsAuditing(true);
    setAuditResult(null);
    try {
      const res = await api.auditCode(codeLang, code);
      if (res?.error) {
        setOutput(`[Audit Error]: ${res.error}`);
      } else {
        setAuditResult(res);
      }
    } catch (e: any) {
      setOutput(`[Audit Failed]: ${e.message || 'Unknown error'}`);
    } finally {
      setIsAuditing(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const templates: Record<string, string> = {
    javascript: `// Vector Cosine Similarity
function cosineSimilarity(a, b) {
  let dot = 0, nA = 0, nB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    nA += a[i] * a[i];
    nB += b[i] * b[i];
  }
  return dot / (Math.sqrt(nA) * Math.sqrt(nB));
}
console.log("Similarity:", cosineSimilarity([1, 0, 1], [1, 0.1, 0.9]).toFixed(4));`,
    typescript: `// Strict TypeScript Pipeline (transpiled & run live via esbuild)
interface DataPacket {
  id: string;
  payload: number[];
  timestamp: number;
}

function summarizePackets(packets: DataPacket[]): { count: number; total: number } {
  const total = packets.reduce((acc, p) => acc + p.payload.reduce((s, n) => s + n, 0), 0);
  return { count: packets.length, total };
}

const sample: DataPacket[] = [
  { id: 'pkt_1', payload: [10, 20, 30], timestamp: Date.now() },
  { id: 'pkt_2', payload: [15, 25], timestamp: Date.now() }
];
console.log("Pipeline verified:", summarizePackets(sample));`,
    sql: `-- Execute real read-only SQL against UmidjonAi World Knowledge Registry
SELECT id, name, category, coverage, status FROM knowledge_sources;`,
    python: `# Python 3.12 Asynchronous Agent Task Runner
import asyncio

async def fetch_embeddings(query: str):
    await asyncio.sleep(0.05)
    return {"query": query, "vector_dim": 1536}

async def main():
    res = await fetch_embeddings("UmidjonAi architecture")
    print("Embedding payload:", res)

asyncio.run(main())`,
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      setCode(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const lineCount = code.split('\n').length;

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full ui-canvas-ambient text-[var(--text-primary)] overflow-hidden">
      {/* Left: Code Editor */}
      <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] p-4 sm:p-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="font-display text-sm font-bold text-[var(--text-primary)] tracking-tight">
              {t.title}
            </span>

            <select
              value={codeLang}
              onChange={(e) => {
                setCodeLang(e.target.value);
                if (templates[e.target.value]) setCode(templates[e.target.value]);
              }}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1 text-xs font-mono text-[var(--text-primary)] focus:outline-none"
            >
              <option value="javascript">JavaScript (Live Sandbox)</option>
              <option value="typescript">TypeScript (Live esbuild)</option>
              <option value="sql">SQL (Live UmidjonAi DB)</option>
              <option value="python">Python 3 (Static + Audit)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyCode}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-medium flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.copied : t.copy}</span>
            </button>

            {onSendToChat && (
              <button
                type="button"
                onClick={() =>
                  onSendToChat(
                    `Review, explain, and suggest architectural improvements for this ${codeLang} code:\n\`\`\`${codeLang}\n${code}\n\`\`\``
                  )
                }
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{t.explainChat}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleAudit}
              disabled={isAuditing}
              className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-primary)] text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isAuditing ? t.auditing : t.audit}</span>
            </button>

            <button
              type="button"
              onClick={handleRun}
              disabled={isRunning}
              className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-semibold flex items-center gap-1.5 transition-opacity whitespace-nowrap disabled:opacity-50"
            >
              {isRunning ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{t.run}</span>
            </button>
          </div>
        </div>

        {/* Code Textarea with Gutter */}
        <div className="flex-1 flex rounded-xl bg-[var(--bg-sidebar)] border border-[var(--border-subtle)] overflow-hidden focus-within:border-[var(--accent)]/60">
          <div className="py-3.5 px-2.5 bg-black/[0.02] dark:bg-white/[0.02] border-r border-[var(--border-subtle)] select-none text-right font-mono text-[11px] leading-relaxed text-[var(--text-muted)] tabular-nums overflow-hidden shrink-0 min-w-[2.5rem]">
            {Array.from({ length: lineCount }).map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            className="flex-1 h-full bg-transparent p-3.5 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] resize-none focus:outline-none leading-relaxed"
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
          <span>{lineCount} lines · {code.length} chars</span>
          <span>Ctrl+Enter · Run · Tab · Indent</span>
        </div>
      </div>

      {/* Right: Output Console & AI Audit */}
      <div className="w-full lg:w-[460px] flex flex-col bg-[var(--bg-sidebar)] p-4 sm:p-5 overflow-y-auto space-y-4 shrink-0">
        <div className="flex-1 flex flex-col min-h-[200px]">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-2">
            <span className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <Terminal className="w-4 h-4" />
              <span>{t.consoleTitle}</span>
            </span>
            <div className="flex items-center gap-2">
              {execDurationMs !== null && (
                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">{execDurationMs} ms</span>
              )}
              {output && (
                <button
                  type="button"
                  onClick={() => {
                    setOutput('');
                    setExecDurationMs(null);
                  }}
                  className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] underline-offset-2 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] whitespace-pre-wrap overflow-y-auto leading-relaxed">
            {output || <span className="text-[var(--text-muted)] font-sans">{t.consolePlaceholder}</span>}
          </div>
        </div>

        {/* AI Audit Report */}
        {auditResult && (
          <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
              <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.auditTitle}</span>
              </span>
              <span className="text-xs font-mono font-bold text-emerald-500 tabular-nums">
                Grade: {auditResult.rating || 'A'}
              </span>
            </div>

            {auditResult.complexity && (
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)] text-[11px] font-sans block">{t.timeComp}</span>
                  <span className="text-[var(--text-primary)] font-semibold tabular-nums">
                    {auditResult.complexity.time || 'O(n)'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)] text-[11px] font-sans block">{t.spaceComp}</span>
                  <span className="text-[var(--text-primary)] font-semibold tabular-nums">
                    {auditResult.complexity.space || 'O(1)'}
                  </span>
                </div>
              </div>
            )}

            {Array.isArray(auditResult.security_findings) && auditResult.security_findings.length > 0 && (
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)] block mb-1.5">
                  {t.secFindings}
                </span>
                <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
                  {auditResult.security_findings.map((item: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(auditResult.suggestions) && auditResult.suggestions.length > 0 && (
              <div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)] block mb-1.5">
                  {t.suggestions}
                </span>
                <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
                  {auditResult.suggestions.map((item: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {auditResult.improved_code && (
              <button
                type="button"
                onClick={() => setCode(auditResult.improved_code)}
                className="w-full py-2 px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>{t.applyFix}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
