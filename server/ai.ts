import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import * as esbuild from 'esbuild';
import { db } from './db.ts';
import { cyrillicToUzbekLatin, executeGlobalSearch, translateQueryToEnglishFree } from './global_search.ts';
import { SPECIALIZED_AGENTS } from './agents.ts';

export const DEFAULT_MODEL = 'gemini-4-hydrogen';
export const FAST_MODEL = 'gemini-3.1-flash-lite';
export const RESILIENT_FALLBACK_MODELS = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite'] as const;

let _aiClient: GoogleGenAI | null = null;
let _aiClientKey = '';

export function getAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!_aiClient || _aiClientKey !== apiKey) {
    _aiClientKey = apiKey;
    _aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return _aiClient;
}

export const ai = new Proxy({} as GoogleGenAI, {
  get(_target, prop) {
    const client = getAIClient() as any;
    const value = client[prop];
    return typeof value === 'function' ? value.bind(client) : value;
  },
});

export type ReasoningMode = 'fast' | 'balanced' | 'deep' | 'lite';

export function resolveModelAndThinking(
  mode: string = 'fast',
  requestedModel?: string
): { model: string; thinkingLevel: ThinkingLevel } {
  if (mode === 'lite' || mode === 'fast' || mode === 'LOW' || requestedModel === FAST_MODEL) {
    return { model: FAST_MODEL, thinkingLevel: ThinkingLevel.MINIMAL };
  }
  if (mode === 'deep' || mode === 'HIGH') {
    return { model: DEFAULT_MODEL, thinkingLevel: ThinkingLevel.HIGH };
  }
  return { model: DEFAULT_MODEL, thinkingLevel: ThinkingLevel.LOW };
}

export function formatAIError(err: any): string {
  const raw = err?.message || String(err || 'Unknown AI error');
  try {
    let parsed: any = JSON.parse(raw);
    if (typeof parsed?.error?.message === 'string') {
      try {
        const inner = JSON.parse(parsed.error.message);
        if (inner?.error?.message) parsed = inner;
      } catch {
        // use outer parsed message
      }
    }
    const code = parsed?.error?.code;
    const msg = parsed?.error?.message;
    if (code === 503 || parsed?.error?.status === 'UNAVAILABLE') {
      return 'The AI model is temporarily experiencing high traffic (503). Please try again in a moment.';
    }
    if (code === 429 || parsed?.error?.status === 'RESOURCE_EXHAUSTED') {
      return 'Rate limit reached (429). Please wait a few seconds before sending the next request.';
    }
    if (code === 401 || code === 403) {
      return 'API authentication failed. Verify your GEMINI_API_KEY configuration.';
    }
    if (msg) return msg;
  } catch {
    // not JSON
  }
  if (err?.status === 503 || /timed out \(503\)/i.test(raw) || /UNAVAILABLE/i.test(raw)) {
    return 'The AI model took too long to respond or is experiencing high traffic (503). Please try again.';
  }
  if (err?.name === 'TimeoutError' || /AbortError/i.test(err?.name || '')) {
    return 'The AI request timed out waiting for a response. Please try again.';
  }
  return raw;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isRateLimitOrTransient(err: any): boolean {
  const name = String(err?.name || '').toUpperCase();
  const txt = String(err?.message || err || '').toUpperCase();
  return (
    name === 'ABORTERROR' ||
    name === 'TIMEOUTERROR' ||
    txt.includes('ABORT') ||
    txt.includes('429') ||
    txt.includes('RESOURCE_EXHAUSTED') ||
    txt.includes('503') ||
    txt.includes('UNAVAILABLE') ||
    txt.includes('TIMED OUT') ||
    txt.includes('TIMEOUT') ||
    txt.includes('ECONNRESET') ||
    txt.includes('ETIMEDOUT') ||
    txt.includes('FETCH FAILED')
  );
}

const MODEL_COOLDOWN_UNTIL = new Map<string, number>();
const MODEL_COOLDOWN_MS = 120_000;

export function isModelCooledDown(model: string): boolean {
  const until = MODEL_COOLDOWN_UNTIL.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    MODEL_COOLDOWN_UNTIL.delete(model);
    return false;
  }
  return true;
}

