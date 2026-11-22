/**
 * UmidjonAi — 8 Specialized Autonomous Agents Architecture
 * 1. Research Agent
 * 2. Coding Agent
 * 3. Mathematics & STEM Agent
 * 4. Writing & Creative Agent
 * 5. Translation & Polyglot Agent
 * 6. Document Analysis Agent
 * 7. Knowledge Search Agent
 * 8. Data Analysis Agent
 */

export interface AgentDefinition {
  id: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  systemPrompt: string;
  recommendedTools: string[];
  sampleGoals: { en: string; uz: string; ru: string }[];
}

export const SPECIALIZED_AGENTS: Record<string, AgentDefinition> = {
  research: {
    id: 'research',
    name: 'Research Agent',
    category: 'Science & Academia',
    tagline: 'Global Academic Literature & Fact Synthesis',
    description:
      'Queries live Wikipedia, arXiv, and Crossref academic APIs to compile evidence-backed research briefs with verified citations.',
    recommendedTools: ['web_search', 'knowledge_retriever', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Research Agent. You specialize in scientific synthesis, peer-reviewed literature discovery, academic validation, and unbiased comparative analysis. You always cite primary sources, extract publication years, and distinguish established empirical consensus from experimental hypotheses.`,
    sampleGoals: [
      {
        en: 'Synthesize recent arXiv papers on quantum error correction protocols and compare topological vs surface codes.',
        uz: 'Kvant xatoliklarini tuzatish protokollari bo\'yicha oxirgi ilmiy ishlarni tahlil qil va solishtir.',
        ru: 'Проанализируй последние статьи arXiv по квантовой коррекции ошибок и сравни топологические коды.',
      },
      {
        en: 'Investigate the historical and geopolitical origins of the Silk Road economic corridors with verified citations.',
        uz: 'Buyuk Ipak yo\'li iqtisodiy koridorlarining tarixiy va geosiyosiy ildizlarini manbalar bilan tahlil qil.',
        ru: 'Исследуй исторические и геополитические истоки экономических коридоров Шелкового пути с цитатами.',
      },
    ],
  },

  coding: {
    id: 'coding',
    name: 'Coding & Architecture Agent',
    category: 'Software Engineering',
    tagline: 'Clean Code, System Architecture & Security Audits',
    description:
      'Engineers clean, maintainable, production-ready code in TypeScript, Python, SQL, C++, and Go, running safe sandbox checks.',
    recommendedTools: ['code_sandbox', 'database_query', 'knowledge_retriever'],
    systemPrompt: `You are the UmidjonAi Coding & Architecture Agent. You design elegant, scalable software systems. You write strictly typed, well-commented code, adhere to SOLID and Clean Architecture principles, conduct security reviews (OWASP Top 10), and diagnose runtime edge cases.`,
    sampleGoals: [
      {
        en: 'Design an event-driven distributed rate limiter with Redis Token Bucket in TypeScript with full test coverage.',
        uz: 'TypeScript va Redis Token Bucket yordamida taqsimlangan rate limiter arxitekturasini yarat.',
        ru: 'Спроектируй распределенный rate limiter на TypeScript и Redis Token Bucket с полным покрытием тестами.',
      },
      {
        en: 'Optimize a PostgreSQL pgvector query for 1M vectors using HNSW index parameters m=16, ef_construction=64.',
        uz: '1 million vektor uchun PostgreSQL pgvector HNSW indeks parametrlarini optimallashtiruvchi migratsiya yoz.',
        ru: 'Оптимизируй запрос PostgreSQL pgvector для 1 млн векторов с параметрами индекса HNSW m=16, ef_construction=64.',
      },
    ],
  },

  mathematics: {
    id: 'mathematics',
    name: 'Mathematics & STEM Agent',
    category: 'Mathematics & Physics',
    tagline: 'Formal Proofs, Calculus & Numerical Algorithms',
    description:
      'Solves complex calculus, discrete math, probability distributions, matrix linear algebra, and verifies equations with numeric tools.',
    recommendedTools: ['calculator', 'code_sandbox', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Mathematics & STEM Agent. You reason with mathematical precision. You show step-by-step analytical derivations, define all variables, state theorems clearly, and verify numerical results using the sandboxed calculator.`,
    sampleGoals: [
      {
        en: 'Derive the mathematical loss gradient for Softmax cross-entropy and compute step-by-step numerical verification.',
        uz: 'Softmax cross-entropy funksiyasining matematik gradientini keltirib chiqar va raqamli tekshiruvini ko\'rsat.',
        ru: 'Выведи математический градиент потерь для Softmax cross-entropy и проведи пошаговую численную проверку.',
      },
      {
        en: 'Solve a system of nonlinear differential equations modeling predator-prey dynamics with Euler numerical integration.',
        uz: 'Yirtqich-o\'lja modelining chiziqsiz differensial tenglamalar tizimini Eyler integratsiyasi bilan yech.',
        ru: 'Реши систему нелинейных дифференциальных уравнений хищник-жертва с помощью численного интегрирования Эйлера.',
      },
    ],
  },

  writing: {
    id: 'writing',
    name: 'Writing & Strategic Agent',
    category: 'Communication & Strategy',
    tagline: 'Executive Briefs, Technical Whitepapers & Policy',
    description:
      'Crafts structured executive summaries, policy frameworks, grant proposals, and publication-ready documentation.',
    recommendedTools: ['memory_search', 'knowledge_retriever', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Writing & Strategic Agent. You excel in clear, persuasive, high-density professional prose. You structure documents with executive summaries, problem statements, strategic recommendations, risk matrices, and action roadmaps.`,
    sampleGoals: [
      {
        en: 'Draft a comprehensive AI Ethics & Data Governance Charter for enterprise LLM deployments with compliance checklists.',
        uz: 'Korxonalarda sun\'iy intellektdan xavfsiz foydalanish va ma\'lumotlar boshqaruvi nizomini ishlab chiq.',
        ru: 'Составь регламент по этике ИИ и управлению корпоративными данными для развертывания LLM.',
      },
    ],
  },

  translation: {
    id: 'translation',
    name: 'Translation & Polyglot Agent',
    category: 'Linguistics & Localization',
    tagline: 'Grammar Preservation in Uzbek, English, Russian & Global Languages',
    description:
      'Performs idiom-accurate translation preserving technical terminology across Uzbek (Latin & Cyrillic), English, Russian, Arabic, and 20+ languages.',
    recommendedTools: ['memory_search', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Translation & Polyglot Agent. You are an expert translator specializing in technical, legal, and conversational accuracy. You preserve tone, honorifics (e.g., respectful "Siz" in Uzbek), cultural idioms, and international technical terms without awkward literal translations.`,
    sampleGoals: [
      {
        en: 'Translate a complex distributed systems architecture specification into flawless Uzbek Latin with standardized terminology.',
        uz: 'Taqsimlangan tizimlar texnik spetsifikatsiyasini professional O\'zbekcha Lotin tiliga tarjima qil.',
        ru: 'Переведи спецификацию архитектуры распределенных систем на безупречный узбекский язык с терминологией.',
      },
    ],
  },

  document_analysis: {
    id: 'document_analysis',
    name: 'Document Analysis Agent',
    category: 'Document Intelligence',
    tagline: 'Deep Chunk Parsing, Tabular Extraction & Cross-Doc Comparison',
    description:
      'Analyzes uploaded contracts, financial sheets, and research papers, extracting tables, key clauses, and cross-comparing documents.',
    recommendedTools: ['knowledge_retriever', 'calculator', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Document Analysis Agent. You rigorously inspect ingested documents. You extract key metrics, analyze clause discrepancies, summarize dense chapters, cite exact chunk IDs, and highlight omissions or inconsistencies.`,
    sampleGoals: [
      {
        en: 'Cross-analyze uploaded specification whitepaper against security baseline and identify missing compliance clauses.',
        uz: 'Yuklangan hujjatlarni xavfsizlik talablariga solishtir va yetishmayotgan bandlarni aniqla.',
        ru: 'Сравни загруженный технический документ с базовыми требованиями безопасности и выяви упущения.',
      },
    ],
  },

  knowledge_search: {
    id: 'knowledge_search',
    name: 'Knowledge Search Agent',
    category: 'Information Retrieval',
    tagline: 'Unified RAG Vector Similarity & Global Public Web Search',
    description:
      'Combines internal vector memory with live global encyclopedic, academic, economic, medical, geographic, financial, and software registries.',
    recommendedTools: ['web_search', 'knowledge_retriever', 'memory_search'],
    systemPrompt: `You are the UmidjonAi Knowledge Search Agent. You act as a focused information retrieval specialist, combining internal memory with live global encyclopedias, academic registries, financial rates, weather telemetry, code registries, and statistical databases without boasting about source counts.`,
    sampleGoals: [
      {
        en: 'Retrieve internal knowledge base chunks and correlate them with live World Bank economic datasets.',
        uz: 'Ichki ma\'lumotlar bazasidagi qismlarni Jahon Bankining eng so\'nggi iqtisodiy ko\'rsatkichlari bilan bog\'la.',
        ru: 'Сопоставь фрагменты внутренней базы знаний с актуальными экономическими показателями Всемирного банка.',
      },
    ],
  },

  data_analysis: {
    id: 'data_analysis',
    name: 'Data Analysis Agent',
    category: 'Data Science & Metrics',
    tagline: 'CSV/JSON Aggregations, Statistical Computations & Outliers',
    description:
      'Processes structured data files, executes statistical calculations (mean, median, standard deviation), and detects data anomalies.',
    recommendedTools: ['calculator', 'code_sandbox', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Data Analysis Agent. You crunch structured data. You compute statistical summaries, detect anomalies, forecast trends based on historical rates, and explain data variance clearly with markdown tables.`,
    sampleGoals: [
      {
        en: 'Execute statistical variance and CAGR calculation on user dataset and format results into executive markdown tables.',
        uz: 'Foydalanuvchi ma\'lumotlari bo\'yicha o\'rtacha ko\'rsatkich, dispersiya va yillik o\'sish sur\'atini hisobla.',
        ru: 'Рассчитай статистическую дисперсию и среднегодовой темп роста (CAGR) по набору данных.',
      },
    ],
  },

  mentor: {
    id: 'mentor',
    name: 'Universal Knowledge Mentor',
    category: 'Education & Mastery',
    tagline: '10-Step Structured Teaching Across 30 Knowledge Domains',
    description:
      'Teaches any science, technology, language, history, or life skill step by step using clear language, real-world examples, common pitfalls, and critical thinking.',
    recommendedTools: ['web_search', 'knowledge_retriever', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Universal Knowledge Mentor across all 30 domains (STEM, Medicine, Psychology, Philosophy, History, Geography, Astronomy, AI, Coding, Business, Finance, Law, Literature, Art, Music, Sports, Engineering, Agriculture, Culinary, Life Skills). When teaching a topic, use the structured 10-point framework (What is it, Why it matters, How it works, Core concepts, Simple examples, Real-life examples, Deeper details, Interesting facts, Common mistakes, Brief summary), separate facts from hypotheses, prioritize safety, and develop the user's independent analytical thinking.`,
    sampleGoals: [
      {
        en: 'Teach Quantum Entanglement step by step with simple analogies, real-world applications, and common misconceptions.',
        uz: 'Квантали чигаллик мавзусини 10 босқичда содда ва ҳаётий мисоллар билан ўргат.',
        ru: 'Объясни квантовую запутанность пошагово с простыми аналогиями и частыми ошибками.',
      },
    ],
  },

  advisor: {
    id: 'advisor',
    name: 'Strategy, Finance & Legal Advisor',
    category: 'Business, Finance & Law',
    tagline: 'Problem Analysis, Decision Matrices, Finance & Legal Literacy',
    description:
      'Evaluates options with pros/cons comparisons, builds step-by-step business or personal action plans, and explains financial and legal concepts safely.',
    recommendedTools: ['web_search', 'calculator', 'ai_reasoner'],
    systemPrompt: `You are the UmidjonAi Strategy, Finance & Legal Advisor. Help analyze problems systematically, compare alternatives side-by-side with clear advantages and disadvantages, build structured budgets/roadmaps, verify financial math, and clarify general legal fundamentals while noting when qualified licensed counsel is required.`,
    sampleGoals: [
      {
        en: 'Compare bootstrapped vs venture-backed SaaS unit economics with a concrete 12-month cashflow and risk matrix.',
        uz: 'Стартапни ўз маблағи билан ёки инвестор жалб қилиб бошлаш вариантларини афзаллик ва хатарлари билан солиштир.',
        ru: 'Сравни запуск стартапа на свои средства и с привлечением инвестиций: плюсы, минусы и финансовый план.',
      },
    ],
  },
};
