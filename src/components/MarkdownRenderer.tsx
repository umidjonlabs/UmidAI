import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Play,
  ExternalLink,
  Code2,
  Eye,
  Table,
  BarChart3,
  TrendingUp,
  Download,
  Image as ImageIcon,
  Maximize2,
  X,
  Loader2,
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Info,
} from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  onOpenInCodeLab?: (code: string, language: string) => void;
  onOpenArtifact?: (artifact: { title: string; content: string; language: string }) => void;
}

const GeneratedImageCard: React.FC<{
  rawJson: string;
  onOpenArtifact?: (artifact: { title: string; content: string; language: string }) => void;
}> = ({ rawJson, onOpenArtifact }) => {
  const [downloading, setDownloading] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomed(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomed]);

  let parsed: { title?: string; aspectRatio?: string; svg?: string } | null = null;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    parsed = null;
  }

  const svg = parsed?.svg || '';
  if (!parsed || !svg.includes('<svg') || !svg.includes('</svg>')) {
    return (
      <div className="my-2 w-full max-w-md ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex items-center justify-center gap-2.5 text-xs text-[var(--text-muted)]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Rendering visual...</span>
      </div>
    );
  }

  const title = parsed.title || 'Generated Image';
  const ratio = parsed.aspectRatio || '1:1';
  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  const containerWidth =
    ratio === '16:9'
      ? 'max-w-2xl'
      : ratio === '4:3'
      ? 'max-w-xl'
      : ratio === '9:16'
      ? 'max-w-xs'
      : 'max-w-md';

  const aspectClass =
    ratio === '16:9'
      ? 'aspect-video'
      : ratio === '4:3'
      ? 'aspect-[4/3]'
      : ratio === '9:16'
      ? 'aspect-[9/16]'
      : 'aspect-square';

  const downloadSvg = () => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^\w-]+/g, '_').slice(0, 32) || 'umidjonai_art'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    setDownloading(true);
    const img = new Image();
    img.onload = () => {
      const w = ratio === '16:9' ? 1600 : ratio === '4:3' ? 1440 : ratio === '9:16' ? 900 : 1200;
      const h = ratio === '16:9' ? 900 : ratio === '4:3' ? 1080 : ratio === '9:16' ? 1600 : 1200;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${title.replace(/[^\w-]+/g, '_').slice(0, 32) || 'umidjonai_image'}.png`;
            a.click();
            URL.revokeObjectURL(url);
          }
          setDownloading(false);
        }, 'image/png');
      } else {
        setDownloading(false);
      }
    };
    img.onerror = () => setDownloading(false);
    img.src = dataUri;
  };

  return (
    <>
      <div className={`my-2 w-full ${containerWidth} rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm`}>
        <div
          onClick={() => setZoomed(true)}
          className={`relative group w-full overflow-hidden bg-[var(--bg-canvas)] cursor-zoom-in ${aspectClass}`}
        >
          <img
            src={dataUri}
            alt={title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain block"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoomed(true);
            }}
            className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/65 text-white hover:bg-black/80"
            title="Expand preview"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <ImageIcon className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="font-medium text-[var(--text-primary)] truncate">{title}</span>
            <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0 tabular-nums">{ratio}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={downloadPng}
              disabled={downloading}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-[11px] font-medium transition-opacity whitespace-nowrap shrink-0"
            >
              <Download className="w-3 h-3" />
              <span>{downloading ? '...' : 'PNG'}</span>
            </button>
            <button
              type="button"
              onClick={downloadSvg}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-primary)] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <span>SVG</span>
            </button>
            {onOpenArtifact && (
              <button
                type="button"
                onClick={() => onOpenArtifact({ title, content: svg, language: 'svg' })}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border-subtle)] hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-primary)] text-[11px] font-medium transition-colors shrink-0"
                title="Canvas"
              >
                <Eye className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {zoomed && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 gap-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl flex items-center justify-between text-white text-xs px-1"
          >
            <span className="font-medium truncate pr-4">{title}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={downloadPng}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-slate-900 font-medium hover:bg-slate-100 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={downloadSvg}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/15 text-white hover:bg-white/25 transition-colors"
              >
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="p-1.5 rounded-lg bg-white/15 text-white hover:bg-white/25 transition-colors"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <img
            src={dataUri}
            alt={title}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="animate-umidjon-modal-enter max-w-full max-h-[82vh] rounded-2xl shadow-2xl object-contain bg-[#0d0f12]"
          />
        </div>
      )}
    </>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  onOpenInCodeLab,
  onOpenArtifact,
}) => {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const [svgCodeViewIdx, setSvgCodeViewIdx] = useState<Record<number, boolean>>({});

  const handleCopyCode = (codeText: string, idx: number) => {
    navigator.clipboard.writeText(codeText);
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  const handleDownloadCode = (codeText: string, language: string, idx: number) => {
    const extMap: Record<string, string> = {
      typescript: 'ts',
      ts: 'ts',
      tsx: 'tsx',
      javascript: 'js',
      js: 'js',
      jsx: 'jsx',
      python: 'py',
      py: 'py',
      sql: 'sql',
      html: 'html',
      htm: 'html',
      css: 'css',
      json: 'json',
      markdown: 'md',
      md: 'md',
      bash: 'sh',
      sh: 'sh',
      shell: 'sh',
      yaml: 'yml',
      yml: 'yml',
      svg: 'svg',
      xml: 'xml',
      csv: 'csv',
    };
    const normLang = (language || 'txt').toLowerCase().trim();
    const ext = extMap[normLang] || 'txt';
    const blob = new Blob([codeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `umidjonai_snippet_${idx + 1}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="space-y-3 text-[15px] leading-[1.68] text-[var(--text-primary)] select-text">
      {blocks.map((block, idx) => {
        if (block.type === 'code' && block.language === 'generated-image') {
          return <GeneratedImageCard key={idx} rawJson={block.content} onOpenArtifact={onOpenArtifact} />;
        }
        if (block.type === 'math') {
          return (
            <div
              key={idx}
              className="my-3 px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center overflow-x-auto font-mono text-[15px] text-[var(--text-primary)] leading-relaxed"
            >
              {renderMathNodes(block.content)}
            </div>
          );
        }
        if (block.type === 'code') {
          const isSvgDiagram =
            block.language.toLowerCase() === 'svg' &&
            block.content.includes('<svg') &&
            block.content.includes('</svg>');
          const showingSvgPreview = isSvgDiagram && !svgCodeViewIdx[idx];
          const svgDataUri = isSvgDiagram
            ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(block.content)}`
            : '';

          return (
            <div
              key={idx}
              className="my-3.5 ui-card-shell overflow-hidden border border-[var(--border-subtle)] bg-[#0b0e14] font-mono text-xs"
            >
              {/* Code Header */}
              <div className="flex items-center justify-between px-3.5 py-2 bg-[#12161f] border-b border-white/10 text-slate-300">
                <div className="flex items-center gap-2">
                  <Code2 className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium text-[11px] text-slate-200">
                    {block.language || 'text'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isSvgDiagram && (
                    <button
                      type="button"
                      onClick={() =>
                        setSvgCodeViewIdx((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white text-[11px] transition-colors"
                    >
                      {showingSvgPreview ? (
                        <>
                          <Code2 className="w-3 h-3" />
                          <span>Code</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3" />
                          <span>Preview</span>
                        </>
                      )}
                    </button>
                  )}
                  {onOpenArtifact && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenArtifact({
                          title: `${block.language || 'code'}_artifact_${idx + 1}`,
                          content: block.content,
                          language: block.language || 'javascript',
                        })
                      }
                      className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white text-[11px] transition-colors"
                      title="Open in Side-by-Side Canvas"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Canvas</span>
                    </button>
                  )}
                  {onOpenInCodeLab && !isSvgDiagram && (
                    <button
                      type="button"
                      onClick={() => onOpenInCodeLab(block.content, block.language || 'javascript')}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white text-[11px] transition-colors"
                      title="Run in Coding Lab"
                    >
                      <Play className="w-3 h-3" />
                      <span>Run</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownloadCode(block.content, block.language, idx)}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                    title="Download file"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(block.content, idx)}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-white text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                  >
                    {copiedCodeIdx === idx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* SVG Live Preview or Code Content */}
              {showingSvgPreview ? (
                <div className="p-4 bg-white dark:bg-[#0d0f12] flex items-center justify-center">
                  <img
                    src={svgDataUri}
                    alt="SVG diagram"
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-[380px] object-contain"
                  />
                </div>
              ) : (
                <div className="p-3.5 overflow-x-auto flex text-[12.5px] leading-relaxed">
                  <div className="pr-3 select-none text-slate-600 text-right font-mono text-[11px] border-r border-white/10 tabular-nums">
                    {block.content.split('\n').map((_, lineIdx) => (
                      <div key={lineIdx}>{lineIdx + 1}</div>
                    ))}
                  </div>
                  <pre className="pl-3.5 text-slate-100 flex-1 font-mono">{block.content}</pre>
                </div>
              )}
            </div>
          );
        }

        if (block.type === 'table') {
          return (
            <InteractiveTableChart
              key={idx}
              headers={block.headers}
              rows={block.rows}
            />
          );
        }

        if (block.type === 'heading') {
          const Tag = `h${block.level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
          const classNames =
            block.level === 1
              ? 'font-display text-xl font-bold text-[var(--text-primary)] mt-5 mb-2 pb-1.5 border-b border-[var(--border-subtle)]'
              : block.level === 2
              ? 'font-display text-lg font-semibold text-[var(--text-primary)] mt-4 mb-1.5'
              : 'font-display text-[15px] font-semibold text-[var(--text-primary)] mt-3 mb-1';

          return (
            <Tag key={idx} className={classNames}>
              {renderInlineFormatted(block.content)}
            </Tag>
          );
        }

        if (block.type === 'list') {
          if (block.ordered) {
            return (
              <ol key={idx} className="my-2 space-y-1.5 pl-5 list-decimal marker:text-[var(--text-muted)]">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="text-[15px] leading-[1.65] pl-1">
                    {renderInlineFormatted(item)}
                  </li>
                ))}
              </ol>
            );
          }
          const hasTasks = block.items.some((item) => /^\[[ xX]\]\s+/.test(item));
          return (
            <ul
              key={idx}
              className={`my-2 space-y-1.5 ${hasTasks ? 'pl-1 list-none' : 'pl-5 list-disc marker:text-[var(--text-muted)]'}`}
            >
              {block.items.map((item, itemIdx) => {
                const taskMatch = item.match(/^\[([ xX])\]\s+([\s\S]+)$/);
                if (taskMatch) {
                  const checked = taskMatch[1].toLowerCase() === 'x';
                  return (
                    <li key={itemIdx} className="flex items-start gap-2.5 text-[15px] leading-[1.65]">
                      <span
                        aria-hidden="true"
                        className={`mt-1 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          checked
                            ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-500'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" />}
                      </span>
                      <span className={checked ? 'opacity-80' : ''}>{renderInlineFormatted(taskMatch[2])}</span>
                    </li>
                  );
                }
                return (
                  <li key={itemIdx} className="text-[15px] leading-[1.65] pl-1">
                    {renderInlineFormatted(item)}
                  </li>
                );
              })}
            </ul>
          );
        }

        if (block.type === 'blockquote') {
          const text = block.content.trim();
          const isWarn = /^(⚠️|!|WARNING:|ESLATMA:|ДИҚҚАТ:|ВНИМАНИЕ:)/i.test(text);
          const isTip = /^(💡|TIP:|MASLAHAT:|СОВЕТ:)/i.test(text);
          const isSuccess = /^(✅|✓|SUCCESS:|TAYYOR:|ГОТОВО:)/i.test(text);
          const isInfo = /^(📌|ℹ️|NOTE:|ESLATMA\b|QAYD:|ПРИМЕЧАНИЕ:)/i.test(text);
          const CalloutIcon = isWarn
            ? AlertTriangle
            : isTip
            ? Lightbulb
            : isSuccess
            ? CheckCircle2
            : isInfo
            ? Info
            : null;
          const calloutStyle = isWarn
            ? 'border-amber-500/35 bg-amber-500/[0.07] text-[var(--text-primary)]'
            : isTip
            ? 'border-[var(--accent)]/35 bg-[var(--accent)]/[0.06] text-[var(--text-primary)]'
            : isSuccess
            ? 'border-emerald-500/35 bg-emerald-500/[0.07] text-[var(--text-primary)]'
            : isInfo
            ? 'border-sky-500/35 bg-sky-500/[0.07] text-[var(--text-primary)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]';
          const iconTint = isWarn
            ? 'text-amber-500'
            : isTip
            ? 'text-[var(--accent)]'
            : isSuccess
            ? 'text-emerald-500'
            : 'text-sky-500';
          return (
            <blockquote
              key={idx}
              className={`my-2.5 border px-4 py-2.5 text-sm rounded-xl flex items-start gap-2.5 leading-relaxed ${calloutStyle}`}
            >
              {CalloutIcon && <CalloutIcon className={`w-4 h-4 shrink-0 mt-0.5 ${iconTint}`} />}
              <div className="min-w-0 flex-1">{renderInlineFormatted(block.content)}</div>
            </blockquote>
          );
        }

        if (block.type === 'hr') {
          return <hr key={idx} className="my-4 border-[var(--border-subtle)]" />;
        }

        return (
          <p key={idx} className="leading-[1.65]">
            {renderInlineFormatted(block.content)}
          </p>
        );
      })}
    </div>
  );
};

interface InteractiveTableChartProps {
  headers: string[];
  rows: string[][];
}

const InteractiveTableChart: React.FC<InteractiveTableChartProps> = ({ headers, rows }) => {
  const [mode, setMode] = useState<'table' | 'bar' | 'line'>('table');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedCol, setSelectedCol] = useState<number>(() => {
    for (let c = 1; c < headers.length; c++) {
      const nums = rows
        .map((r) => parseFloat((r[c] || '').replace(/[^0-9.-]/g, '')))
        .filter((n) => !isNaN(n));
      if (nums.length >= rows.length * 0.4) return c;
    }
    return 1;
  });

  const handleSort = (colIdx: number) => {
    if (sortCol !== colIdx) {
      setSortCol(colIdx);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortCol(null);
    }
  };

  const sortedRows = React.useMemo(() => {
    if (sortCol === null) return rows;
    return [...rows].sort((a, b) => {
      const rawA = (a[sortCol] || '').replace(/\*\*|`|\*|~~/g, '').trim();
      const rawB = (b[sortCol] || '').replace(/\*\*|`|\*|~~/g, '').trim();
      const numA = parseFloat(rawA.replace(/[^0-9.-]/g, ''));
      const numB = parseFloat(rawB.replace(/[^0-9.-]/g, ''));
      const bothNumeric = !isNaN(numA) && !isNaN(numB) && /^-?[\d,.\s%$€£]+$/.test(rawA) && /^-?[\d,.\s%$€£]+$/.test(rawB);
      const cmp = bothNumeric ? numA - numB : rawA.localeCompare(rawB);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortCol, sortDir]);

  const numericColumns = headers
    .map((h, i) => {
      if (i === 0) return null;
      const nums = rows
        .map((r) => parseFloat((r[i] || '').replace(/[^0-9.-]/g, '')))
        .filter((n) => !isNaN(n));
      return nums.length >= rows.length * 0.4 ? { index: i, name: h } : null;
    })
    .filter(Boolean) as { index: number; name: string }[];

  const hasChart = numericColumns.length > 0 && rows.length > 1;

  const data = rows.map((r, i) => {
    const raw = r[selectedCol] || '0';
    const num = parseFloat(raw.replace(/[^0-9.-]/g, '')) || 0;
    const label = r[0] || `Item ${i + 1}`;
    return { label, value: num, raw };
  });

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const minVal = Math.min(...data.map((d) => d.value), 0);

  const downloadCsv = () => {
    const escapeCell = (val: string) => {
      const cleaned = (val ?? '').replace(/\*\*|`|\*|~~/g, '').trim();
      return /[",\n]/.test(cleaned) ? `"${cleaned.replace(/"/g, '""')}"` : cleaned;
    };
    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => headers.map((_, idx) => escapeCell(r[idx] || '')).join(',')),
    ].join('\n');
    const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `table_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-3.5 ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden font-sans">
      <div className="px-3.5 py-2 bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[var(--text-muted)] text-[11px] tabular-nums">
            {rows.length} rows · {headers.length} cols
          </span>
          {hasChart && (
            <select
              value={selectedCol}
              onChange={(e) => setSelectedCol(Number(e.target.value))}
              className="bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[11px] font-mono rounded-md px-2 py-0.5 focus:outline-none cursor-pointer"
            >
              {numericColumns.map((c) => (
                <option key={c.index} value={c.index}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {hasChart && (
            <div className="flex items-center gap-0.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-0.5 rounded-lg text-[11px]">
              <button
                type="button"
                onClick={() => setMode('table')}
                className={`flex items-center gap-1 px-2.5 py-0.5 rounded-md transition-colors ${
                  mode === 'table'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Table className="w-3 h-3" />
                <span>Table</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('bar')}
                className={`flex items-center gap-1 px-2.5 py-0.5 rounded-md transition-colors ${
                  mode === 'bar'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <BarChart3 className="w-3 h-3" />
                <span>Bar</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('line')}
                className={`flex items-center gap-1 px-2.5 py-0.5 rounded-md transition-colors ${
                  mode === 'line'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-medium'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <TrendingUp className="w-3 h-3" />
                <span>Trend</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:opacity-85 text-[11px] font-mono transition-opacity"
            title="Download CSV"
          >
            <Download className="w-3 h-3" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {mode === 'table' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-sans tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-[var(--text-primary)]">
                {headers.map((h, hIdx) => {
                  const isSorted = sortCol === hIdx;
                  return (
                    <th key={hIdx} className="p-0 font-semibold whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort(hIdx)}
                        className="w-full p-2.5 flex items-center gap-1.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-colors text-left group/th"
                        title="Sort column"
                      >
                        <span>{renderInlineFormatted(h)}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ChevronUp className="w-3 h-3 text-[var(--accent)] shrink-0" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-[var(--accent)] shrink-0" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-0 group-hover/th:opacity-45 shrink-0 transition-opacity" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
              {sortedRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="p-2.5 whitespace-nowrap">
                      {renderInlineFormatted(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {mode === 'bar' && (
        <div className="p-4 space-y-2.5">
          {data.map((item, idx) => {
            const pct = Math.max(
              4,
              Math.round(((item.value - minVal) / (maxVal - minVal || 1)) * 100)
            );
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="text-[var(--text-muted)] font-medium truncate max-w-xs">
                    {item.label}
                  </span>
                  <span className="text-[var(--text-primary)] font-semibold">{item.raw}</span>
                </div>
                <div className="w-full h-2.5 bg-black/5 dark:bg-white/10 rounded-sm overflow-hidden">
                  <div
                    className="h-full rounded-sm bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === 'line' && (
        <div className="p-4">
          <div className="h-44 w-full flex items-end gap-2 pt-6 pb-2 border-b border-[var(--border-subtle)] relative">
            {data.map((item, idx) => {
              const hPct = Math.max(
                8,
                Math.round(((item.value - minVal) / (maxVal - minVal || 1)) * 100)
              );
              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center h-full justify-end group/col"
                >
                  <span className="text-[10px] font-mono text-[var(--text-primary)] opacity-0 group-hover/col:opacity-100 transition-opacity mb-1 font-semibold tabular-nums">
                    {item.raw}
                  </span>
                  <div
                    className="w-full max-w-[28px] rounded-t-md bg-[var(--accent)] opacity-85 group-hover/col:opacity-100 transition-opacity"
                    style={{ height: `${hPct}%` }}
                  />
                  <span className="text-[10px] font-mono text-[var(--text-muted)] mt-2 truncate max-w-full text-center">
                    {item.label.slice(0, 10)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const LATEX_SYMBOLS: Record<string, string> = {
  '\\pm': '±',
  '\\mp': '∓',
  '\\times': '×',
  '\\div': '÷',
  '\\cdot': '·',
  '\\le': '≤',
  '\\leq': '≤',
  '\\ge': '≥',
  '\\geq': '≥',
  '\\neq': '≠',
  '\\ne': '≠',
  '\\approx': '≈',
  '\\equiv': '≡',
  '\\sim': '∼',
  '\\infty': '∞',
  '\\sum': '∑',
  '\\prod': '∏',
  '\\int': '∫',
  '\\iint': '∬',
  '\\oint': '∮',
  '\\partial': '∂',
  '\\nabla': '∇',
  '\\in': '∈',
  '\\notin': '∉',
  '\\subset': '⊂',
  '\\subseteq': '⊆',
  '\\supset': '⊃',
  '\\cup': '∪',
  '\\cap': '∩',
  '\\emptyset': '∅',
  '\\forall': '∀',
  '\\exists': '∃',
  '\\therefore': '∴',
  '\\because': '∵',
  '\\rightarrow': '→',
  '\\to': '→',
  '\\leftarrow': '←',
  '\\Rightarrow': '⇒',
  '\\Leftarrow': '⇐',
  '\\leftrightarrow': '↔',
  '\\Leftrightarrow': '⇔',
  '\\alpha': 'α',
  '\\beta': 'β',
  '\\gamma': 'γ',
  '\\delta': 'δ',
  '\\epsilon': 'ε',
  '\\varepsilon': 'ε',
  '\\zeta': 'ζ',
  '\\eta': 'η',
  '\\theta': 'θ',
  '\\iota': 'ι',
  '\\kappa': 'κ',
  '\\lambda': 'λ',
  '\\mu': 'μ',
  '\\nu': 'ν',
  '\\xi': 'ξ',
  '\\pi': 'π',
  '\\rho': 'ρ',
  '\\sigma': 'σ',
  '\\tau': 'τ',
  '\\phi': 'φ',
  '\\varphi': 'φ',
  '\\chi': 'χ',
  '\\psi': 'ψ',
  '\\omega': 'ω',
  '\\Gamma': 'Γ',
  '\\Delta': 'Δ',
  '\\Theta': 'Θ',
  '\\Lambda': 'Λ',
  '\\Xi': 'Ξ',
  '\\Pi': 'Π',
  '\\Sigma': 'Σ',
  '\\Phi': 'Φ',
  '\\Psi': 'Ψ',
  '\\Omega': 'Ω',
  '\\degree': '°',
  '\\circ': '∘',
  '\\angle': '∠',
  '\\perp': '⊥',
  '\\parallel': '∥',
};

function cleanLatexText(raw: string): string {
  let out = raw.trim();
  // Convert \frac{a}{b} (iteratively for simple nested braces)
  for (let i = 0; i < 3; i++) {
    out = out.replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
    out = out.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, '$1√($2)');
    out = out.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
    out = out.replace(/\\text\{([^{}]*)\}/g, '$1');
    out = out.replace(/\\mathrm\{([^{}]*)\}/g, '$1');
    out = out.replace(/\\mathbf\{([^{}]*)\}/g, '$1');
  }
  for (const [cmd, sym] of Object.entries(LATEX_SYMBOLS)) {
    out = out.split(cmd).join(sym);
  }
  out = out.replace(/\\left|\\right|\\,|\\;|\\!/g, '');
  return out.replace(/\s+/g, ' ').trim();
}

function renderMathNodes(expr: string): React.ReactNode {
  const cleaned = cleanLatexText(expr);
  const tokens: React.ReactNode[] = [];
  const regex = /(\^\{([^}]+)\}|\^([A-Za-z0-9+\-])|_\{([^}]+)\}|_([A-Za-z0-9+\-]))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = regex.exec(cleaned)) !== null) {
    if (match.index > last) {
      tokens.push(cleaned.slice(last, match.index));
    }
    const supVal = match[2] || match[3];
    const subVal = match[4] || match[5];
    if (supVal) {
      tokens.push(
        <sup key={`sup_${k++}`} className="text-[0.72em] leading-none">
          {supVal}
        </sup>
      );
    } else if (subVal) {
      tokens.push(
        <sub key={`sub_${k++}`} className="text-[0.72em] leading-none">
          {subVal}
        </sub>
      );
    }
    last = match.index + match[0].length;
  }
  if (last < cleaned.length) {
    tokens.push(cleaned.slice(last));
  }
  return tokens.length > 0 ? tokens : cleaned;
}

function renderInlineFormatted(text: string): React.ReactNode {
  if (!text) return null;

  const parts: React.ReactNode[] = [];
  let keyIdx = 0;

  const tokenRegex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\\\((.+?)\\\)|\$(?!\s)(?!\d[\d,.\s]*(?:\$|$))([^$\n]+?)(?<!\s)\$|\*\*([^*]+)\*\*|~~([^~]+)~~|\*([^*]+)\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      const label = match[2];
      const url = match[3];
      const isCitation = /^(\d+|arxiv|wiki|doi|crossref|source)/i.test(label);

      parts.push(
        <a
          key={keyIdx++}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-0.5 mx-0.5 font-medium transition-opacity ${
            isCitation
              ? 'text-[var(--text-muted)] underline decoration-[var(--border-subtle)] text-xs font-mono'
              : 'text-[var(--text-primary)] underline decoration-[var(--accent)] decoration-1.5 underline-offset-2 hover:opacity-75'
          }`}
        >
          <span>{label}</span>
          <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
        </a>
      );
    } else if (match[4]) {
      parts.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono text-[12.5px] mx-0.5"
        >
          {match[4]}
        </code>
      );
    } else if (match[5] || match[6]) {
      const mathExpr = match[5] || match[6];
      parts.push(
        <span
          key={keyIdx++}
          className="px-1 py-0.5 rounded bg-[var(--bg-surface)] font-mono text-[13.5px] text-[var(--text-primary)] mx-0.5"
        >
          {renderMathNodes(mathExpr)}
        </span>
      );
    } else if (match[7]) {
      parts.push(
        <strong key={keyIdx++} className="font-semibold text-[var(--text-primary)]">
          {match[7]}
        </strong>
      );
    } else if (match[8]) {
      parts.push(
        <del key={keyIdx++} className="line-through text-[var(--text-muted)]">
          {match[8]}
        </del>
      );
    } else if (match[9]) {
      parts.push(
        <em key={keyIdx++} className="italic text-[var(--text-primary)] opacity-90">
          {match[9]}
        </em>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

type Block =
  | { type: 'code'; language: string; content: string }
  | { type: 'math'; content: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'heading'; level: number; content: string }
  | { type: 'list'; items: string[]; ordered: boolean }
  | { type: 'blockquote'; content: string }
  | { type: 'hr' }
  | { type: 'paragraph'; content: string };

function parseMarkdownBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.split('\n');

  let inCode = false;
  let codeLang = '';
  let codeLines: string[] = [];

  let inMath = false;
  let mathEndToken: '$$' | '\\]' = '$$';
  let mathLines: string[] = [];

  let inTable = false;
  let tableHeaders: string[] = [];
  let tableRows: string[][] = [];

  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'list', items: [...listItems], ordered: listOrdered });
      listItems = [];
    }
  };

  const flushTable = () => {
    if (inTable && tableHeaders.length > 0) {
      blocks.push({ type: 'table', headers: tableHeaders, rows: tableRows });
      inTable = false;
      tableHeaders = [];
      tableRows = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```') && !inMath) {
      flushList();
      flushTable();
      if (!inCode) {
        inCode = true;
        codeLang = trimmed.slice(3).trim();
        codeLines = [];
      } else {
        inCode = false;
        blocks.push({ type: 'code', language: codeLang, content: codeLines.join('\n') });
        codeLines = [];
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    // Block Math ($$ ... $$ or \[ ... \])
    if (!inMath && (trimmed.startsWith('$$') || trimmed.startsWith('\\['))) {
      flushList();
      flushTable();
      const isDollar = trimmed.startsWith('$$');
      const endTok = isDollar ? '$$' : '\\]';
      const inner = trimmed.slice(2);
      if (inner.endsWith(endTok) && trimmed.length > 4) {
        blocks.push({ type: 'math', content: inner.slice(0, -2).trim() });
      } else {
        inMath = true;
        mathEndToken = endTok;
        mathLines = inner ? [inner] : [];
      }
      continue;
    }

    if (inMath) {
      if (trimmed.endsWith(mathEndToken)) {
        const prefix = trimmed.slice(0, -2).trim();
        if (prefix) mathLines.push(prefix);
        blocks.push({ type: 'math', content: mathLines.join('\n').trim() });
        inMath = false;
        mathLines = [];
      } else {
        mathLines.push(line);
      }
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      flushList();
      const rawCols = trimmed.split('|').slice(1, -1).map((c) => c.trim());
      const isDivider = rawCols.every((c) => /^:?-+:?$/.test(c));
      if (isDivider) continue;

      if (!inTable) {
        inTable = true;
        tableHeaders = rawCols;
        tableRows = [];
      } else {
        tableRows.push(rawCols);
      }
      continue;
    } else {
      flushTable();
    }

    if (/^(\s*[-*•]|\s*\d+\.)\s+(.+)/.test(line)) {
      const match = line.match(/^(\s*[-*•]|\s*\d+\.)\s+(.+)/);
      if (match) {
        const isOrd = /\d+\./.test(match[1]);
        if (listItems.length > 0 && listOrdered !== isOrd) {
          flushList();
        }
        listOrdered = isOrd;
        listItems.push(match[2]);
        continue;
      }
    } else {
      flushList();
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      continue;
    }
    if (line.startsWith('#### ')) {
      blocks.push({ type: 'heading', level: 4, content: line.slice(5).trim() });
      continue;
    }
    if (line.startsWith('### ')) {
      blocks.push({ type: 'heading', level: 3, content: line.slice(4).trim() });
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push({ type: 'heading', level: 2, content: line.slice(3).trim() });
      continue;
    }
    if (line.startsWith('# ')) {
      blocks.push({ type: 'heading', level: 1, content: line.slice(2).trim() });
      continue;
    }

    if (line.startsWith('> ')) {
      blocks.push({ type: 'blockquote', content: line.slice(2).trim() });
      continue;
    }

    if (!trimmed) continue;

    blocks.push({ type: 'paragraph', content: line });
  }

  flushList();
  flushTable();

  if (inMath && mathLines.length > 0) {
    blocks.push({ type: 'math', content: mathLines.join('\n') });
  }

  if (inCode && codeLines.length > 0) {
    blocks.push({ type: 'code', language: codeLang, content: codeLines.join('\n') });
  }

  return blocks;
}