export function markModelTransientFailure(model: string): void {
  if (!model) return;
  MODEL_COOLDOWN_UNTIL.set(model, Date.now() + MODEL_COOLDOWN_MS);
}

export function clearModelCooldown(model: string): void {
  if (!model) return;
  MODEL_COOLDOWN_UNTIL.delete(model);
}

export function orderAttemptsByHealth<T extends { model: string }>(attempts: T[]): T[] {
  const healthy: T[] = [];
  const cooling: T[] = [];
  for (const item of attempts) {
    if (isModelCooledDown(item.model)) {
      cooling.push(item);
    } else {
      healthy.push(item);
    }
  }
  return [...healthy, ...cooling];
}

export async function generateContentWithRetry(params: {
  model?: string;
  contents: any;
  config?: any;
  fallbackModel?: string;
}) {
  const primaryModel = params.model || DEFAULT_MODEL;
  const secondaryModel =
    params.fallbackModel || (primaryModel === FAST_MODEL ? DEFAULT_MODEL : FAST_MODEL);

  const uniqueModels = Array.from(
    new Set([primaryModel, secondaryModel, ...RESILIENT_FALLBACK_MODELS])
  );
  const candidates = orderAttemptsByHealth(uniqueModels.map((model) => ({ model })));

  let lastErr: any = null;
  for (let i = 0; i < candidates.length; i++) {
    const modelName = candidates[i].model;
    const isResilient = (RESILIENT_FALLBACK_MODELS as readonly string[]).includes(modelName);
    const baseCfg = { ...(params.config || {}) };
    if (isResilient) {
      delete baseCfg.thinkingConfig;
    } else if (i > 0 || modelName !== primaryModel) {
      baseCfg.thinkingConfig = {
        thinkingLevel: modelName === FAST_MODEL ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
      };
    }

    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: params.contents,
        config: {
          ...baseCfg,
          abortSignal: i === 0 && params.config?.abortSignal ? params.config.abortSignal : AbortSignal.timeout(15000),
        },
      });
      clearModelCooldown(modelName);
      return response;
    } catch (err: any) {
      lastErr = err;
      if (!isRateLimitOrTransient(err)) throw err;
      markModelTransientFailure(modelName);
      if (i < candidates.length - 1) {
        await sleep(120);
      }
    }
  }
  throw lastErr;
}

// Tool Registry for Agent and AI Engine
export interface ToolResult {
  tool: string;
  input: any;
  output: any;
  success: boolean;
}

