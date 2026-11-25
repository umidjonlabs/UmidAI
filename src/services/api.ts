import {
  Conversation,
  Message,
  Memory,
  Document,
  DocumentChunk,
  AgentTask,
  AgentExecutionLog,
  ToolPermission,
  ModelConfig,
  UserSettings,
  User,
  UserProfile,
  DatabaseStats,
  DatabaseHealth,
  VectorSearchResult,
} from '../types';

const TOKEN_KEY = 'nexora_auth_token';

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY) || '';
export const setAuthToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const removeAuthToken = () => localStorage.removeItem(TOKEN_KEY);

function getHeaders(isJson = true) {
  const headers: Record<string, string> = {};
  if (isJson) headers['Content-Type'] = 'application/json';
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function safeJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: any = null;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText || 'Server error'}`);
    }
    throw new Error('Invalid JSON response from server');
  }
  if (!res.ok) {
    throw new Error(parsed?.error || `Request failed (${res.status})`);
  }
  return parsed as T;
}

export const api = {
  // Auth
  async getMe(): Promise<{ user: User; profile: UserProfile; settings: UserSettings }> {
    const res = await fetch('/api/users/me', { headers: getHeaders() });
    return safeJson(res);
  },

  async login(email: string, password: string) {
    const res = await fetch('/api/users/login', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password }),
    });
    const data = await safeJson<any>(res);
    if (data.token) setAuthToken(data.token);
    return data;
  },

  async register(email: string, username: string, password: string) {
    const res = await fetch('/api/users/register', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, username, password }),
    });
    const data = await safeJson<any>(res);
    if (data.token) setAuthToken(data.token);
    return data;
  },

  // Conversations
  async getConversations(): Promise<Conversation[]> {
    const res = await fetch('/api/conversations', { headers: getHeaders() });
    const data = await safeJson<Conversation[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async createConversation(title?: string, model?: string): Promise<Conversation> {
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ title, model }),
    });
    return safeJson(res);
  },

  async getConversation(id: string): Promise<Conversation & { messages: Message[] }> {
    const res = await fetch(`/api/conversations/${id}`, { headers: getHeaders() });
    return safeJson(res);
  },

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    const res = await fetch(`/api/conversations/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return safeJson(res);
  },

  async forkConversation(id: string, upToMessageId?: string): Promise<Conversation & { messages: Message[] }> {
    const res = await fetch(`/api/conversations/${id}/fork`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ upToMessageId }),
    });
    return safeJson(res);
  },

  async deleteConversation(id: string): Promise<void> {
    const res = await fetch(`/api/conversations/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) await safeJson(res);
  },

  // Messages
  async getMessages(conversationId: string): Promise<Message[]> {
    const res = await fetch(`/api/messages/${conversationId}`, { headers: getHeaders() });
    const data = await safeJson<Message[]>(res);
    return Array.isArray(data) ? data : [];
  },

  // Memories
  async getMemories(): Promise<Memory[]> {
    const res = await fetch('/api/memories', { headers: getHeaders() });
    const data = await safeJson<Memory[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async createMemory(category: string, content: string, importance = 3): Promise<Memory> {
    const res = await fetch('/api/memories', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ category, content, importance }),
    });
    return safeJson(res);
  },

  async updateMemory(id: string, updates: Partial<Memory>): Promise<Memory> {
    const res = await fetch(`/api/memories/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return safeJson(res);
  },

  async deleteMemory(id: string): Promise<void> {
    const res = await fetch(`/api/memories/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) await safeJson(res);
  },

  async searchMemories(query: string): Promise<Memory[]> {
    const res = await fetch('/api/memories/search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query }),
    });
    const data = await safeJson<Memory[]>(res);
    return Array.isArray(data) ? data : [];
  },

  // Documents & RAG
  async getDocuments(): Promise<Document[]> {
    const res = await fetch('/api/documents', { headers: getHeaders() });
    const data = await safeJson<Document[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async uploadDocument(title: string, content: string, meta_data?: any): Promise<Document> {
    const res = await fetch('/api/documents/upload', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ title, content, meta_data }),
    });
    return safeJson(res);
  },

  async deleteDocument(id: string): Promise<void> {
    const res = await fetch(`/api/documents/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) await safeJson(res);
  },

  async searchDocumentChunks(query: string): Promise<DocumentChunk[]> {
    const res = await fetch('/api/documents/rag-search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query }),
    });
    const data = await safeJson<DocumentChunk[]>(res);
    return Array.isArray(data) ? data : [];
  },

  // Autonomous Agent
  async getTasks(): Promise<AgentTask[]> {
    const res = await fetch('/api/agent/tasks', { headers: getHeaders() });
    const data = await safeJson<AgentTask[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getTask(id: string): Promise<{ task: AgentTask; logs: AgentExecutionLog[] }> {
    const res = await fetch(`/api/agent/tasks/${id}`, { headers: getHeaders() });
    return safeJson(res);
  },

  async createAndRunTask(goal: string, agentId = 'research'): Promise<{ task: AgentTask; logs: AgentExecutionLog[] }> {
    const res = await fetch('/api/agent/create-and-run', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ goal, agentId }),
    });
    return safeJson(res);
  },

  // Coding Sandbox
  async runCode(language: string, code: string): Promise<any> {
    const res = await fetch('/api/code/run', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ language, code }),
    });
    return safeJson(res);
  },

  async auditCode(language: string, code: string): Promise<any> {
    const res = await fetch('/api/code/audit', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ language, code }),
    });
    return safeJson(res);
  },

  // Database
  async getDatabaseHealth(): Promise<DatabaseHealth> {
    const res = await fetch('/api/health/database', { headers: getHeaders() });
    return safeJson(res);
  },

  async getDatabaseTables(): Promise<DatabaseStats> {
    const res = await fetch('/api/database/tables', { headers: getHeaders() });
    return safeJson(res);
  },

  async runDatabaseQuery(query: string): Promise<any> {
    const res = await fetch('/api/database/query', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query }),
    });
    return safeJson(res);
  },

  async searchDatabaseVectors(
    query: string,
    topK = 8
  ): Promise<{ results: VectorSearchResult[]; durationMs: number }> {
    const res = await fetch('/api/database/vector-search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query, topK }),
    });
    return safeJson(res);
  },

  async exportDatabaseBackup(): Promise<any> {
    const res = await fetch('/api/database/export', { headers: getHeaders() });
    return safeJson(res);
  },

  // Settings & Config
  async getSettings(): Promise<UserSettings> {
    const res = await fetch('/api/settings', { headers: getHeaders() });
    return safeJson(res);
  },

  async updateSettings(updates: Partial<UserSettings>): Promise<UserSettings> {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return safeJson(res);
  },

  async getModelConfig(): Promise<ModelConfig> {
    const res = await fetch('/api/models/config', { headers: getHeaders() });
    return safeJson(res);
  },

  async updateModelConfig(updates: Partial<ModelConfig>): Promise<ModelConfig> {
    const res = await fetch('/api/models/config', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return safeJson(res);
  },

  async getUsageStats(): Promise<any[]> {
    const res = await fetch('/api/stats/usage', { headers: getHeaders() });
    const data = await safeJson<any[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getToolPermissions(): Promise<ToolPermission[]> {
    const res = await fetch('/api/tools/permissions', { headers: getHeaders() });
    const data = await safeJson<ToolPermission[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async updateToolPermission(id: string, is_enabled: boolean, requires_confirmation: boolean): Promise<ToolPermission> {
    const res = await fetch(`/api/tools/permissions/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ is_enabled, requires_confirmation }),
    });
    return safeJson(res);
  },

  // Global Internet & Academic Search
  async searchGlobalKnowledge(query: string, lang?: string, sources?: string[]): Promise<any> {
    const res = await fetch('/api/knowledge/search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query, lang, sources }),
    });
    return safeJson(res);
  },

  async getKnowledgeSources(): Promise<any[]> {
    const res = await fetch('/api/knowledge/sources', { headers: getHeaders() });
    const data = await safeJson<any[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getSearchHistory(): Promise<any[]> {
    const res = await fetch('/api/knowledge/history', { headers: getHeaders() });
    const data = await safeJson<any[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getAgents(): Promise<any[]> {
    const res = await fetch('/api/agents', { headers: getHeaders() });
    const data = await safeJson<any[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async getAuditLogs(): Promise<any[]> {
    const res = await fetch('/api/audit/logs', { headers: getHeaders() });
    const data = await safeJson<any[]>(res);
    return Array.isArray(data) ? data : [];
  },

  async editMessage(id: string, content: string): Promise<any> {
    const res = await fetch(`/api/messages/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ content }),
    });
    return safeJson(res);
  },

  async deleteMessage(id: string): Promise<void> {
    const res = await fetch(`/api/messages/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) await safeJson(res);
  },

  async refineCanvas(code: string, language: string, instruction: string): Promise<{ updatedCode: string; error?: string }> {
    const res = await fetch('/api/canvas/refine', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ code, language, instruction }),
    });
    return safeJson(res);
  },
};
