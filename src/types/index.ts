export interface User {
  id: string;
  email: string;
  username: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  user_id: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  preferences: Record<string, any>;
  created_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  theme: 'dark' | 'light' | 'system';
  language: 'uz_latn' | 'uz_cyrl' | 'en' | 'ru';
  auto_memory: boolean;
  voice_speed: number;
  voice_pitch: number;
  notification_enabled: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  pinned: boolean;
  model: string;
  created_at: string;
  updated_at: string;
}

export interface MessageCitation {
  source: string;
  title: string;
  snippet: string;
  url: string;
  authorOrJournal?: string;
  publishedDate?: string;
  score?: number;
}

export interface MessageAttachment {
  name: string;
  mimeType: string;
  size?: number;
  previewUrl?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning?: string;
  thinkingTimeMs?: number;
  tool_calls?: any[];
  citations?: MessageCitation[];
  attachments?: MessageAttachment[];
  followups?: string[];
  model?: string;
  tokens?: number;
  created_at: string;
}

export interface Memory {
  id: string;
  user_id: string;
  category: 'preference' | 'fact' | 'project' | 'rule' | 'summary';
  content: string;
  importance: number;
  verified: boolean;
  embedding?: number[];
  created_at: string;
  updated_at: string;
  score?: number;
}

export interface Document {
  id: string;
  user_id: string;
  file_id?: string;
  title: string;
  content: string;
  meta_data: Record<string, any>;
  created_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
  token_count: number;
  doc_title?: string;
  score?: number;
  created_at: string;
}

export interface AgentTask {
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
}

export interface AgentExecutionLog {
  id: string;
  task_id: string;
  step_number: number;
  action: string;
  input_data: any;
  output_data: any;
  status: 'success' | 'warning' | 'error';
  timestamp: string;
}

export interface ToolPermission {
  id: string;
  user_id: string;
  tool_name: string;
  is_enabled: boolean;
  requires_confirmation: boolean;
  created_at: string;
}

export interface ModelConfig {
  id: string;
  user_id: string;
  provider: string;
  model_name: string;
  thinking_level: 'LOW' | 'MEDIUM' | 'HIGH';
  system_prompt: string;
  max_tokens: number;
  created_at: string;
}

export interface TableColumnSchema {
  name: string;
  type: string;
  pk?: boolean;
  fk?: string;
}

export interface DatabaseStats {
  [tableName: string]: {
    count: number;
    columns: string[];
    schema?: TableColumnSchema[];
  };
}

export interface DatabaseHealth {
  status: string;
  engine: string;
  vector_extension: string;
  tables_count: number;
  total_records?: number;
  vectors_indexed?: number;
  storage_bytes?: number;
  storage_mode?: string;
  uptime_seconds: number;
  timestamp: string;
}

export interface VectorSearchResult {
  id: string;
  entity_type: 'user_memory' | 'document_chunk';
  title: string;
  content: string;
  score: number;
  dimension: number;
  created_at: string;
}

export interface SearchCitation {
  source:
    | 'Wikipedia'
    | 'Wikidata'
    | 'OpenAlex'
    | 'arXiv'
    | 'Crossref'
    | 'PubMed'
    | 'ClinicalTrials'
    | 'DOAJ'
    | 'World Bank'
    | 'REST Countries'
    | 'Open-Meteo'
    | 'OpenStreetMap'
    | 'Open Library'
    | 'Internet Archive'
    | 'GitHub'
    | 'StackOverflow'
    | 'NPM'
    | 'PyPI'
    | 'NASA'
    | 'Hacker News'
    | 'GBIF'
    | 'CBU.uz FX'
    | 'FX & Finance'
    | 'Dictionary'
    | 'AlQuran Cloud'
    | 'Google Search';
  category?: string;
  title: string;
  snippet: string;
  url: string;
  authorOrJournal?: string;
  publishedDate?: string;
  doi?: string;
  metric?: string;
  score: number;
}

export interface GlobalSearchResult {
  query: string;
  totalFound: number;
  sourcesQueried: string[];
  perSourceCounts?: Record<string, number>;
  durationMs?: number;
  citations: SearchCitation[];
  formattedContext: string;
}

export interface KnowledgeSource {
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
}

export interface SearchHistoryItem {
  id: string;
  user_id: string;
  query: string;
  sources_queried: string[];
  results_count: number;
  created_at: string;
}

export interface AuditLogItem {
  id: string;
  user_id: string;
  action: string;
  resource: string;
  ip_address: string;
  status: 'success' | 'warning' | 'denied';
  timestamp: string;
}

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
