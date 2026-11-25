import fs from 'fs';
import os from 'os';
import path from 'path';

// Define the 16 exact tables requested in Section 14:
// 1. users
// 2. user_profiles
// 3. conversations
// 4. messages
// 5. user_memories
// 6. uploaded_files
// 7. documents
// 8. document_chunks
// 9. embeddings
// 10. ai_tasks
// 11. agent_execution_logs
// 12. tool_permissions
// 13. user_settings
// 14. model_configurations
// 15. usage_statistics
// 16. authentication_sessions

export interface DBData {
  users: Array<{
    id: string;
    email: string;
    username: string;
    password_hash: string;
    role: string;
    created_at: string;
    updated_at: string;
  }>;
  user_profiles: Array<{
    id: string;
    user_id: string;
    display_name: string;
    bio: string;
    avatar_url: string;
    preferences: Record<string, any>;
    created_at: string;
  }>;
  conversations: Array<{
    id: string;
    user_id: string;
    title: string;
    pinned: boolean;
    model: string;
    created_at: string;
    updated_at: string;
  }>;
  messages: Array<{
    id: string;
    conversation_id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    reasoning?: string;
    thinkingTimeMs?: number;
    tool_calls?: any[];
    citations?: any[];
    attachments?: any[];
    followups?: string[];
    model?: string;
    tokens?: number;
    created_at: string;
  }>;
  user_memories: Array<{
    id: string;
    user_id: string;
    category: 'preference' | 'fact' | 'project' | 'rule' | 'summary';
    content: string;
    importance: number; // 1 to 5
    verified: boolean;
    embedding?: number[];
    created_at: string;
    updated_at: string;
  }>;
  uploaded_files: Array<{
    id: string;
    user_id: string;
    filename: string;
    file_type: string;
    file_size: number;
    storage_path: string;
    created_at: string;
  }>;
  documents: Array<{
    id: string;
    user_id: string;
    file_id?: string;
    title: string;
    content: string;
    meta_data: Record<string, any>;
    created_at: string;
  }>;
  document_chunks: Array<{
    id: string;
    document_id: string;
    chunk_index: number;
    content: string;
    token_count: number;
    created_at: string;
  }>;
  embeddings: Array<{
    id: string;
    entity_type: 'memory' | 'document_chunk' | 'message';
    entity_id: string;
    vector: number[];
    dimension: number;
    created_at: string;
  }>;
  ai_tasks: Array<{
    id: string;
    user_id: string;
    title: string;
    status: 'pending' | 'planning' | 'running' | 'completed' | 'failed' | 'paused';
    plan: Array<{
      step: number;
      action: string;
      tool: string;
      status: 'pending' | 'running' | 'completed' | 'failed';
      detail?: string;
    }>;
    result?: string;
    error?: string;
    created_at: string;
    updated_at: string;
  }>;
  agent_execution_logs: Array<{
    id: string;
    task_id: string;
    step_number: number;
    action: string;
    input_data: any;
    output_data: any;
    status: 'success' | 'warning' | 'error';
    timestamp: string;
  }>;
  tool_permissions: Array<{
    id: string;
    user_id: string;
    tool_name: string;
    is_enabled: boolean;
    requires_confirmation: boolean;
    created_at: string;
  }>;
  user_settings: Array<{
    id: string;
    user_id: string;
    theme: 'dark' | 'light' | 'system';
    language: 'uz_latn' | 'uz_cyrl' | 'en' | 'ru';
    auto_memory: boolean;
    voice_speed: number;
    voice_pitch: number;
    notification_enabled: boolean;
    created_at: string;
  }>;
  model_configurations: Array<{
    id: string;
    user_id: string;
    provider: string;
    model_name: string;
    thinking_level: 'LOW' | 'MEDIUM' | 'HIGH';
    system_prompt: string;
    max_tokens: number;
    created_at: string;
  }>;
  usage_statistics: Array<{
    id: string;
    user_id: string;
    prompt_tokens: number;
    candidate_tokens: number;
    total_requests: number;
    date: string;
  }>;
  authentication_sessions: Array<{
    id: string;
    user_id: string;
    session_token: string;
    ip_address: string;
    expires_at: string;
    created_at: string;
  }>;
  knowledge_sources: Array<{
    id: string;
    key: string;
    name: string;
    category: 'encyclopedia' | 'academic' | 'medical' | 'economics' | 'geography' | 'books' | 'code' | 'space' | 'tech' | 'biodiversity';
    source_type: string;
    coverage: string;
    endpoint: string;
    rate_limit: string;
    status: 'online' | 'degraded' | 'offline';
    last_verified: string;
  }>;
  search_history: Array<{
    id: string;
    user_id: string;
    query: string;
    sources_queried: string[];
    results_count: number;
    created_at: string;
  }>;
  audit_logs: Array<{
    id: string;
    user_id: string;
    action: string;
    resource: string;
    ip_address: string;
    status: 'success' | 'warning' | 'denied';
    timestamp: string;
  }>;
}

let activeDataDir = path.resolve(process.cwd(), 'data');
let activeDbFile = path.join(activeDataDir, 'nexora_database.json');

function resolveWritableDbPaths(): { dir: string; file: string } {
  const candidates = [
    path.resolve(process.cwd(), 'data'),
    path.join(os.tmpdir(), 'umidjonai-data'),
  ];
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return { dir, file: path.join(dir, 'nexora_database.json') };
    } catch {
      // try next writable location
    }
  }
  return { dir: activeDataDir, file: activeDbFile };
}

const resolvedPaths = resolveWritableDbPaths();
activeDataDir = resolvedPaths.dir;
activeDbFile = resolvedPaths.file;
const DB_FILE = activeDbFile;

