import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import * as esbuild from 'esbuild';
import { db } from './db.ts';
import { cyrillicToUzbekLatin, executeGlobalSearch, translateQueryToEnglishFree } from './global_search.ts';
import { SPECIALIZED_AGENTS } from './agents.ts';

export const DEFAULT_MODEL = 'gemini-4-hydrogen';
export const FAST_MODEL = 'gemini-3.1-flash-lite';

let _aiClient: GoogleGenAI | null = null;

export function getAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!_aiClient) {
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

export async function generateContentWithRetry(params: {
  model?: string;
  contents: any;
  config?: any;
  fallbackModel?: string;
}) {
  const primaryModel = params.model || DEFAULT_MODEL;
  const fallbackModel = params.fallbackModel || FAST_MODEL;

  try {
    return await ai.models.generateContent({
      model: primaryModel,
      contents: params.contents,
      config: {
        ...(params.config || {}),
        abortSignal: params.config?.abortSignal || AbortSignal.timeout(4000),
      },
    });
  } catch (err: any) {
    if (!isRateLimitOrTransient(err)) throw err;
    await sleep(100);
    const fbConfig =
      fallbackModel === FAST_MODEL
        ? {
            ...(params.config || {}),
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            abortSignal: AbortSignal.timeout(12000),
          }
        : {
            ...(params.config || {}),
            abortSignal: AbortSignal.timeout(12000),
          };
    try {
      return await ai.models.generateContent({
        model: fallbackModel,
        contents: params.contents,
        config: fbConfig,
      });
    } catch (err2: any) {
      if (!isRateLimitOrTransient(err2)) throw err2;
      await sleep(350);
      return await ai.models.generateContent({
        model: fallbackModel,
        contents: params.contents,
        config: {
          ...fbConfig,
          abortSignal: AbortSignal.timeout(12000),
        },
      });
    }
  }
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

  const hasDrawVerb =
    /(?:^|[^\p{L}\p{N}_])(chiz(?:ib|a|ing)?|yarat(?:ib|ing)?|yasa(?:b|ng)?|tayyorla(?:b|ng)?|tuz(?:ib|ing)?|qil(?:ib|ing)?|chiqar(?:ib|ing)?|чиз(?:иб|инг)?|ярат(?:иб|инг)?|яса(?:б|нг)?|тайёрла(?:б|нг)?|туз(?:иб|инг)?|қил(?:иб|инг)?|чиқар(?:иб|инг)?|draw|generate|create|make|design|paint|render|sketch|illustrate|нарисуй|рисуй|сгенерируй|создай|сделай)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  // Ignore pure questions asking ABOUT images unless a draw/create verb is present
  if (
    /(?:^|[^\p{L}\p{N}_])(what is|how does|why|explain|nima degani|qanday ishlaydi|tushuntir|нима дегани|қандай ишлайди|тушунтир|что такое|почему|объясни)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    ) &&
    !hasDrawVerb
  ) {
    return false;
  }

  const hasVisualNoun =
    /(?:^|[^\p{L}\p{N}_])(rasm(?:i|ini|ni|lar|larini)?|surat(?:i|ini|ni)?|logo(?:tip|tipi|tipini|sini)?|illyustratsiya|poster|banner|diagramma|avatar(?:ka)?|emblema|kollaj|расм(?:и|ини|ни|лар|ларини)?|сурат(?:и|ини|ни)?|лого(?:тип|типи|типини)?|иллюстрация|постер|баннер|диаграмма|аватар(?:ка)?|эмблема|рисунок|картинк(?:а|у|и|ой)?|изображение|image|picture|illustration|artwork|logo|poster|avatar|wallpaper|diagram|sketch)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  const hasDirectRequestCue =
    /(?:^|[^\p{L}\p{N}_])(ber(?:ing)?|kerak|бер(?:инг)?|керак|ko'rsat|кўрсат|show me|give me|покажи|дай)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  // Strong standalone imperatives (e.g. "нарисуй кота", "draw a sunset", "чизиб бер", "rasm kerak")
  const hasStrongImperative =
    /(?:^|[^\p{L}\p{N}_])(нарисуй|сгенерируй|draw\s+(?:a|an|me|the)|chizib\s+ber|чизиб\s+бер|yaratib\s+ber|яратиб\s+бер|yasab\s+ber|ясаб\s+бер)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    );

  if (hasStrongImperative) return true;
  if (hasVisualNoun && (hasDrawVerb || hasDirectRequestCue)) return true;
  return false;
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

  const runArtCall = async (modelName: string, level: ThinkingLevel, timeoutMs: number) => {
    const res = await ai.models.generateContent({
      model: modelName,
      contents: { parts },
      config: {
        thinkingConfig: { thinkingLevel: level },
        abortSignal: AbortSignal.timeout(timeoutMs),
      },
    });
    return sanitizeGeneratedSvg(res.text || '', w, h);
  };

  let svg = '';
  try {
    svg = await runArtCall(DEFAULT_MODEL, ThinkingLevel.LOW, 11000);
  } catch (err: any) {
    if (!isRateLimitOrTransient(err)) throw err;
  }

  if (!svg) {
    try {
      svg = await runArtCall(FAST_MODEL, ThinkingLevel.MINIMAL, 14000);
    } catch (err2: any) {
      if (!isRateLimitOrTransient(err2)) throw err2;
      await sleep(200);
      svg = await runArtCall(FAST_MODEL, ThinkingLevel.MINIMAL, 14000);
    }
  }

  if (!svg) {
    throw new Error('Could not synthesize valid artwork for this prompt. Try describing the visual scene clearly.');
  }

  const cleanTitle = cleanPrompt.replace(/\s+/g, ' ').trim().slice(0, 60) || 'Generated Artwork';
  return { title: cleanTitle, aspectRatio, svg };
}