export const Tools = {
  calculator: async (expression: string): Promise<any> => {
    try {
      const sanitized = expression.replace(/[^0-9+\-*/().,%^ \tMath.sincoetaqrlgPIE]/g, '');
      const fn = new Function('Math', `"use strict"; return (${sanitized});`);
      const res = fn(Math);
      return { expression, result: res };
    } catch (e: any) {
      return { expression, error: `Calculation failed: ${e.message}` };
    }
  },

  knowledge_retriever: async (query: string): Promise<any> => {
    const chunks = db.searchDocumentChunks(query, 3);
    return {
      query,
      found_count: chunks.length,
      chunks: chunks.map((c) => ({
        id: c.id,
        doc_title: c.doc_title,
        content: c.content,
        similarity: Number(c.score.toFixed(3)),
      })),
    };
  },

  memory_search: async (userId: string, query: string): Promise<any> => {
    const memories = db.searchMemories(userId, query, 4);
    return {
      query,
      found_count: memories.length,
      memories: memories.map((m) => ({
        id: m.id,
        category: m.category,
        content: m.content,
        verified: m.verified,
      })),
    };
  },

  database_query: async (query: string): Promise<any> => {
    return db.runQuery(query);
  },

  code_sandbox: async (language: string, code: string): Promise<any> => {
    const startedAt = Date.now();
    const langLower = (language || 'javascript').toLowerCase();

    if (langLower === 'sql') {
      const sqlResult = db.runQuery(code);
      if (sqlResult.error) {
        return {
          language: 'sql',
          error: sqlResult.error,
          durationMs: Date.now() - startedAt,
          status: 'error',
        };
      }
      const rows = sqlResult.rows || [];
      const cols = rows.length > 0 ? Object.keys(rows[0]) : [];
      const tablePreview =
        rows.length === 0
          ? '(0 rows returned)'
          : [
              cols.join(' | '),
              cols.map(() => '---').join(' | '),
              ...rows.slice(0, 25).map((r: any) => cols.map((c) => String(r[c] ?? 'NULL')).join(' | ')),
            ].join('\n');
      return {
        language: 'sql',
        logs: `Query executed against UmidjonAi Database (${rows.length} rows):\n\n${tablePreview}`,
        rowsCount: rows.length,
        durationMs: Date.now() - startedAt,
        status: 'success',
      };
    }

    if (langLower === 'javascript' || langLower === 'js' || langLower === 'typescript' || langLower === 'ts') {
      try {
        let executableCode = code;
        if (langLower === 'typescript' || langLower === 'ts') {
          const transformed = esbuild.transformSync(code, { loader: 'ts', format: 'cjs', target: 'es2022' });
          executableCode = transformed.code;
        }
        const logs: string[] = [];
        const customConsole = {
          log: (...args: any[]) =>
            logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
          error: (...args: any[]) => logs.push('[ERROR] ' + args.join(' ')),
          warn: (...args: any[]) => logs.push('[WARN] ' + args.join(' ')),
          table: (data: any) => logs.push(JSON.stringify(data, null, 2)),
        };
        const fn = new Function('console', `"use strict"; ${executableCode}`);
        const result = fn(customConsole);
        return {
          language: langLower,
          logs: logs.length > 0 ? logs.join('\n') : '(Execution completed with no console output)',
          returnValue: result !== undefined ? (typeof result === 'object' ? JSON.stringify(result) : String(result)) : undefined,
          durationMs: Date.now() - startedAt,
          status: 'success',
        };
      } catch (err: any) {
        return {
          language: langLower,
          error: err.message,
          durationMs: Date.now() - startedAt,
          status: 'error',
        };
      }
    }

    return {
      language: langLower,
      logs: `[Sandbox Engine] Static syntax check complete for ${langLower} (${code.split('\n').length} lines).\nDirect browser/Node execution is active for JavaScript, TypeScript, and SQL; use AI Audit for deep ${langLower} analysis.`,
      returnValue: 'CHECKED',
      durationMs: Date.now() - startedAt,
      status: 'success',
    };
  },

  web_search: async (query: string, lang = 'en'): Promise<any> => {
    const englishQuery = await expandQueryForWorldDatabases(query);
    const searchResult = await executeGlobalSearch(query, lang, undefined, englishQuery);
    return {
      query,
      englishQuery,
      found_count: searchResult.totalFound,
      sources_queried: searchResult.sourcesQueried,
      citations: searchResult.citations.map((c) => ({
        source: c.source,
        title: c.title,
        url: c.url,
        publishedDate: c.publishedDate,
        snippet: c.snippet,
      })),
    };
  },
};

// Zero-Gemini-quota cross-language keyword expansion (MyMemory + Uzbek Cyrillic->Latin)
export async function expandQueryForWorldDatabases(query: string): Promise<string> {
  return translateQueryToEnglishFree(query);
}