// Mathematical vector cosine similarity implementation (pgvector equivalent)
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(vecA.length, vecB.length);
  for (let i = 0; i < len; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Generate simple 64-dimensional semantic pseudo-embedding based on lexical & character n-grams
// when external embedding API is unreachable
export function generateLocalEmbedding(text: string): number[] {
  const dim = 64;
  const vec = new Array(dim).fill(0);
  const normalized = text.toLowerCase().trim();
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    const index = (code * (i + 1) * 31) % dim;
    vec[index] += 1;
  }
  // Normalize vector
  let sumSq = 0;
  for (let i = 0; i < dim; i++) {
    sumSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSq) || 1;
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

class DatabaseEngine {
  private data: DBData;
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.data = this.loadInitial();
  }

  private loadInitial(): DBData {
    const seeds = this.getSeeds();
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        const merged: DBData = { ...seeds, ...parsed };
        // Migrate legacy invalid model identifiers to gemini-4-hydrogen
        if (Array.isArray(merged.model_configurations)) {
          merged.model_configurations.forEach((m) => {
            if (m.model_name === 'gemini-3.8-flash') m.model_name = 'gemini-4-hydrogen';
            if (typeof m.system_prompt === 'string') {
              m.system_prompt = m.system_prompt.replace(/NEXORA AI/g, 'UmidjonAi');
              if (m.system_prompt.includes('18 global databases')) {
                m.system_prompt =
                  'You are UmidjonAi, a universal expert AI assistant across science, technology, coding, finance, law, history, languages, and daily life with rigorous reasoning and fact verification.';
              }
            }
          });
        }
        if (Array.isArray(merged.conversations)) {
          merged.conversations.forEach((c) => {
            if (c.model === 'gemini-3.8-flash') c.model = 'gemini-4-hydrogen';
          });
          // Clean out untouched legacy welcome conversation so start screen stays clean
          const hasOnlyWelcomeMsg =
            Array.isArray(merged.messages) &&
            merged.messages.filter((m) => m.conversation_id === 'conv_welcome_1').length <= 1;
          if (hasOnlyWelcomeMsg) {
            merged.conversations = merged.conversations.filter((c) => c.id !== 'conv_welcome_1');
            merged.messages = (merged.messages || []).filter((m) => m.id !== 'msg_welcome_1');
          }
        }
        if (Array.isArray(merged.user_memories)) {
          merged.user_memories.forEach((mem) => {
            if (mem.id === 'mem_2') {
              mem.content = 'Platform name is UmidjonAi with vector search, image creation, and global knowledge tools.';
            }
          });
        }
        if (Array.isArray(merged.documents)) {
          merged.documents.forEach((doc) => {
            if (doc.id === 'doc_spec_1') {
              doc.content = seeds.documents[0].content;
            }
          });
        }
        if (Array.isArray(merged.document_chunks)) {
          merged.document_chunks.forEach((chk) => {
            if (chk.id === 'chk_1') {
              chk.content = seeds.document_chunks[0].content;
            }
          });
        }
        if (Array.isArray(merged.user_profiles)) {
          merged.user_profiles.forEach((p) => {
            if (p.avatar_url?.includes('unsplash.com')) p.avatar_url = '';
          });
        }
        // Ensure all 25 global knowledge sources are synced into existing DB
        merged.knowledge_sources = seeds.knowledge_sources;
        return merged;
      } catch (err) {
        console.error('Error reading database file, initializing with seeds:', err);
      }
    }

    this.saveDirect(seeds);
    return seeds;
  }

  private getSeeds(): DBData {
    const now = new Date().toISOString();
    const defaultUserId = 'usr_nexora_admin';

    return {
      users: [
        {
          id: defaultUserId,
          email: 'admin@nexora.ai',
          username: 'NexoraArchitect',
          password_hash: 'scrypt:8192:16:1$nexora_salt$hash_secured',
          role: 'administrator',
          created_at: now,
          updated_at: now,
        },
      ],
      user_profiles: [
        {
          id: 'prof_nexora_admin',
          user_id: defaultUserId,
          display_name: 'Lead AI Engineer',
          bio: 'Architecting intelligent autonomous agents and deep reasoning models.',
          avatar_url: '',
          preferences: { timezone: 'UTC', codeStyle: 'functional' },
          created_at: now,
        },
      ],
      conversations: [],
      messages: [],
      user_memories: [
        {
          id: 'mem_1',
          user_id: defaultUserId,
          category: 'preference',
          content: 'User prefers concise, mathematically rigorous reasoning with clean TypeScript and Python code implementations.',
          importance: 5,
          verified: true,
          embedding: generateLocalEmbedding('User prefers concise, mathematically rigorous reasoning with clean TypeScript and Python code implementations.'),
          created_at: now,
          updated_at: now,
        },
        {
          id: 'mem_2',
          user_id: defaultUserId,
          category: 'project',
          content: 'Platform name is UmidjonAi with vector search, image creation, and global knowledge tools.',
          importance: 5,
          verified: true,
          embedding: generateLocalEmbedding('Platform name is UmidjonAi with vector search, image creation, and global knowledge tools.'),
          created_at: now,
          updated_at: now,
        },
        {
          id: 'mem_3',
          user_id: defaultUserId,
          category: 'fact',
          content: 'Multilingual support includes Uzbek Latin, Uzbek Cyrillic, English, and Russian with automatic language detection.',
          importance: 4,
          verified: true,
          embedding: generateLocalEmbedding('Multilingual support includes Uzbek Latin, Uzbek Cyrillic, English, and Russian with automatic language detection.'),
          created_at: now,
          updated_at: now,
        },
      ],
      uploaded_files: [
        {
          id: 'file_spec_1',
          user_id: defaultUserId,
          filename: 'UmidjonAi_System_Architecture.md',
          file_type: 'text/markdown',
          file_size: 4096,
          storage_path: '/data/uploads/UmidjonAi_System_Architecture.md',
          created_at: now,
        },
      ],
      documents: [
        {
          id: 'doc_spec_1',
          user_id: defaultUserId,
          file_id: 'file_spec_1',
          title: 'UmidjonAi System Specification & Architecture Whitepaper',
          content: 'UmidjonAi is an advanced personal artificial intelligence platform built on full-stack architecture with cognitive reasoning, persistent database, vector embeddings, global knowledge retrieval, image generation, and autonomous task execution. Key subsystems include: 1. Multi-turn reasoning engine. 2. Knowledge Base with vector chunking. 3. Tool manager with human confirmation for destructive actions. 4. Code debugger and sandboxed runner.',
          meta_data: { pages: 1, author: 'UmidjonAi Research' },
          created_at: now,
        },
      ],
      document_chunks: [
        {
          id: 'chk_1',
          document_id: 'doc_spec_1',
          chunk_index: 0,
          content: 'UmidjonAi is an advanced personal artificial intelligence platform built on full-stack architecture with cognitive reasoning, persistent database, vector embeddings, global knowledge retrieval, image generation, and autonomous task execution.',
          token_count: 28,
          created_at: now,
        },
        {
          id: 'chk_2',
          document_id: 'doc_spec_1',
          chunk_index: 1,
          content: 'Key subsystems include: 1. Multi-turn reasoning engine. 2. Knowledge Base with vector chunking. 3. Tool manager with human confirmation for destructive actions. 4. Code debugger and sandboxed runner.',
          token_count: 32,
          created_at: now,
        },
      ],
      embeddings: [
        {
          id: 'emb_chk_1',
          entity_type: 'document_chunk',
          entity_id: 'chk_1',
          vector: generateLocalEmbedding('UmidjonAi is an advanced personal artificial intelligence platform built on full-stack architecture'),
          dimension: 64,
          created_at: now,
        },
        {
          id: 'emb_chk_2',
          entity_type: 'document_chunk',
          entity_id: 'chk_2',
          vector: generateLocalEmbedding('Key subsystems include: Multi-turn reasoning engine, Knowledge Base with vector chunking'),
          dimension: 64,
          created_at: now,
        },
      ],
      ai_tasks: [
        {
          id: 'task_demo_1',
          user_id: defaultUserId,
          title: 'Analyze market trends and draft executive summary',
          status: 'completed',
          plan: [
            { step: 1, action: 'Query Knowledge Base for market datasets', tool: 'knowledge_search', status: 'completed', detail: 'Retrieved 4 relevant data records.' },
            { step: 2, action: 'Execute statistical calculations', tool: 'calculator', status: 'completed', detail: 'Computed growth velocity at 28.4% YoY.' },
            { step: 3, action: 'Synthesize executive summary and audit findings', tool: 'ai_reasoner', status: 'completed', detail: 'Produced 3-paragraph executive brief.' },
          ],
          result: 'Analysis successfully finalized with verified statistical metrics and citations.',
          created_at: now,
          updated_at: now,
        },
      ],
      agent_execution_logs: [
        {
          id: 'log_1',
          task_id: 'task_demo_1',
          step_number: 1,
          action: 'knowledge_search',
          input_data: { query: 'market trends 2026' },
          output_data: { matches: 2, confidence: 0.94 },
          status: 'success',
          timestamp: now,
        },
        {
          id: 'log_2',
          task_id: 'task_demo_1',
          step_number: 2,
          action: 'calculator',
          input_data: { expr: '(128.4 - 100) / 100 * 100' },
          output_data: { result: 28.4 },
          status: 'success',
          timestamp: now,
        },
      ],
      tool_permissions: [
        { id: 'perm_1', user_id: defaultUserId, tool_name: 'web_search', is_enabled: true, requires_confirmation: false, created_at: now },
        { id: 'perm_2', user_id: defaultUserId, tool_name: 'code_runner', is_enabled: true, requires_confirmation: false, created_at: now },
        { id: 'perm_3', user_id: defaultUserId, tool_name: 'knowledge_retriever', is_enabled: true, requires_confirmation: false, created_at: now },
        { id: 'perm_4', user_id: defaultUserId, tool_name: 'database_query', is_enabled: true, requires_confirmation: true, created_at: now },
        { id: 'perm_5', user_id: defaultUserId, tool_name: 'file_system_write', is_enabled: true, requires_confirmation: true, created_at: now },
      ],
      user_settings: [
        {
          id: 'set_1',
          user_id: defaultUserId,
          theme: 'dark',
          language: 'en',
          auto_memory: true,
          voice_speed: 1.0,
          voice_pitch: 1.0,
          notification_enabled: true,
          created_at: now,
        },
      ],
      model_configurations: [
        {
          id: 'mcfg_1',
          user_id: defaultUserId,
          provider: 'Google AI Studio',
          model_name: 'gemini-4-hydrogen',
          thinking_level: 'MEDIUM',
          system_prompt: 'You are UmidjonAi, a universal expert AI assistant across science, technology, coding, finance, law, history, languages, and daily life with rigorous reasoning and fact verification.',
          max_tokens: 8192,
          created_at: now,
        },
      ],
      usage_statistics: [
        {
          id: 'stat_1',
          user_id: defaultUserId,
          prompt_tokens: 12450,
          candidate_tokens: 38200,
          total_requests: 48,
          date: new Date().toISOString().split('T')[0],
        },
      ],
      authentication_sessions: [
        {
          id: 'sess_1',
          user_id: defaultUserId,
          session_token: 'nexora_auth_token_root_session',
          ip_address: '127.0.0.1',
          expires_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
          created_at: now,
        },
      ],
      knowledge_sources: [
        {
          id: 'src_wikipedia',
          key: 'wikipedia',
          name: 'Wikipedia Global Encyclopedia',
          category: 'encyclopedia',
          source_type: 'Multilingual Encyclopedia (UZ / EN / RU)',
          coverage: '63M+ Articles in 300+ Languages',
          endpoint: 'https://*.wikipedia.org/w/api.php',
          rate_limit: '200 req/min',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_wikidata',
          key: 'wikidata',
          name: 'Wikidata Knowledge Graph',
          category: 'encyclopedia',
          source_type: 'Structured Semantic Entities',
          coverage: '110M+ Structured Knowledge Items',
          endpoint: 'https://www.wikidata.org/w/api.php',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_openalex',
          key: 'openalex',
          name: 'OpenAlex Global Research Index',
          category: 'academic',
          source_type: 'Worldwide Academic Graph',
          coverage: '250M+ Papers, Authors & Citations',
          endpoint: 'https://api.openalex.org/works',
          rate_limit: '10 req/s',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_arxiv',
          key: 'arxiv',
          name: 'arXiv Scientific Preprints',
          category: 'academic',
          source_type: 'Physics, Math, CS & AI Preprints',
          coverage: '2.5M+ Open Scientific E-Prints',
          endpoint: 'https://export.arxiv.org/api/query',
          rate_limit: '1 req/3s',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_crossref',
          key: 'crossref',
          name: 'Crossref Scholarly DOI Registry',
          category: 'academic',
          source_type: 'Peer-Reviewed Journals & DOIs',
          coverage: '155M+ Indexed Academic Works',
          endpoint: 'https://api.crossref.org/works',
          rate_limit: '50 req/s',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_pubmed',
          key: 'pubmed',
          name: 'PubMed / NIH Medical Library',
          category: 'medical',
          source_type: 'Biomedical & Clinical Literature',
          coverage: '37M+ Medical & Life Science Citations',
          endpoint: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils',
          rate_limit: '3 req/s',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_doaj',
          key: 'doaj',
          name: 'DOAJ Open Access Journals',
          category: 'academic',
          source_type: 'Global Open Access Journals',
          coverage: '20,000+ Peer-Reviewed Journals',
          endpoint: 'https://doaj.org/api/search/articles',
          rate_limit: '2 req/s',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_worldbank',
          key: 'worldbank',
          name: 'The World Bank Open Data',
          category: 'economics',
          source_type: 'Macroeconomic & Development Stats',
          coverage: '217 Economies · 1,400+ Indicators',
          endpoint: 'https://api.worldbank.org/v2',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_countries',
          key: 'countries',
          name: 'REST Countries Global Registry',
          category: 'geography',
          source_type: 'Sovereign Nations & Demographics',
          coverage: '250 Countries & Territories',
          endpoint: 'https://restcountries.com/v3.1',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_geography',
          key: 'geography',
          name: 'Open-Meteo Geo & Climate',
          category: 'geography',
          source_type: 'World Cities, Elevation & Weather',
          coverage: 'Global Geocoding + Live Telemetry',
          endpoint: 'https://geocoding-api.open-meteo.com/v1',
          rate_limit: '10,000 req/day',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_openlibrary',
          key: 'openlibrary',
          name: 'Open Library (Internet Archive)',
          category: 'books',
          source_type: 'Worldwide Books & Authors Catalog',
          coverage: '30M+ Books, ISBNs & Editions',
          endpoint: 'https://openlibrary.org/search.json',
          rate_limit: '100 req/5min',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_github',
          key: 'github',
          name: 'GitHub Open Source Registry',
          category: 'code',
          source_type: 'Global Software & Codebases',
          coverage: '420M+ Repositories Worldwide',
          endpoint: 'https://api.github.com/search/repositories',
          rate_limit: '60 req/hr unauth',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_nasa',
          key: 'nasa',
          name: 'NASA Open Science Archive',
          category: 'space',
          source_type: 'Space Missions & Astronomy Data',
          coverage: '140,000+ Official NASA Records',
          endpoint: 'https://images-api.nasa.gov/search',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_technews',
          key: 'technews',
          name: 'Hacker News Engineering Index',
          category: 'tech',
          source_type: 'Global Tech & AI Discussions',
          coverage: '40M+ Tech Stories & Threads',
          endpoint: 'https://hn.algolia.com/api/v1/search',
          rate_limit: '10,000 req/hr',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_biodiversity',
          key: 'biodiversity',
          name: 'GBIF Global Biodiversity',
          category: 'biodiversity',
          source_type: 'World Species & Taxonomy Index',
          coverage: '2.9B+ Species Occurrence Records',
          endpoint: 'https://api.gbif.org/v1/species/search',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_stackoverflow',
          key: 'stackoverflow',
          name: 'StackOverflow Engineering Q&A',
          category: 'code',
          source_type: 'Global Developer Solutions & Bugs',
          coverage: '24M+ Verified Programming Answers',
          endpoint: 'https://api.stackexchange.com/2.3',
          rate_limit: '300 req/day unauth',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_finance',
          key: 'finance',
          name: 'Global FX & Crypto Markets',
          category: 'economics',
          source_type: 'Live UZS / USD / EUR / RUB & Crypto',
          coverage: '160+ World Currencies + CoinGecko',
          endpoint: 'https://open.er-api.com/v6/latest/USD',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_dictionary',
          key: 'dictionary',
          name: 'Global Dictionary & Linguistics',
          category: 'encyclopedia',
          source_type: 'Lexical Definitions & Phonetics',
          coverage: 'Complete English Lexicon & IPA',
          endpoint: 'https://api.dictionaryapi.dev/api/v2',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_cbu',
          key: 'cbu',
          name: 'Central Bank of Uzbekistan (CBU.uz)',
          category: 'economics',
          source_type: 'Official UZS Daily Exchange Rates',
          coverage: 'USD, EUR, RUB, GBP, CNY, KZT & 70+ Currencies',
          endpoint: 'https://cbu.uz/uz/arkhiv-kursov-valyut/json/',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_clinicaltrials',
          key: 'clinicaltrials',
          name: 'NIH ClinicalTrials.gov Registry',
          category: 'medical',
          source_type: 'Global Clinical Studies & Protocols',
          coverage: '500,000+ Global Clinical Trials',
          endpoint: 'https://clinicaltrials.gov/api/v2/studies',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_osm',
          key: 'osm',
          name: 'OpenStreetMap Nominatim Geo',
          category: 'geography',
          source_type: 'Worldwide Places, Landmarks & Addresses',
          coverage: 'Global Planet OpenStreetMap Index',
          endpoint: 'https://nominatim.openstreetmap.org/search',
          rate_limit: '1 req/s',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_archive',
          key: 'archive',
          name: 'Internet Archive Global Library',
          category: 'books',
          source_type: 'Historical Texts, Manuscripts & Media',
          coverage: '40M+ Books, Historical Texts & Audio',
          endpoint: 'https://archive.org/advancedsearch.php',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_npm',
          key: 'npm',
          name: 'NPM JavaScript & TypeScript Registry',
          category: 'code',
          source_type: 'Global JS / TS Packages & Docs',
          coverage: '2.5M+ Open-Source Packages',
          endpoint: 'https://registry.npmjs.org/-/v1/search',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_pypi',
          key: 'pypi',
          name: 'PyPI Python Package Index',
          category: 'code',
          source_type: 'Official Python Libraries & Releases',
          coverage: '550,000+ Python Packages',
          endpoint: 'https://pypi.org/pypi/{pkg}/json',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
        {
          id: 'src_alquran',
          key: 'alquran',
          name: 'AlQuran Cloud Verified Registry',
          category: 'books',
          source_type: 'Quranic Text & Translations (UZ/EN/AR)',
          coverage: '114 Surahs · 6,236 Ayahs Verified',
          endpoint: 'https://api.alquran.cloud/v1',
          rate_limit: 'Unlimited',
          status: 'online',
          last_verified: now,
        },
      ],
      search_history: [
        {
          id: 'sh_1',
          user_id: defaultUserId,
          query: 'Quantum Computing and Fault Tolerance',
          sources_queried: ['Wikipedia', 'arXiv', 'OpenAlex'],
          results_count: 5,
          created_at: now,
        },
      ],
      audit_logs: [
        {
          id: 'audit_1',
          user_id: defaultUserId,
          action: 'SYSTEM_BOOT',
          resource: 'UMIDJONAI_RELATIONAL_PGVECTOR_ENGINE',
          ip_address: '127.0.0.1',
          status: 'success',
          timestamp: now,
        },
      ],
    };
  }

  private ensureDataDir() {
    if (!fs.existsSync(activeDataDir)) {
      fs.mkdirSync(activeDataDir, { recursive: true });
    }
  }

  private saveDirect(data: DBData) {
    const payload = JSON.stringify(data, null, 2);
    try {
      this.ensureDataDir();
      const tmpFile = `${activeDbFile}.tmp`;
      fs.writeFileSync(tmpFile, payload, 'utf-8');
      fs.renameSync(tmpFile, activeDbFile);
    } catch (e) {
      const fallbackDir = path.join(os.tmpdir(), 'umidjonai-data');
      try {
        if (!fs.existsSync(fallbackDir)) {
          fs.mkdirSync(fallbackDir, { recursive: true });
        }
        activeDataDir = fallbackDir;
        activeDbFile = path.join(fallbackDir, 'nexora_database.json');
        fs.writeFileSync(activeDbFile, payload, 'utf-8');
      } catch (fallbackErr) {
        console.error('Failed to write database file:', e, fallbackErr);
      }
    }
  }

  public save() {
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => {
      this.saveDirect(this.data);
    }, 150);
  }

  public flush() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
    this.saveDirect(this.data);
  }

  public getRawData(): DBData {
    return this.data;
  }

  private getSchemaCatalog(): Record<string, Array<{ name: string; type: string; pk?: boolean; fk?: string }>> {
    return {
      users: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'email', type: 'TEXT UNIQUE' },
        { name: 'username', type: 'TEXT UNIQUE' },
        { name: 'password_hash', type: 'TEXT' },
        { name: 'role', type: 'TEXT' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
        { name: 'updated_at', type: 'TIMESTAMPTZ' },
      ],
      user_profiles: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'display_name', type: 'TEXT' },
        { name: 'bio', type: 'TEXT' },
        { name: 'avatar_url', type: 'TEXT' },
        { name: 'preferences', type: 'JSONB' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      conversations: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'title', type: 'TEXT' },
        { name: 'pinned', type: 'BOOLEAN' },
        { name: 'model', type: 'TEXT' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
        { name: 'updated_at', type: 'TIMESTAMPTZ' },
      ],
      messages: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'conversation_id', type: 'TEXT', fk: 'conversations.id' },
        { name: 'role', type: 'TEXT' },
        { name: 'content', type: 'TEXT' },
        { name: 'reasoning', type: 'TEXT' },
        { name: 'thinkingTimeMs', type: 'INTEGER' },
        { name: 'citations', type: 'JSONB' },
        { name: 'model', type: 'TEXT' },
        { name: 'tokens', type: 'INTEGER' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      user_memories: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'category', type: 'TEXT' },
        { name: 'content', type: 'TEXT' },
        { name: 'importance', type: 'INTEGER' },
        { name: 'verified', type: 'BOOLEAN' },
        { name: 'embedding', type: 'VECTOR(64)' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
        { name: 'updated_at', type: 'TIMESTAMPTZ' },
      ],
      uploaded_files: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'filename', type: 'TEXT' },
        { name: 'file_type', type: 'TEXT' },
        { name: 'file_size', type: 'INTEGER' },
        { name: 'storage_path', type: 'TEXT' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      documents: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'file_id', type: 'TEXT', fk: 'uploaded_files.id' },
        { name: 'title', type: 'TEXT' },
        { name: 'content', type: 'TEXT' },
        { name: 'meta_data', type: 'JSONB' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      document_chunks: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'document_id', type: 'TEXT', fk: 'documents.id' },
        { name: 'chunk_index', type: 'INTEGER' },
        { name: 'content', type: 'TEXT' },
        { name: 'token_count', type: 'INTEGER' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      embeddings: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'entity_type', type: 'TEXT' },
        { name: 'entity_id', type: 'TEXT' },
        { name: 'vector', type: 'VECTOR(64)' },
        { name: 'dimension', type: 'INTEGER' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      ai_tasks: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'title', type: 'TEXT' },
        { name: 'status', type: 'TEXT' },
        { name: 'plan', type: 'JSONB' },
        { name: 'result', type: 'TEXT' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
        { name: 'updated_at', type: 'TIMESTAMPTZ' },
      ],
      agent_execution_logs: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'task_id', type: 'TEXT', fk: 'ai_tasks.id' },
        { name: 'step_number', type: 'INTEGER' },
        { name: 'action', type: 'TEXT' },
        { name: 'input_data', type: 'JSONB' },
        { name: 'output_data', type: 'JSONB' },
        { name: 'status', type: 'TEXT' },
        { name: 'timestamp', type: 'TIMESTAMPTZ' },
      ],
      tool_permissions: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'tool_name', type: 'TEXT' },
        { name: 'is_enabled', type: 'BOOLEAN' },
        { name: 'requires_confirmation', type: 'BOOLEAN' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      user_settings: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'theme', type: 'TEXT' },
        { name: 'language', type: 'TEXT' },
        { name: 'auto_memory', type: 'BOOLEAN' },
        { name: 'voice_speed', type: 'REAL' },
        { name: 'voice_pitch', type: 'REAL' },
        { name: 'notification_enabled', type: 'BOOLEAN' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      model_configurations: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'provider', type: 'TEXT' },
        { name: 'model_name', type: 'TEXT' },
        { name: 'thinking_level', type: 'TEXT' },
        { name: 'system_prompt', type: 'TEXT' },
        { name: 'max_tokens', type: 'INTEGER' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      usage_statistics: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'prompt_tokens', type: 'INTEGER' },
        { name: 'candidate_tokens', type: 'INTEGER' },
        { name: 'total_requests', type: 'INTEGER' },
        { name: 'date', type: 'DATE' },
      ],
      authentication_sessions: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'session_token', type: 'TEXT' },
        { name: 'ip_address', type: 'TEXT' },
        { name: 'expires_at', type: 'TIMESTAMPTZ' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      knowledge_sources: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'key', type: 'TEXT UNIQUE' },
        { name: 'name', type: 'TEXT' },
        { name: 'category', type: 'TEXT' },
        { name: 'source_type', type: 'TEXT' },
        { name: 'coverage', type: 'TEXT' },
        { name: 'endpoint', type: 'TEXT' },
        { name: 'rate_limit', type: 'TEXT' },
        { name: 'status', type: 'TEXT' },
        { name: 'last_verified', type: 'TIMESTAMPTZ' },
      ],
      search_history: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'query', type: 'TEXT' },
        { name: 'sources_queried', type: 'JSONB' },
        { name: 'results_count', type: 'INTEGER' },
        { name: 'created_at', type: 'TIMESTAMPTZ' },
      ],
      audit_logs: [
        { name: 'id', type: 'TEXT', pk: true },
        { name: 'user_id', type: 'TEXT', fk: 'users.id' },
        { name: 'action', type: 'TEXT' },
        { name: 'resource', type: 'TEXT' },
        { name: 'ip_address', type: 'TEXT' },
        { name: 'status', type: 'TEXT' },
        { name: 'timestamp', type: 'TIMESTAMPTZ' },
      ],
    };
  }

  // Schema Inspection
  public getTableStats() {
    const schemas = this.getSchemaCatalog();
    const tables: Record<
      string,
      {
        count: number;
        columns: string[];
        schema: Array<{ name: string; type: string; pk?: boolean; fk?: string }>;
      }
    > = {};
    for (const [key, rows] of Object.entries(this.data)) {
      const sample = Array.isArray(rows) && rows.length > 0 ? rows[0] : {};
      const definedSchema = schemas[key] || Object.keys(sample).map((name) => ({ name, type: 'TEXT' }));
      const columns = definedSchema.length > 0 ? definedSchema.map((c) => c.name) : Object.keys(sample);
      tables[key] = {
        count: Array.isArray(rows) ? rows.length : 0,
        columns,
        schema: definedSchema,
      };
    }
    return tables;
  }

  public getStorageStats() {
    let storageBytes = 0;
    try {
      if (fs.existsSync(activeDbFile)) {
        storageBytes = fs.statSync(activeDbFile).size;
      } else {
        storageBytes = Buffer.byteLength(JSON.stringify(this.data), 'utf-8');
      }
    } catch {
      storageBytes = Buffer.byteLength(JSON.stringify(this.data), 'utf-8');
    }

    const totalRecords = Object.values(this.data).reduce(
      (acc, rows) => acc + (Array.isArray(rows) ? rows.length : 0),
      0
    );
    const memoryVectors = this.data.user_memories.filter((m) => Array.isArray(m.embedding) && m.embedding.length > 0).length;
    const vectorsIndexed = this.data.embeddings.length + memoryVectors;
    const isTmpStorage = activeDataDir.startsWith(os.tmpdir());

    return {
      total_records: totalRecords,
      vectors_indexed: vectorsIndexed,
      storage_bytes: storageBytes,
      storage_mode: isTmpStorage ? 'Container Ephemeral (/tmp)' : 'Local Persistent JSON',
    };
  }

  public searchAllVectors(query: string, topK = 8) {
    const queryVec = generateLocalEmbedding(query);
    const results: Array<{
      id: string;
      entity_type: 'user_memory' | 'document_chunk';
      title: string;
      content: string;
      score: number;
      dimension: number;
      created_at: string;
    }> = [];

    for (const mem of this.data.user_memories) {
      const vec = mem.embedding && mem.embedding.length > 0 ? mem.embedding : generateLocalEmbedding(mem.content);
      const score = cosineSimilarity(queryVec, vec);
      results.push({
        id: mem.id,
        entity_type: 'user_memory',
        title: `Memory (${mem.category} · importance ${mem.importance}/5)`,
        content: mem.content,
        score,
        dimension: vec.length,
        created_at: mem.created_at,
      });
    }

    for (const chk of this.data.document_chunks) {
      const emb = this.data.embeddings.find((e) => e.entity_id === chk.id);
      const vec = emb ? emb.vector : generateLocalEmbedding(chk.content);
      const doc = this.data.documents.find((d) => d.id === chk.document_id);
      const score = cosineSimilarity(queryVec, vec);
      results.push({
        id: chk.id,
        entity_type: 'document_chunk',
        title: doc ? `${doc.title} · Chunk #${chk.chunk_index + 1}` : `Chunk #${chk.chunk_index + 1}`,
        content: chk.content,
        score,
        dimension: vec.length,
        created_at: chk.created_at,
      });
    }

    return results.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  private evaluateWhere(row: Record<string, any>, whereClause: string): boolean {
    const orParts = whereClause.split(/\s+OR\s+/i);
    return orParts.some((orPart) => {
      const andParts = orPart.split(/\s+AND\s+/i);
      return andParts.every((condRaw) => {
        const cond = condRaw.trim();
        const nullMatch = cond.match(/^([a-zA-Z0-9_]+)\s+IS\s+(NOT\s+)?NULL$/i);
        if (nullMatch) {
          const val = row[nullMatch[1]];
          return nullMatch[2] ? val !== null && val !== undefined : val === null || val === undefined;
        }
        const opMatch = cond.match(
          /^([a-zA-Z0-9_]+)\s*(=|!=|<>|>=|<=|>|<|ILIKE|LIKE)\s*(?:'([^']*)'|"([^"]*)"|([^\s]+))$/i
        );
        if (!opMatch) return true;
        const col = opMatch[1];
        const op = opMatch[2].toUpperCase();
        const rawTarget = opMatch[3] ?? opMatch[4] ?? opMatch[5] ?? '';
        const cellVal = row[col];

        if (op === 'LIKE' || op === 'ILIKE') {
          const escaped = rawTarget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
          return new RegExp(`^${escaped}$`, 'i').test(String(cellVal ?? ''));
        }

        const numCell = Number(cellVal);
        const numTarget = Number(rawTarget);
        const cmpNumeric =
          cellVal !== '' &&
          cellVal !== null &&
          cellVal !== undefined &&
          typeof cellVal !== 'boolean' &&
          !isNaN(numCell) &&
          !isNaN(numTarget);

        if (op === '=') {
          if (rawTarget.toLowerCase() === 'true' || rawTarget.toLowerCase() === 'false') {
            return String(cellVal).toLowerCase() === rawTarget.toLowerCase();
          }
          return cmpNumeric
            ? numCell === numTarget
            : String(cellVal ?? '').toLowerCase() === rawTarget.toLowerCase();
        }
        if (op === '!=' || op === '<>') {
          return cmpNumeric
            ? numCell !== numTarget
            : String(cellVal ?? '').toLowerCase() !== rawTarget.toLowerCase();
        }
        if (op === '>') return cmpNumeric ? numCell > numTarget : String(cellVal ?? '') > rawTarget;
        if (op === '<') return cmpNumeric ? numCell < numTarget : String(cellVal ?? '') < rawTarget;
        if (op === '>=') return cmpNumeric ? numCell >= numTarget : String(cellVal ?? '') >= rawTarget;
        if (op === '<=') return cmpNumeric ? numCell <= numTarget : String(cellVal ?? '') <= rawTarget;
        return true;
      });
    });
  }

  // Generic SQL Query Runner for Database Inspector
  public runQuery(query: string): {
    success: boolean;
    rows?: any[];
    error?: string;
    affected?: number;
    durationMs?: number;
    command?: string;
  } {
    const start = Date.now();
    const q = query.trim().replace(/;+\s*$/, '');
    const upper = q.toUpperCase();

    try {
      if (upper.startsWith('SHOW TABLES') || upper.startsWith('PRAGMA')) {
        const stats = this.getTableStats();
        return {
          success: true,
          command: 'SHOW TABLES',
          rows: Object.entries(stats).map(([table_name, info]) => ({
            table_name,
            row_count: info.count,
            column_count: info.columns.length,
            columns: info.columns.join(', '),
          })),
          durationMs: Date.now() - start,
        };
      }

      if (upper.startsWith('DESCRIBE ') || upper.startsWith('DESC ') || upper.startsWith('SHOW COLUMNS FROM ')) {
        const tblMatch = q.match(/(?:DESCRIBE|DESC|SHOW\s+COLUMNS\s+FROM)\s+([a-zA-Z0-9_]+)/i);
        if (!tblMatch) return { success: false, error: 'Table name is required for DESCRIBE.' };
        const tableName = tblMatch[1].toLowerCase();
        const stats = this.getTableStats();
        if (!stats[tableName]) return { success: false, error: `Table '${tableName}' does not exist.` };
        return {
          success: true,
          command: 'DESCRIBE',
          rows: stats[tableName].schema.map((col, idx) => ({
            ordinal: idx + 1,
            column_name: col.name,
            data_type: col.type,
            constraint: col.pk ? 'PRIMARY KEY' : col.fk ? `FOREIGN KEY -> ${col.fk}` : 'NULLABLE',
          })),
          durationMs: Date.now() - start,
        };
      }

      if (upper.startsWith('SELECT')) {
        const selectFromMatch = q.match(
          /^SELECT\s+([\s\S]+?)\s+FROM\s+([a-zA-Z0-9_]+)(?:\s+WHERE\s+([\s\S]+?))?(?:\s+ORDER\s+BY\s+([a-zA-Z0-9_]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?(?:\s+OFFSET\s+(\d+))?$/i
        );
        if (!selectFromMatch) {
          const fallbackFrom = q.match(/FROM\s+([a-zA-Z0-9_]+)/i);
          if (!fallbackFrom) {
            return { success: false, error: 'Invalid SELECT syntax. Expected: SELECT * FROM table [WHERE ...] [ORDER BY col ASC|DESC] [LIMIT n].' };
          }
          const tbl = fallbackFrom[1].toLowerCase() as keyof DBData;
          if (!this.data[tbl] || !Array.isArray(this.data[tbl])) {
            return { success: false, error: `Table '${tbl}' does not exist.` };
          }
          return {
            success: true,
            command: 'SELECT',
            rows: [...(this.data[tbl] as any[])],
            durationMs: Date.now() - start,
          };
        }

        const selectColsRaw = selectFromMatch[1].trim();
        const tableName = selectFromMatch[2].toLowerCase() as keyof DBData;
        const whereClause = selectFromMatch[3]?.trim();
        const orderCol = selectFromMatch[4]?.trim();
        const orderDir = (selectFromMatch[5] || 'ASC').toUpperCase();
        const limitVal = selectFromMatch[6] ? parseInt(selectFromMatch[6], 10) : null;
        const offsetVal = selectFromMatch[7] ? parseInt(selectFromMatch[7], 10) : 0;

        if (!this.data[tableName] || !Array.isArray(this.data[tableName])) {
          return { success: false, error: `Table '${tableName}' does not exist.` };
        }

        let rows = [...(this.data[tableName] as any[])];
        if (whereClause) {
          rows = rows.filter((r) => this.evaluateWhere(r, whereClause));
        }

        // COUNT(*) / COUNT(col) aggregation
        const countMatch = selectColsRaw.match(/^COUNT\(\s*(\*|[a-zA-Z0-9_]+)\s*\)(?:\s+AS\s+([a-zA-Z0-9_]+))?$/i);
        if (countMatch) {
          const alias = countMatch[2] || 'count';
          const count =
            countMatch[1] === '*'
              ? rows.length
              : rows.filter((r) => r[countMatch[1]] !== null && r[countMatch[1]] !== undefined).length;
          return {
            success: true,
            command: 'SELECT COUNT',
            rows: [{ [alias]: count }],
            durationMs: Date.now() - start,
          };
        }

        if (orderCol) {
          rows.sort((a, b) => {
            const va = a[orderCol];
            const vb = b[orderCol];
            if (typeof va === 'number' && typeof vb === 'number') {
              return orderDir === 'DESC' ? vb - va : va - vb;
            }
            const cmp = String(va ?? '').localeCompare(String(vb ?? ''));
            return orderDir === 'DESC' ? -cmp : cmp;
          });
        }

        if (offsetVal > 0) {
          rows = rows.slice(offsetVal);
        }
        if (limitVal !== null && !isNaN(limitVal)) {
          rows = rows.slice(0, limitVal);
        }

        if (selectColsRaw !== '*') {
          const cols = selectColsRaw.split(',').map((c) => c.trim()).filter(Boolean);
          rows = rows.map((r) => {
            const projected: Record<string, any> = {};
            for (const c of cols) {
              const aliasMatch = c.match(/^([a-zA-Z0-9_]+)\s+AS\s+([a-zA-Z0-9_]+)$/i);
              if (aliasMatch) {
                projected[aliasMatch[2]] = r[aliasMatch[1]];
              } else {
                projected[c] = r[c];
              }
            }
            return projected;
          });
        }

        return {
          success: true,
          command: 'SELECT',
          rows,
          durationMs: Date.now() - start,
        };
      }

      if (upper.startsWith('UPDATE ')) {
        const updMatch = q.match(/^UPDATE\s+([a-zA-Z0-9_]+)\s+SET\s+([\s\S]+?)(?:\s+WHERE\s+([\s\S]+))?$/i);
        if (!updMatch) return { success: false, error: 'Invalid UPDATE syntax. Expected: UPDATE table SET col = \'val\' WHERE ...' };
        const tableName = updMatch[1].toLowerCase() as keyof DBData;
        const rows = this.data[tableName];
        if (!rows || !Array.isArray(rows)) return { success: false, error: `Table '${tableName}' not found.` };
        const setParts = updMatch[2].split(',').map((s) => s.trim());
        const whereClause = updMatch[3]?.trim();

        let affected = 0;
        for (const row of rows as any[]) {
          if (!whereClause || this.evaluateWhere(row, whereClause)) {
            for (const part of setParts) {
              const kv = part.match(/^([a-zA-Z0-9_]+)\s*=\s*(?:'([^']*)'|"([^"]*)"|(.+))$/);
              if (kv) {
                const rawVal = kv[2] ?? kv[3] ?? kv[4]?.trim() ?? '';
                row[kv[1]] =
                  rawVal === 'true'
                    ? true
                    : rawVal === 'false'
                    ? false
                    : rawVal !== '' && !isNaN(Number(rawVal)) && kv[2] === undefined && kv[3] === undefined
                    ? Number(rawVal)
                    : rawVal;
              }
            }
            if ('updated_at' in row) row.updated_at = new Date().toISOString();
            affected++;
          }
        }
        if (affected > 0) this.save();
        return { success: true, command: 'UPDATE', affected, rows: [], durationMs: Date.now() - start };
      }

      if (upper.startsWith('DELETE FROM ')) {
        const delMatch = q.match(/^DELETE\s+FROM\s+([a-zA-Z0-9_]+)\s+WHERE\s+([\s\S]+)$/i);
        if (!delMatch) {
          return { success: false, error: 'DELETE requires a WHERE clause for safety (e.g., DELETE FROM search_history WHERE id = \'...\').' };
        }
        const tableName = delMatch[1].toLowerCase() as keyof DBData;
        const rows = this.data[tableName];
        if (!rows || !Array.isArray(rows)) return { success: false, error: `Table '${tableName}' not found.` };
        const before = rows.length;
        (this.data as any)[tableName] = (rows as any[]).filter((r) => !this.evaluateWhere(r, delMatch[2]));
        const affected = before - (this.data[tableName] as any[]).length;
        if (affected > 0) this.save();
        return { success: true, command: 'DELETE', affected, rows: [], durationMs: Date.now() - start };
      }

      if (upper.startsWith('INSERT INTO')) {
        const match = q.match(/^INSERT\s+INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)$/i);
        if (!match) {
          return { success: false, error: 'Expected syntax: INSERT INTO table (col1, col2) VALUES (\'v1\', \'v2\')' };
        }
        const tableName = match[1].toLowerCase() as keyof DBData;
        const target = this.data[tableName];
        if (!target || !Array.isArray(target)) return { success: false, error: `Table '${tableName}' not found.` };
        const cols = match[2].split(',').map((c) => c.trim());
        const vals = match[3].split(',').map((v) => v.trim().replace(/^['"]|['"]$/g, ''));
        const newRow: Record<string, any> = {
          id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          created_at: new Date().toISOString(),
        };
        cols.forEach((c, idx) => {
          const rawVal = vals[idx] ?? '';
          newRow[c] = rawVal === 'true' ? true : rawVal === 'false' ? false : rawVal !== '' && !isNaN(Number(rawVal)) ? Number(rawVal) : rawVal;
        });
        (target as any[]).unshift(newRow);
        this.save();
        return { success: true, command: 'INSERT', affected: 1, rows: [newRow], durationMs: Date.now() - start };
      }

      return {
        success: false,
        error: 'Unsupported SQL statement. Supported: SELECT, SHOW TABLES, DESCRIBE, INSERT INTO, UPDATE, DELETE FROM.',
        durationMs: Date.now() - start,
      };
    } catch (err: any) {
      return { success: false, error: err.message || 'SQL execution failed', durationMs: Date.now() - start };
    }
  }

  // Conversation Helpers
  public getConversations(userId: string) {
    return this.data.conversations
      .filter((c) => c.user_id === userId)
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  }

  public getConversation(id: string) {
    return this.data.conversations.find((c) => c.id === id);
  }

  public createConversation(userId: string, title = 'New Conversation', model = 'gemini-4-hydrogen') {
    const id = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const conv = {
      id,
      user_id: userId,
      title,
      pinned: false,
      model,
      created_at: now,
      updated_at: now,
    };
    this.data.conversations.unshift(conv);
    this.save();
    return conv;
  }

  public deleteConversation(id: string) {
    this.data.conversations = this.data.conversations.filter((c) => c.id !== id);
    this.data.messages = this.data.messages.filter((m) => m.conversation_id !== id);
    this.save();
    return true;
  }

  public updateConversation(id: string, updates: Partial<{ title: string; pinned: boolean; model: string }>) {
    const conv = this.data.conversations.find((c) => c.id === id);
    if (!conv) return null;
    if (updates.title !== undefined) conv.title = updates.title;
    if (updates.pinned !== undefined) conv.pinned = updates.pinned;
    if (updates.model !== undefined) conv.model = updates.model;
    conv.updated_at = new Date().toISOString();
    this.save();
    return conv;
  }

  public forkConversation(userId: string, sourceConversationId: string, upToMessageId?: string) {
    const source = this.data.conversations.find((c) => c.id === sourceConversationId);
    if (!source) return null;
    const allMsgs = this.getMessages(sourceConversationId);
    let sliced = allMsgs;
    if (upToMessageId) {
      const idx = allMsgs.findIndex((m) => m.id === upToMessageId);
      if (idx !== -1) {
        sliced = allMsgs.slice(0, idx + 1);
      }
    }

    const baseTitle = source.title.replace(/\s*\(Branch\)$/i, '').trim() || 'Conversation';
    const newConv = this.createConversation(userId, `${baseTitle} (Branch)`, source.model);
    const baseTime = Date.now();
    sliced.forEach((m, idx) => {
      this.data.messages.push({
        id: `msg_${baseTime}_${idx}_${Math.random().toString(36).substring(2, 7)}`,
        conversation_id: newConv.id,
        role: m.role,
        content: m.content,
        reasoning: m.reasoning,
        thinkingTimeMs: m.thinkingTimeMs,
        tool_calls: m.tool_calls,
        citations: m.citations,
        attachments: m.attachments,
        model: m.model,
        tokens: m.tokens,
        created_at: new Date(baseTime + idx).toISOString(),
      });
    });
    this.save();
    return { ...newConv, messages: this.getMessages(newConv.id) };
  }

  // Message Helpers
  public getMessages(conversationId: string) {
    return this.data.messages
      .filter((m) => m.conversation_id === conversationId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  public addMessage(msg: {
    conversation_id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    reasoning?: string;
    thinkingTimeMs?: number;
    tool_calls?: any[];
    citations?: any[];
    attachments?: any[];
    followups?: string[];
    model?: string;
    tokens?: number;
  }) {
    const id = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const fullMsg = {
      id,
      ...msg,
      created_at: new Date().toISOString(),
    };
    this.data.messages.push(fullMsg);

    // Update conversation timestamp
    const conv = this.data.conversations.find((c) => c.id === msg.conversation_id);
    if (conv) {
      conv.updated_at = fullMsg.created_at;
      if (conv.title === 'New Conversation' && msg.role === 'user') {
        conv.title = msg.content.slice(0, 42) + (msg.content.length > 42 ? '...' : '');
      }
    }

    this.save();
    return fullMsg;
  }

  // Memory Helpers (RAG & Semantic Retrieval)
  public getMemories(userId: string) {
    return this.data.user_memories.filter((m) => m.user_id === userId);
  }

  public addMemory(userId: string, category: 'preference' | 'fact' | 'project' | 'rule' | 'summary', content: string, importance = 3) {
    const id = `mem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const embedding = generateLocalEmbedding(content);
    const memory = {
      id,
      user_id: userId,
      category,
      content,
      importance,
      verified: true,
      embedding,
      created_at: now,
      updated_at: now,
    };
    this.data.user_memories.push(memory);
    this.save();
    return memory;
  }

  public searchMemories(userId: string, query: string, topK = 5): Array<DBData['user_memories'][0] & { score: number }> {
    const queryVec = generateLocalEmbedding(query);
    const userMems = this.getMemories(userId);

    const scored = userMems.map((mem) => {
      const score = mem.embedding ? cosineSimilarity(queryVec, mem.embedding) : 0;
      return { ...mem, score };
    });

    return scored
      .filter((m) => m.score > 0.05 || m.content.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  public deleteMemory(id: string) {
    this.data.user_memories = this.data.user_memories.filter((m) => m.id !== id);
    this.save();
    return true;
  }

  public updateMemory(id: string, updates: Partial<{ content: string; category: any; importance: number; verified: boolean }>) {
    const mem = this.data.user_memories.find((m) => m.id === id);
    if (!mem) return null;
    if (updates.content) {
      mem.content = updates.content;
      mem.embedding = generateLocalEmbedding(updates.content);
    }
    if (updates.category) mem.category = updates.category;
    if (updates.importance !== undefined) mem.importance = updates.importance;
    if (updates.verified !== undefined) mem.verified = updates.verified;
    mem.updated_at = new Date().toISOString();
    this.save();
    return mem;
  }

  // Document & RAG Chunk Helpers
  public getDocuments(userId: string) {
    return this.data.documents.filter((d) => d.user_id === userId);
  }

  public getDocument(id: string) {
    return this.data.documents.find((d) => d.id === id);
  }

  public addDocument(userId: string, title: string, content: string, meta_data: Record<string, any> = {}) {
    const id = `doc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const doc = {
      id,
      user_id: userId,
      title,
      content,
      meta_data,
      created_at: now,
    };
    this.data.documents.unshift(doc);

    // Split content into chunks (~300 characters each)
    const chunkSize = 350;
    const overlap = 50;
    let index = 0;
    for (let start = 0; start < content.length; start += chunkSize - overlap) {
      const chunkText = content.slice(start, start + chunkSize).trim();
      if (!chunkText) continue;
      const chunkId = `chk_${id}_${index}`;
      const chunk = {
        id: chunkId,
        document_id: id,
        chunk_index: index,
        content: chunkText,
        token_count: Math.ceil(chunkText.length / 4),
        created_at: now,
      };
      this.data.document_chunks.push(chunk);

      // Store chunk embedding
      const vec = generateLocalEmbedding(chunkText);
      this.data.embeddings.push({
        id: `emb_${chunkId}`,
        entity_type: 'document_chunk',
        entity_id: chunkId,
        vector: vec,
        dimension: vec.length,
        created_at: now,
      });

      index++;
    }

    this.save();
    return doc;
  }

  public searchDocumentChunks(query: string, topK = 4) {
    const queryVec = generateLocalEmbedding(query);
    const chunks = this.data.document_chunks;

    const scored = chunks.map((chunk) => {
      const emb = this.data.embeddings.find((e) => e.entity_id === chunk.id);
      const score = emb ? cosineSimilarity(queryVec, emb.vector) : 0;
      const doc = this.data.documents.find((d) => d.id === chunk.document_id);
      return {
        ...chunk,
        doc_title: doc?.title || 'Unknown Document',
        score,
      };
    });

    return scored
      .filter((c) => c.score > 0.05 || c.content.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  public deleteDocument(id: string) {
    this.data.documents = this.data.documents.filter((d) => d.id !== id);
    const chunkIds = this.data.document_chunks.filter((c) => c.document_id === id).map((c) => c.id);
    this.data.document_chunks = this.data.document_chunks.filter((c) => c.document_id !== id);
    this.data.embeddings = this.data.embeddings.filter((e) => !chunkIds.includes(e.entity_id));
    this.save();
    return true;
  }

  // Autonomous Agent Tasks
  public getTasks(userId: string) {
    return this.data.ai_tasks
      .filter((t) => t.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public getTask(id: string) {
    return this.data.ai_tasks.find((t) => t.id === id);
  }

  public createTask(userId: string, title: string, plan: DBData['ai_tasks'][0]['plan']) {
    const id = `task_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const task: DBData['ai_tasks'][0] = {
      id,
      user_id: userId,
      title,
      status: 'planning',
      plan,
      created_at: now,
      updated_at: now,
    };
    this.data.ai_tasks.unshift(task);
    this.save();
    return task;
  }

  public updateTask(id: string, updates: Partial<DBData['ai_tasks'][0]>) {
    const task = this.data.ai_tasks.find((t) => t.id === id);
    if (!task) return null;
    Object.assign(task, updates, { updated_at: new Date().toISOString() });
    this.save();
    return task;
  }

  public addExecutionLog(log: Omit<DBData['agent_execution_logs'][0], 'id' | 'timestamp'>) {
    const id = `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const entry = {
      ...log,
      id,
      timestamp: new Date().toISOString(),
    };
    this.data.agent_execution_logs.push(entry);
    this.save();
    return entry;
  }

  public getExecutionLogs(taskId: string) {
    return this.data.agent_execution_logs.filter((l) => l.task_id === taskId);
  }

  // Tool Permissions
  public getToolPermissions(userId: string) {
    return this.data.tool_permissions.filter((tp) => tp.user_id === userId);
  }

  public updateToolPermission(id: string, is_enabled: boolean, requires_confirmation: boolean) {
    const perm = this.data.tool_permissions.find((p) => p.id === id);
    if (!perm) return null;
    perm.is_enabled = is_enabled;
    perm.requires_confirmation = requires_confirmation;
    this.save();
    return perm;
  }

  // Settings & Model Config
  public getUserSettings(userId: string) {
    return this.data.user_settings.find((s) => s.user_id === userId) || this.data.user_settings[0];
  }

  public updateUserSettings(userId: string, updates: Partial<DBData['user_settings'][0]>) {
    let settings = this.data.user_settings.find((s) => s.user_id === userId);
    if (!settings) {
      settings = {
        id: `set_${Date.now()}`,
        user_id: userId,
        theme: 'dark',
        language: 'en',
        auto_memory: true,
        voice_speed: 1,
        voice_pitch: 1,
        notification_enabled: true,
        created_at: new Date().toISOString(),
        ...updates,
      };
      this.data.user_settings.push(settings);
    } else {
      Object.assign(settings, updates);
    }
    this.save();
    return settings;
  }

  public getModelConfig(userId: string) {
    return this.data.model_configurations.find((m) => m.user_id === userId) || this.data.model_configurations[0];
  }

  public updateModelConfig(userId: string, updates: Partial<DBData['model_configurations'][0]>) {
    let config = this.data.model_configurations.find((m) => m.user_id === userId);
    if (!config) {
      config = {
        id: `mcfg_${Date.now()}`,
        user_id: userId,
        provider: 'Google AI Studio',
        model_name: 'gemini-4-hydrogen',
        thinking_level: 'MEDIUM',
        system_prompt: 'You are UmidjonAi, a universal expert AI assistant across science, technology, coding, finance, law, history, languages, and daily life with rigorous reasoning and fact verification.',
        max_tokens: 8192,
        created_at: new Date().toISOString(),
        ...updates,
      };
      this.data.model_configurations.push(config);
    } else {
      Object.assign(config, updates);
    }
    this.save();
    return config;
  }

  // Usage Tracker
  public recordUsage(userId: string, promptTokens: number, candidateTokens: number) {
    const today = new Date().toISOString().split('T')[0];
    let stat = this.data.usage_statistics.find((s) => s.user_id === userId && s.date === today);
    if (!stat) {
      stat = {
        id: `stat_${Date.now()}`,
        user_id: userId,
        prompt_tokens: 0,
        candidate_tokens: 0,
        total_requests: 0,
        date: today,
      };
      this.data.usage_statistics.push(stat);
    }
    stat.prompt_tokens += promptTokens;
    stat.candidate_tokens += candidateTokens;
    stat.total_requests += 1;
    this.save();
  }

  public getUsage(userId: string) {
    return this.data.usage_statistics.filter((s) => s.user_id === userId);
  }

  // Knowledge Sources & Global Search
  public getKnowledgeSources() {
    return this.data.knowledge_sources;
  }

  public recordSearchHistory(userId: string, query: string, sources_queried: string[], results_count: number) {
    const id = `sh_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const entry = {
      id,
      user_id: userId,
      query,
      sources_queried,
      results_count,
      created_at: new Date().toISOString(),
    };
    this.data.search_history.unshift(entry);
    this.save();
    return entry;
  }

  public getSearchHistory(userId: string) {
    return this.data.search_history.filter((s) => s.user_id === userId);
  }

  // Audit Logs
  public recordAuditLog(userId: string, action: string, resource: string, ip_address = '127.0.0.1', status: 'success' | 'warning' | 'denied' = 'success') {
    const id = `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const log = {
      id,
      user_id: userId,
      action,
      resource,
      ip_address,
      status,
      timestamp: new Date().toISOString(),
    };
    this.data.audit_logs.unshift(log);
    this.save();
    return log;
  }

  public getAuditLogs(userId?: string) {
    if (userId) return this.data.audit_logs.filter((a) => a.user_id === userId);
    return this.data.audit_logs;
  }
}

export const db = new DatabaseEngine();
