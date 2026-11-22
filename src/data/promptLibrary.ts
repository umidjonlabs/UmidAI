export interface PromptTemplate {
  id: string;
  category: 'research' | 'coding' | 'business' | 'uzbek' | 'stem' | 'agents';
  title: string;
  description: string;
  agentId: string;
  prompt: string;
  tags: string[];
}

export const PROMPT_LIBRARY: PromptTemplate[] = [
  // UZBEK & UNIVERSAL MASTER TEMPLATES
  {
    id: 'uz-universal-10step-tutor',
    category: 'uzbek',
    title: '10 босқичли универсал мавзу ўрганиш',
    description: 'Исталган мавзуни содда, тизимли, ҳаётий мисоллар ва кенг тарқалган хатолар билан чуқур ўрганиш.',
    agentId: 'mentor',
    prompt: `Қуйидаги мавзуни 10 босқичли ўқитиш усули асосида ўзбек тилида (кирилл алифбосида) тушунтириб бер:
1. Мавзу нима? 2. Нима учун керак? 3. Қандай ишлайди? 4. Асосий тушунчалар 5. Оддий мисоллар 6. Ҳаётий мисоллар 7. Чуқурроқ маълумотлар 8. Қизиқарли фактлар 9. Кенг тарқалган хатолар 10. Қисқача хулоса.
Мавзу: [Мавзу номини ёзинг]`,
    tags: ['Ўзбекча', 'Устоз', 'Таълим'],
  },
  {
    id: 'uz-decision-compare-advisor',
    category: 'uzbek',
    title: 'Муаммо таҳлили, солиштириш ва режа',
    description: 'Вариантларни афзаллик ва камчиликлари билан солиштириб, аниқ босқичма-босқич режа тузиш.',
    agentId: 'advisor',
    prompt: `Ушбу вазиятни чуқур таҳлил қил, вариантларни афзаллик ва камчиликлари билан жадвалда солиштир, хатарларни кўрсат ва амалий босқичма-босқич режа тузиб бер (факт, тахмин ва таҳлилни ажратиб кўрсат):
Вазият: [Савол ёки муаммони ёзинг]`,
    tags: ['Таҳлил', 'Бизнес', 'Режа'],
  },
  {
    id: 'uz-tech-analysis',
    category: 'uzbek',
    title: 'Axborot Tizimlari Tahlili va Xulosa',
    description: 'Murakkab IT arxitekturasi va maʼlumotlar bazalarini oʻzbek tilida professional ilmiy-texnik tahlil qilish.',
    agentId: 'research',
    prompt: `Iltimos, zamonaviy taqsimlangan axborot tizimlarining xavfsizlik va yuklamaga chidamlilik arxitekturasini tahlil qilib bering. 
Quyidagi bandlarni toʻliq qamrab oling:
1. Maʼlumotlar yaxlitligi va ACID tranzaksiyalari;
2. Kesh va replikatsiya mexanizmlari (Redis va PostgreSQL);
3. Kiberxavfsizlik tahdidlari va ularning oldini olish choralari;
4. Amaliy tavsiyalar va xulosalar.`,
    tags: ['Uzbek', 'Arxitektura', 'Tahlil'],
  },
  {
    id: 'uz-official-document',
    category: 'uzbek',
    title: 'Rasmiy Hujjat & Loyiha Nizomi',
    description: 'Davlat tili meʼyorlariga mos texnik topshiriq (TT) yoki normativ nizom loyihasini ishlab chiqish.',
    agentId: 'writing',
    prompt: `Sunʼiy intellekt texnologiyalarini korxona faoliyatiga xavfsiz joriy etish boʻyicha rasmiy "Axborot xavfsizligi va sunʼiy intellektdan foydalanish Nizomi" loyihasini tayyorlab bering. 
Hujjatda maqsad, asosiy tushunchalar, xodimlarning majburiyatlari, konfidensiallik talablari va javobgarlik boʻlimlari aniq, qonuniy va savodli bayon etilsin.`,
    tags: ['Uzbek', 'Nizom', 'Rasmiy'],
  },
  {
    id: 'uz-translation-localization',
    category: 'uzbek',
    title: 'Ilmiy-Texnik Mahalliylashtirish',
    description: 'Dasturiy taʼminot atamalari va xalqaro ilmiy matnlarni toʻgʻri oʻzbek adabiy tiliga tarjima qilish.',
    agentId: 'translation',
    prompt: `Ushbu texnik matndagi konseptlarni soʻzma-soʻz emas, balki maʼnoviy jihatdan mukammal Oʻzbekcha Lotin yozuviga mahalliylashtirib, har bir asosiy atama uchun izohli lugʻat tuzib bering:
"Microservices distributed tracing, idempotent idempotency keys, eventual consistency guarantees, vector embeddings index, and zero-trust authentication pipeline."`,
    tags: ['Uzbek', 'Tarjima', 'Terminologiya'],
  },

  // CODING & SYSTEM ARCHITECTURE
  {
    id: 'code-distributed-lock',
    category: 'coding',
    title: 'Distributed Lock & Redlock in TypeScript',
    description: 'Taqsimlangan tizimlar uchun Redis asosidagi xavfsiz Redlock algoritmi va testlarini yozish.',
    agentId: 'coding',
    prompt: `Write a robust, production-ready distributed locking mechanism in TypeScript using Redis.
Include:
1. TTL renewal mechanism (heartbeat lease);
2. Safe unlock with Lua script verifying ownership token;
3. Exponential backoff retry logic;
4. Full TypeScript interfaces and clean architecture unit test suite.`,
    tags: ['TypeScript', 'Redis', 'Distributed'],
  },
  {
    id: 'code-pgvector-migration',
    category: 'coding',
    title: 'PostgreSQL pgvector HNSW Schema & Tuning',
    description: '1M+ vektorlar uchun HNSW indeksini sozlash, migratsiya skripti va SQL soʻrovlarini optimallashtirish.',
    agentId: 'coding',
    prompt: `Design a high-performance PostgreSQL 16 schema with pgvector for 1536-dimensional embeddings.
Provide:
1. Table DDL with partition strategy and HNSW index (m=16, ef_construction=64);
2. Cosine similarity query with hybrid metadata filtering;
3. Explain analyze performance tuning recommendations and memory buffer settings (work_mem, maintenance_work_mem).`,
    tags: ['PostgreSQL', 'pgvector', 'SQL'],
  },
  {
    id: 'code-security-audit',
    category: 'coding',
    title: 'OWASP Top 10 Security Audit & Remediation',
    description: 'REST API va autentifikatsiya xavfsizligini tekshirish, zaifliklarni aniqlash va himoya choralari.',
    agentId: 'coding',
    prompt: `Conduct a rigorous cybersecurity review of modern Node.js/Express and FastAPI backends against the OWASP Top 10 (2025).
Highlight:
1. Broken Object Level Authorization (BOLA);
2. JWT signature confusion and replay attacks;
3. Server-Side Request Forgery (SSRF) and prompt injection vulnerabilities;
4. Concrete code snippets showing the vulnerability and its remediation.`,
    tags: ['Security', 'OWASP', 'Audit'],
  },

  // RESEARCH & ACADEMIC
  {
    id: 'research-rag-survey',
    category: 'research',
    title: 'State-of-the-Art RAG & GraphRAG Survey',
    description: 'RAG tizimlari, GraphRAG va gibrid qidiruv texnologiyalarining ilmiy tahlili va taqqoslashi.',
    agentId: 'research',
    prompt: `Produce an exhaustive scientific literature review comparing standard Vector RAG with GraphRAG and Hybrid Dense-Sparse retrieval (BM25 + ColBERT).
Detail:
- Indexing complexity and latency trade-offs;
- Hallucination reduction rates across multi-hop reasoning benchmarks;
- Real-world production deployment considerations;
- Cite key peer-reviewed works and arXiv preprints with publication dates.`,
    tags: ['Research', 'RAG', 'GraphRAG'],
  },
  {
    id: 'research-world-economics',
    category: 'research',
    title: 'Global Macroeconomic & Tech Trends',
    description: 'Jahon Banki koʻrsatkichlari, YaIM oʻsishi va raqamli iqtisodiyot dinamikasini tahlil qilish.',
    agentId: 'research',
    prompt: `Correlate recent World Bank economic indicators with global investments in Artificial Intelligence and cloud infrastructure over 2022-2026.
Synthesize findings into key macro trends, regional leadership (US, EU, Asia-Pacific, Central Asia), and strategic forecasts.`,
    tags: ['Economics', 'World Bank', 'Trends'],
  },

  // BUSINESS & STRATEGY
  {
    id: 'biz-saas-economics',
    category: 'business',
    title: 'SaaS Unit Economics & CAC/LTV Model',
    description: 'B2B SaaS mahsulotining moliyaviy modeli, churn rate va rentabellik hisob-kitoblari.',
    agentId: 'data_analysis',
    prompt: `Build a comprehensive financial model for an Enterprise B2B AI SaaS product with tiered pricing ($99/mo Pro, $999/mo Enterprise).
Calculate:
1. LTV/CAC ratio across 3-year cohort;
2. Net Revenue Retention (NRR) with 5% monthly upsell and 1.5% churn;
3. Gross margins accounting for LLM inference token API costs;
4. Break-even timeline and sensitivity matrix in markdown tables.`,
    tags: ['Finance', 'SaaS', 'Metrics'],
  },

  // STEM & MATHEMATICS
  {
    id: 'stem-transformer-math',
    category: 'stem',
    title: 'Mathematical Derivation of Scaled Dot-Product Attention',
    description: 'Transformer arxitekturasidagi Attention mexanizmining toʻliq matematik isboti va gradient hisobi.',
    agentId: 'mathematics',
    prompt: `Provide a rigorous step-by-step mathematical proof and analytical derivation of Scaled Dot-Product Attention:
Attention(Q, K, V) = softmax((Q * K^T) / sqrt(d_k)) * V
Explain:
1. Why scaling by 1/sqrt(d_k) prevents softmax gradient vanishing at large dimensions;
2. Step-by-step matrix dimensions tracking;
3. Numerical example with 3-dimensional queries, keys, and values.`,
    tags: ['Mathematics', 'Transformers', 'STEM'],
  },
];