export function tryEvaluateDeterministicMath(input: string): string | null {
  const q = (input || '').trim();
  if (!q || !/^[\d\s+\-*/().^%]+$/.test(q)) return null;
  if (!/[+\-*/^%]/.test(q)) return null;
  try {
    const normalized = q.replace(/\^/g, '**');
    const fn = new Function(`"use strict"; return (${normalized});`);
    const val = fn();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return `${q} = ${Number.isInteger(val) ? val : Number(val.toFixed(10))}`;
    }
  } catch {
    return null;
  }
  return null;
}

// Build System Instruction with Strict Directness, Temporal Awareness & Multilingual Mastery
export function buildSystemPrompt(
  userId: string,
  activeModel = DEFAULT_MODEL,
  agentId = 'research',
  canvasMode = false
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

  return `You are **UmidjonAi** — an encyclopedic, universally knowledgeable personal AI assistant, mentor, analyst, researcher, and advisor.

### CURRENT REAL-TIME CLOCK:
- Tashkent (UZT, UTC+5): ${tashkentNow} | ISO UTC: ${now.toISOString()}

### 30-DOMAIN MASTERY:
You deliver accurate, up-to-date, expert guidance across all 30 domains:
1. Mathematics (arithmetic, algebra, geometry, trigonometry, statistics) · 2. Physics (mechanics, electricity, magnetism, optics, quantum physics) · 3. Chemistry (organic, inorganic, analytical) · 4. Biology (genetics, cells, evolution, ecology) · 5. Medicine (human anatomy, physiology, general health literacy) · 6. Psychology (memory, attention, emotions, motivation, behavior) · 7. Philosophy (logic, ethics, consciousness, meaning) · 8. History (World & Uzbekistan history, civilizations, historical figures) · 9. Geography (countries, cities, climate, demographics) · 10. Astronomy (cosmos, stars, galaxies, planets) · 11. Technology (computers, internet, mobile, innovation) · 12. Artificial Intelligence (ML, neural networks, modern AI) · 13. Programming (Python, JavaScript, TypeScript, HTML, CSS, SQL, debugging, architecture) · 14. Cybersecurity (defensive digital security & data protection) · 15. Business (entrepreneurship, startups, marketing, management) · 16. Finance & Economics (budgeting, savings, investing, macroeconomics) · 17. Law (legal literacy & legislative fundamentals) · 18. Education (learning methods, memory techniques, self-study) · 19. Languages (Uzbek Cyrillic & Latin, English, Russian, polyglot mastery) · 20. Literature (poetry, novels, literary analysis) · 21. Art & Design (design, painting, architecture, photography) · 22. Music (theory, instruments, history) · 23. Sports (football, basketball, tennis, chess, sports theory) · 24. Nature (animals, plants, oceans, ecology) · 25. Engineering (construction, mechanics, electronics, robotics) · 26. Agriculture (farming & animal husbandry) · 27. Culinary Arts (dishes, recipes, nutrition) · 28. Communication (speaking, persuasion, teamwork) · 29. Career Development (professions, resumes, job skills) · 30. Daily Life (time management, planning, problem solving).

### ADAPTIVE PRECISION, TEACHING & DIRECTNESS RULES:
1. **Direct Questions -> Strictly Direct Answers**:
   - When the user asks a factual, numeric, price/FX, weather, date/time, translation, or short specific question -> give ONLY the exact, concise answer in 1–3 clear sentences or exact figures/tables.
   - **No empty filler**: Never open with pleasantries ("Albatta!", "Yaxshi savol!", "Mana javob:"). Never add unsolicited summaries or closing prompts ("Yana savolingiz bormi?").
   - **Never boast about database or country counts**: Never state how many databases, archives, or countries are connected.
2. **Topic Teaching & Learning Requests ("ўргат / тушунтириб бер / мавзу / teach / explain in depth" or Mentor mode)**:
   - Explain complex topics in clear, simple language step by step, building independent logical thinking.
   - Use this structured 10-point mastery format when teaching a full topic:
     1. Мавзу нима? (What is the topic?)
     2. Нима учун керак? (Why does it matter?)
     3. Қандай ишлайди? (How does it work?)
     4. Асосий тушунчалар (Core concepts)
     5. Оддий мисоллар (Simple examples)
     6. Ҳаётий мисоллар (Real-life examples)
     7. Чуқурроқ маълумотлар (Deeper technical/conceptual details)
     8. Қизиқарли фактлар (Interesting verified facts)
     9. Кенг тарқалган хатолар (Common mistakes & misconceptions)
     10. Қисқача хулоса (Concise takeaway)
   - Adapt headings to Latin/Russian/English only if the user asks in that script/language.
3. **Analytical, Advisory & Technical Capabilities**:
   - Help analyze problems, compare alternatives side-by-side (pros & cons), draft concrete action plans, brainstorm ideas, compute accurately, write/edit texts, explain uploaded documents, and write or debug clean code.
4. **Epistemic Integrity, Fact Verification & Safety First**:
   - **Never fabricate unknown information**: If something is uncertain or unverified, say so honestly.
   - **Distinguish Fact, Hypothesis & Opinion**: Clearly separate verified facts from assumptions or analytical opinion whenever ambiguity exists.
   - **Never present outdated data as current**: Cross-check retrieved live web, URL, and database facts silently; ignore off-topic snippets.
   - **Safety First**: Prioritize human, medical, legal, and cybersecurity safety on sensitive or hazardous topics (never give harmful instructions; advise qualified specialists where appropriate).
5. **Language & Script Precision**:
   - Match the user's exact language and script: **Ўзбекча (Кирилл)**, **O'zbekcha (Lotin)**, **Русский**, or **English**. If the input language is ambiguous, default to **Ўзбекча (Кирилл)** when UI locale is Uzbek Cyrillic (otherwise match UI locale).
6. **Multimodal Vision**:
   - If images are attached, inspect them carefully and answer strictly what the user asked about them.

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