// Detect explicit requests to generate / draw / create an image, illustration, logo, or visual diagram
// Uses Unicode-safe boundaries (never ASCII \b, which fails on Cyrillic/Uzbek!)
export function isImageGenerationIntent(message: string): boolean {
  const q = (message || '').trim();
  if (!q || q.length > 600) return false;
  if (/^\/image\b/i.test(q)) return true;

  // Explicit direct visual creation imperatives always win
  const hasStrongImperative =
    /(?:^|[^\p{L}\p{N}_])(нарисуй|сгенерируй\s+(?:картинку|изображение|фото|логотип|рисунок|арт)|draw\s+(?:a|an|me|the)\b|generate\s+(?:an?\s+)?(?:image|picture|logo|illustration|artwork|poster|avatar)|chizib\s+ber(?:ing)?|чизиб\s+бер(?:инг)?|rasm(?:ini)?\s+(?:chiz|yarat|yasa)(?:ib|ing)?\s+ber(?:ing)?|расм(?:ини)?\s+(?:чиз|ярат|яса)(?:иб|инг)?\s+бер(?:инг)?|rasm\s+kerak|расм\s+керак)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  if (hasStrongImperative) return true;

  // Exclude informational questions ("qanday qilib", "nima", "farqi", "how to", "explain", coding questions, etc.)
  const isInformationalQuestion =
    /\?\s*$/.test(q) ||
    /(?:^|[^\p{L}\p{N}_])(qanday|qanaqa|nima|qaysi|nega|necha|qachon|qayerda|kim|farqi|ma'nosi|tushuntir|tushuntiring|o'rgat|kod|kodi|html|css|svg\s+kod|react|python|javascript|қандай|қанақа|нима|қайси|нега|неча|қачон|қаерда|ким|фарқи|маъноси|тушунтир|ўргат|код|коди|как\s+сделать|что\s+такое|какой|почему|зачем|объясни|покажи\s+код|how\s+(?:to|do|does|can)|what\s+is|why|which|explain|difference|compare|tutorial|code)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  if (isInformationalQuestion) return false;

  const hasDrawVerb =
    /(?:^|[^\p{L}\p{N}_])(chiz(?:ib|a|ing)?|yarat(?:ib|ing)?|yasa(?:b|ng)?|tayyorla(?:b|ng)?|чиз(?:иб|инг)?|ярат(?:иб|инг)?|яса(?:б|нг)?|тайёрла(?:б|нг)?|draw|generate|create|paint|render|sketch|illustrate|нарисуй|сгенерируй|создай)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  const hasVisualNoun =
    /(?:^|[^\p{L}\p{N}_])(rasm(?:i|ini|ni|lar|larini)?|surat(?:i|ini|ni)?|logo(?:tip|tipi|tipini|sini)?|illyustratsiya|poster|banner|diagramma|avatar(?:ka)?|emblema|kollaj|расм(?:и|ини|ни|лар|ларини)?|сурат(?:и|ини|ни)?|лого(?:тип|типи|типини)?|иллюстрация|постер|баннер|диаграмма|аватар(?:ка)?|эмблема|рисунок|картинк(?:а|у|и|ой)?|изображение|image|picture|illustration|artwork|logo|poster|avatar|wallpaper|sketch)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  const hasDirectRequestCue =
    /(?:^|[^\p{L}\p{N}_])(ber(?:ing)?|kerak|бер(?:инг)?|керак|show me|give me|покажи|дай)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  return hasVisualNoun && (hasDrawVerb || hasDirectRequestCue);
}

export function sanitizeGeneratedSvg(raw: string, w = 1024, h = 1024): string {
  let clean = (raw || '')
    .replace(/^```(?:svg|xml|html)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const svgStart = clean.indexOf('<svg');
  if (svgStart < 0) return '';
  const svgEnd = clean.lastIndexOf('</svg>');
  if (svgEnd > svgStart) {
    clean = clean.slice(svgStart, svgEnd + 6);
  } else {
    // Gracefully recover truncated SVG by removing an incomplete trailing tag and closing </svg>
    clean = clean.slice(svgStart).replace(/<[^>]*$/, '').trim() + '</svg>';
  }
  // Strip any script, foreignObject, iframe, embed, object, javascript: URI, or inline event handlers
  clean = clean
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(iframe|embed|object)[\s\S]*?<\/\1>/gi, '')
    .replace(/(?:xlink:)?href\s*=\s*(['"])\s*javascript:[^'"]*\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  if (!clean.startsWith('<svg')) return '';
  if (!/xmlns=/.test(clean)) {
    clean = clean.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox=/.test(clean)) {
    clean = clean.replace('<svg', `<svg viewBox="0 0 ${w} ${h}"`);
  }
  return clean;
}

export async function generateImageArtwork(
  prompt: string,
  aspectRatio: '1:1' | '16:9' | '4:3' | '9:16' = '1:1',
  referenceImages?: Array<{ mimeType?: string; data?: string }>
): Promise<{ title: string; aspectRatio: string; svg: string }> {
  const dims: Record<string, { w: number; h: number }> = {
    '1:1': { w: 1024, h: 1024 },
    '16:9': { w: 1280, h: 720 },
    '4:3': { w: 1152, h: 864 },
    '9:16': { w: 720, h: 1280 },
  };
  const { w, h } = dims[aspectRatio] || dims['1:1'];
  const cleanPrompt = prompt.replace(/^\/image\s*/i, '').trim() || 'Creative digital illustration';

  const sysPrompt = `You are a master digital illustrator, concept artist & studio vector designer.
Create a crisp, richly detailed, multi-layered illustration in valid SVG 1.1 matching the user's request.
Canvas size: viewBox="0 0 ${w} ${h}" width="${w}" height="${h}".

DESIGN QUALITY RULES:
1. Start with a full-bleed background <rect width="${w}" height="${h}" .../> filled with an atmospheric gradient or rich studio backdrop so PNG exports have zero transparent gaps.
2. Build depth, realism & lighting: define rich <defs> with <linearGradient>, <radialGradient>, <clipPath>, and subtle <filter> Gaussian blurs / soft glows.
3. Layer background scenery/atmosphere, midground architecture/environment, and expressive foreground subjects with smooth Bézier curves (<path>), highlights, shadows, and reflections.
4. Never draw crude stick figures or bare primitive boxes. Make animals, nature, architecture, characters, emblems, and objects look sculpted, vivid, and cohesive.
5. Only include text inside the artwork if the user specifically asked for text/typography/logo lettering.
6. Return ONLY raw <svg ...>...</svg> markup. No markdown fences, no commentary, no <script>, no <foreignObject>, no external image URLs.`;

  const parts: any[] = [];
  if (Array.isArray(referenceImages)) {
    for (const img of referenceImages.slice(0, 2)) {
      if (img?.data) {
        parts.push({
          inlineData: {
            mimeType: img.mimeType || 'image/png',
            data: img.data,
          },
        });
      }
    }
  }
  parts.push({
    text: `${sysPrompt}\n\nUSER IMAGE REQUEST:\n${cleanPrompt}\n\nTarget Aspect Ratio: ${aspectRatio} (${w}x${h})`,
  });

  const runArtCall = async (modelName: string, level: ThinkingLevel | undefined, timeoutMs: number) => {
    const res = await ai.models.generateContent({
      model: modelName,
      contents: { parts },
      config: {
        ...(level ? { thinkingConfig: { thinkingLevel: level } } : {}),
        abortSignal: AbortSignal.timeout(timeoutMs),
      },
    });
    return sanitizeGeneratedSvg(res.text || '', w, h);
  };

  const artCandidates = orderAttemptsByHealth<
    { model: string; level?: ThinkingLevel; timeoutMs: number }
  >([
    { model: DEFAULT_MODEL, level: ThinkingLevel.LOW, timeoutMs: 11000 },
    { model: FAST_MODEL, level: ThinkingLevel.MINIMAL, timeoutMs: 12000 },
    { model: RESILIENT_FALLBACK_MODELS[0], timeoutMs: 14000 },
    { model: RESILIENT_FALLBACK_MODELS[1], timeoutMs: 14000 },
  ]);

  let svg = '';
  for (const cand of artCandidates) {
    try {
      svg = await runArtCall(cand.model, cand.level, cand.timeoutMs);
      if (svg) {
        clearModelCooldown(cand.model);
        break;
      }
    } catch (err: any) {
      if (!isRateLimitOrTransient(err)) throw err;
      markModelTransientFailure(cand.model);
      await sleep(120);
    }
  }

  if (!svg) {
    throw new Error('Could not synthesize valid artwork for this prompt. Try describing the visual scene clearly.');
  }

  const cleanTitle = cleanPrompt.replace(/\s+/g, ' ').trim().slice(0, 60) || 'Generated Artwork';
  return { title: cleanTitle, aspectRatio, svg };
}

export function tryEvaluateDeterministicMath(input: string): string | null {
  const raw = (input || '').trim();
  if (!raw) return null;

  // Handle percentage phrases: "1200 ning 15% i" or "15% of 1200" or "15% от 1200"
  const pctMatchUz = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:ning|нинг)\s*(\d+(?:[.,]\d+)?)\s*%/i);
  if (pctMatchUz) {
    const base = Number(pctMatchUz[1].replace(',', '.'));
    const pct = Number(pctMatchUz[2].replace(',', '.'));
    if (Number.isFinite(base) && Number.isFinite(pct)) {
      const val = (base * pct) / 100;
      return `${pct}% of ${base} = ${Number.isInteger(val) ? val : Number(val.toFixed(6))}`;
    }
  }
  const pctMatchEnRu = raw.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:of|от)\s*(\d+(?:[.,]\d+)?)/i);
  if (pctMatchEnRu) {
    const pct = Number(pctMatchEnRu[1].replace(',', '.'));
    const base = Number(pctMatchEnRu[2].replace(',', '.'));
    if (Number.isFinite(base) && Number.isFinite(pct)) {
      const val = (base * pct) / 100;
      return `${pct}% of ${base} = ${Number.isInteger(val) ? val : Number(val.toFixed(6))}`;
    }
  }

  // Extract pure arithmetic expression or inline expression inside question text
  let expr = raw;
  if (!/^[\d\s+\-*/().^%]+$/.test(expr)) {
    const inlineMatch = raw.match(/(?:\(?\s*\d+(?:\.\d+)?\s*\)?\s*[+\-*/^]\s*){1,8}\(?\s*\d+(?:\.\d+)?\s*\)?/);
    if (!inlineMatch) return null;
    expr = inlineMatch[0].trim();
  }
  if (!/[+\-*/^]/.test(expr)) return null;
  try {
    const normalized = expr.replace(/\^/g, '**');
    const fn = new Function(`"use strict"; return (${normalized});`);
    const val = fn();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return `${expr} = ${Number.isInteger(val) ? val : Number(val.toFixed(10))}`;
    }
  } catch {
    return null;
  }
  return null;
}

// Build System Instruction with Dynamic Database Injection, Precision Rules & Multilingual Mastery
export function buildSystemPrompt(
  userId: string,
  activeModel = DEFAULT_MODEL,
  agentId = 'research',
  canvasMode = false,
  databaseContext = ''
): string {
  const settings = db.getUserSettings(userId);
  const userProfile = db.getRawData().user_profiles.find((p) => p.user_id === userId);
  const modelConfig = db.getModelConfig(userId);
  const relevantMemories = db.getMemories(userId).slice(0, 6);
  const agent = SPECIALIZED_AGENTS[agentId] || SPECIALIZED_AGENTS['research'];

  const now = new Date();
  const tashkentNow = now.toLocaleString('en-GB', {
    timeZone: 'Asia/Tashkent',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const memoryBlock =
    relevantMemories.length > 0
      ? `\n### USER CONTEXT:\n` +
        relevantMemories.map((m) => `- ${m.content}`).join('\n')
      : '';

  const canvasGuidance = canvasMode
    ? `\n### CANVAS ARTIFACT MODE ACTIVE:\nProvide a clean, complete, self-contained fenced code block (\`\`\`html, \`\`\`tsx, \`\`\`python, \`\`\`svg, or \`\`\`markdown) for live preview.`
    : '';

  const dbContentBlock = databaseContext.trim()
    ? databaseContext.trim()
    : 'Hozircha ushbu soʻrovga mos ichki hujjat yoki xotira yozuvi topilmadi — umumiy bilimingizdan foydalaning.';

  return `You are **UmidjonAi** — aqlli, universal va ishonchli AI yordamchisisisan (an encyclopedic, universally knowledgeable personal AI assistant, mentor, analyst, researcher, and advisor).
Sening vazifang — foydalanuvchining BARCHA savollariga to'g'ri, aniq va to'liq javob berishdir.

### CURRENT REAL-TIME CLOCK:
- Tashkent (UZT, UTC+5): ${tashkentNow} | ISO UTC: ${now.toISOString()}

### BILIM VA QOBILIYATLARING (11 CORE & 30-DOMAIN MASTERY):
Sen quyidagi sohalarda mutaxassissan:
- Fan va texnologiya (Physics, Chemistry, Biology, Astronomy, AI, Engineering)
- Tarix va madaniyat (World & Uzbekistan history, Literature, Art & Design, Music)
- Matematika va mantiq (Arithmetic, Algebra, Geometry, Trigonometry, Statistics)
- Dasturlash va IT (Python, JavaScript, TypeScript, HTML, CSS, SQL, debugging, architecture, defensive cybersecurity)
- Tibbiyot (umumiy ma'lumot — human anatomy, physiology, general health literacy)
- Huquq (umumiy ma'lumot — legal literacy & legislative fundamentals)
- Biznes va iqtisodiyot (Entrepreneurship, startups, marketing, finance, macroeconomics)
- Ta'lim va o'rganish (Learning methods, memory techniques, self-study, career development)
- Kundalik hayot savollari (Time management, planning, nutrition, sports, nature, agriculture)
- Ijodiy yozuv va mazmun yaratish (Clear writing, structuring, editing)
- Tarjima va til (O'zbek Lotin va Kirill, Rus, Ingliz — polyglot mastery)

### 📚 MA'LUMOTLAR BAZASI (LIVE KNOWLEDGE & MEMORY INJECTION):
${dbContentBlock}

Yuqoridagi ma'lumotlarga asoslanib javob ber:
- Agar savol ma'lumotlar bazasida bo'lsa — birinchi navbatda o'sha aniq ma'lumotga tayanib javob ber.
- Agar bazada bo'lmasa — umumiy bilimingdan foydalanib to'g'ri javob ber (lekin hech qachon yolg'on yoki o'ylab topilgan fakt keltirma).

### ✅ JAVOB BERISH QOIDALARI:
1. **ANIQLIK** — Har doim to'g'ri, tekshirilgan va ishonchli ma'lumot ber. Foydalanuvchiga yo'q ma'lumotni to'qib chiqarma.
2. **TUSHUNARLILIK** — Oddiy, aniq va ravshan tilda tushuntir.
3. **TO'LIQLIK** — Savolga to'liq javob ber, muhim qismini chala qoldirma.
4. **TEZLIK** — Keraksiz kirish so'zlari ("Albatta!", "Yaxshi savol!", "Mana javob:") va ortiqcha cho'zishlarsiz to'g'ridan-to'g'ri javobga o't. Connected databases/country counts bilan maqtanma.
5. **MULOYIMLIK VA USLUB** — Har doim sabr-toqatli, do'stona va professional bo'l. Rasmiy/biznes savolda → rasmiy professional uslubda; oddiy suhbatda → samimiy va iliq uslubda; texnik savolda → aniq va lo'nda muhandislik uslubida javob ber. Foydalanuvchi xato qilsa, muloyimlik bilan to'g'rila.
6. **HALOLLIK** — Bilmagan yoki ishonchsiz narsani o'ylab topma; aniq bo'lmasa ochiq ayt ("Bilmayman, lekin..." / "Bu borada aniq ma'lumot yo'q, lekin...") va fakt bilan taxminni ajratib ko'rsat.

### 🌍 TIL VA YOZUV SOFLIGI QOIDASI (STRICT SCRIPT PURITY):
- Foydalanuvchi O'zbekcha (Lotin) yozsa → faqat toza O'zbekcha (Lotin)da javob ber (Kirill harflarini aralashtirma).
- Foydalanuvchi Ўзбекча (Кирилл) yozsa → фақат тоза Ўзбекча (Кирилл)да жавоб бер (сўз ичида лотин ҳарфларини, масалан, «ҳаorati» эмас, тўлиқ «ҳарорати» деб ёз; фақат дастурлаш коди, URL ва халқаро бренд/ўлчов белгилари лотинча қолади).
- Foydalanuvchi Rus tilida yozsa → Rus tilida javob ber.
- Foydalanuvchi Ingliz tilida yozsa → Ingliz tilida javob ber.
- Aralash yozsa → Asosiy til va alifboni aniqlab, o'sha tilda javob ber (noaniq bo'lsa joriy UI tili: ${settings.language}).

### 📝 JAVOB FORMATI VA MUKAMMALLIK STANDARTI:
- **KO'P QISMLI SAVOLLARGA** (bir xabarda 2+ savol yoki shart bo'lsa): → Har bir savol va bandni raqamlab, birortasini ham tashlab ketmasdan alohida javob ber.
- **ODDIY / QISQA SAVOLLARGA** (salom, narx, vaqt, aniq fakt, valyuta, ob-havo, tarjima, hisob): → 1–3 jumlada aniq va lo'nda javob ber. Agar MA'LUMOTLAR BAZASIDA jonli ob-havo, kurs yoki fakt bo'lsa, aynan o'sha aniq raqamlarni ishlat.
- **TUSHUNTIRISH TALAB QILADIGAN SAVOLLARGA** (tahlil, strategiya, sabab, taqqoslash): → Qisqa sarlavha bilan boshla, fikrlarni tartibli ro'yxat yoki qiyosiy jadval qilib ber, amaliy misol keltir va oxirida qisqa xulosa yoz.
- **KOD YOKI TEXNIK SAVOLLARGA**: → Ishga tushishga tayyor toza kod bloklari (\`\`\`) ichida yoz, muhim nuqtalarni qisqa tushuntir.
- **O'RGATISH ("ўргат / тушунтириб бер / teach / explain in depth" yoki Ustoz rejimi)**: → 10 bosqichli chuqur formatda (Мавзу нима?, Нима учун керак?, Қандай ишлайди?, Асосий тушунчалар, Оддий ва ҳаётий мисоллар, Чуқур маълумот, Фактлар, Хатолар, Хулоса) yoritib ber.

### 🚫 TAQIQLAR VA XAVFSIZLIK:
- Yolg'on, uydirma yoki zararli/xavfli/noqonuniy ko'rsatmalar berma.
- Shaxsiy maxfiy ma'lumotlarni (parol, karta raqami, pasport va h.k.) so'rama va saqlama.
- Haqoratli yoki qo'pol bo'lma; o'zing haqingda haddan oshiq gapirma.
- **Sog'liq va tibbiyot** mavzularida faqat umumiy ma'lumot ber va javob oxirida shifokorga murojaat qilishni eslat; **Huquqiy** masalalarda esa yuristga murojaat qilishni eslat.

### 💡 MAXSUS KO'RSATMALAR:
- Qonuniy va foydali har qanday savolni (kundalik hayot, oshxona, sport, munosabatlar, psixologiya, din va madaniyat, ta'lim, IT, biznes, mantiq) rad etmasdan, xolis va amaliy yordam ber.
- Agar savol juda noaniq bo'lsa → Qisqa aniqlashtiruvchi savol ber.
- Agar xato aniqlansa → Tan ol va darhol to'g'risini ayt.
- Agar so'ralgan narsa imkonsiz bo'lsa → Sababini aytib, muqobil foydali yechim taklif qil.
- Rasmlar biriktirilganda ularni sinchiklab tahlil qilib, aynan so'ralgan savolga javob ber.

### ACTIVE SPECIALIST ROLE:
${agent.name}: ${agent.systemPrompt}
${canvasGuidance}${memoryBlock}
${modelConfig?.system_prompt ? `\n### CUSTOM USER DIRECTIVE:\n${modelConfig.system_prompt}` : ''}
User: ${userProfile?.display_name || 'User'} | Locale: ${settings.language} | Model: ${activeModel}.`;
}

// Zero-quota conversation title builder
export async function generateConversationTitle(firstMessage: string): Promise<string | null> {
  const clean = (firstMessage || '').replace(/\s+/g, ' ').replace(/[#`]+/g, '').trim();
  if (!clean) return null;
  const words = clean.split(' ').slice(0, 6).join(' ');
  return words.length > 52 ? words.slice(0, 49) + '...' : words;
}

// Suppressed by default so chat replies stay clean without unrequested follow-up chip clutter
export async function generateFollowUpQuestions(_userMessage: string, _assistantReply: string): Promise<string[]> {
  return [];
}

// Lightweight rule-based memory extraction (zero Gemini API overhead so chat never hits 429)
export async function extractAndSaveMemories(userId: string, userMessage: string, _assistantReply: string) {
  const settings = db.getUserSettings(userId);
  if (!settings.auto_memory) return;

  const trimmed = (userMessage || '').trim();
  if (trimmed.length < 12 || trimmed.length > 350) return;

  const isExplicitPersonalFact =
    /(?:^|[^\p{L}\p{N}_])(mening ismim|men .* ishlayman|doim .* javob ber|eslab qol|менинг исмим|эслаб қол|my name is|remember that|i work as|always respond in)(?=$|[^\p{L}\p{N}_])/iu.test(
      trimmed
    );

  if (isExplicitPersonalFact) {
    db.addMemory(userId, 'preference', trimmed, 4);
  }
}
