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

export const api = {
  // Auth
  async getMe(): Promise<{ user: User; profile: UserProfile; settings: UserSettings }> {
    const res = await fetch('/api/users/me', { headers: getHeaders() });
    return res.json();
  },

  async login(email: string, password: string) {
    const res = await fetch('/api/users/login', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.token) setAuthToken(data.token);
    return data;
  },

  async register(email: string, username: string, password: string) {
    const res = await fetch('/api/users/register', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email, username, password }),
    });
    const data = await res.json();
    if (data.token) setAuthToken(data.token);
    return data;
  },

  // Conversations
  async getConversations(): Promise<Conversation[]> {
    const res = await fetch('/api/conversations', { headers: getHeaders() });
    return res.json();
  },

  async createConversation(title?: string, model?: string): Promise<Conversation> {
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ title, model }),
    });
    return res.json();
  },

  async getConversation(id: string): Promise<Conversation & { messages: Message[] }> {
    const res = await fetch(`/api/conversations/${id}`, { headers: getHeaders() });
    return res.json();
  },

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    const res = await fetch(`/api/conversations/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async forkConversation(id: string, upToMessageId?: string): Promise<Conversation & { messages: Message[] }> {
    const res = await fetch(`/api/conversations/${id}/fork`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ upToMessageId }),
    });
    return res.json();
  },

  async deleteConversation(id: string): Promise<void> {
    await fetch(`/api/conversations/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
  },

  // Messages
  async getMessages(conversationId: string): Promise<Message[]> {
    const res = await fetch(`/api/messages/${conversationId}`, { headers: getHeaders() });
    return res.json();
  },

  // Memories
  async getMemories(): Promise<Memory[]> {
    const res = await fetch('/api/memories', { headers: getHeaders() });
    return res.json();
  },

  async createMemory(category: string, content: string, importance = 3): Promise<Memory> {
    const res = await fetch('/api/memories', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ category, content, importance }),
    });
    return res.json();
  },

  async updateMemory(id: string, updates: Partial<Memory>): Promise<Memory> {
    const res = await fetch(`/api/memories/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async deleteMemory(id: string): Promise<void> {
    await fetch(`/api/memories/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
  },

  async searchMemories(query: string): Promise<Memory[]> {
    const res = await fetch('/api/memories/search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query }),
    });
    return res.json();
  },

  // Documents & RAG
  async getDocuments(): Promise<Document[]> {
    const res = await fetch('/api/documents', { headers: getHeaders() });
    return res.json();
  },

  async uploadDocument(title: string, content: string, meta_data?: any): Promise<Document> {
    const res = await fetch('/api/documents/upload', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ title, content, meta_data }),
    });
    return res.json();
  },

  async deleteDocument(id: string): Promise<void> {
    await fetch(`/api/documents/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
  },

  async searchDocumentChunks(query: string): Promise<DocumentChunk[]> {
    const res = await fetch('/api/documents/rag-search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query }),
    });
    return res.json();
  },

  // Autonomous Agent
  async getTasks(): Promise<AgentTask[]> {
    const res = await fetch('/api/agent/tasks', { headers: getHeaders() });
    return res.json();
  },

  async getTask(id: string): Promise<{ task: AgentTask; logs: AgentExecutionLog[] }> {
    const res = await fetch(`/api/agent/tasks/${id}`, { headers: getHeaders() });
    return res.json();
  },

  async createAndRunTask(goal: string, agentId = 'research'): Promise<{ task: AgentTask; logs: AgentExecutionLog[] }> {
    const res = await fetch('/api/agent/create-and-run', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ goal, agentId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Agent execution failed');
    return data;
  },

  // Coding Sandbox
  async runCode(language: string, code: string): Promise<any> {
    const res = await fetch('/api/code/run', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ language, code }),
    });
    return res.json();
  },

  async auditCode(language: string, code: string): Promise<any> {
    const res = await fetch('/api/code/audit', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ language, code }),
    });
    return res.json();
  },

  // Database
  async getDatabaseHealth(): Promise<any> {
    const res = await fetch('/api/health/database', { headers: getHeaders() });
    return res.json();
  },

  async getDatabaseTables(): Promise<DatabaseStats> {
    const res = await fetch('/api/database/tables', { headers: getHeaders() });
    return res.json();
  },

  async runDatabaseQuery(query: string): Promise<any> {
    const res = await fetch('/api/database/query', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query }),
    });
    return res.json();
  },

  // Settings & Config
  async getSettings(): Promise<UserSettings> {
    const res = await fetch('/api/settings', { headers: getHeaders() });
    return res.json();
  },

  async updateSettings(updates: Partial<UserSettings>): Promise<UserSettings> {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async getModelConfig(): Promise<ModelConfig> {
    const res = await fetch('/api/models/config', { headers: getHeaders() });
    return res.json();
  },

  async updateModelConfig(updates: Partial<ModelConfig>): Promise<ModelConfig> {
    const res = await fetch('/api/models/config', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    return res.json();
  },

  async getUsageStats(): Promise<any[]> {
    const res = await fetch('/api/stats/usage', { headers: getHeaders() });
    return res.json();
  },

  async getToolPermissions(): Promise<ToolPermission[]> {
    const res = await fetch('/api/tools/permissions', { headers: getHeaders() });
    return res.json();
  },

  async updateToolPermission(id: string, is_enabled: boolean, requires_confirmation: boolean): Promise<ToolPermission> {
    const res = await fetch(`/api/tools/permissions/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ is_enabled, requires_confirmation }),
    });
    return res.json();
  },

  // Global Internet & Academic Search
  async searchGlobalKnowledge(query: string, lang?: string, sources?: string[]): Promise<any> {
    const res = await fetch('/api/knowledge/search', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ query, lang, sources }),
    });
    return res.json();
  },

  async getKnowledgeSources(): Promise<any[]> {
    const res = await fetch('/api/knowledge/sources', { headers: getHeaders() });
    return res.json();
  },

  async getSearchHistory(): Promise<any[]> {
    const res = await fetch('/api/knowledge/history', { headers: getHeaders() });
    return res.json();
  },

  async getAgents(): Promise<any[]> {
    const res = await fetch('/api/agents', { headers: getHeaders() });
    return res.json();
  },

  async getAuditLogs(): Promise<any[]> {
    const res = await fetch('/api/audit/logs', { headers: getHeaders() });
    return res.json();
  },

  async editMessage(id: string, content: string): Promise<any> {
    const res = await fetch(`/api/messages/${id}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ content }),
    });
    return res.json();
  },

  async deleteMessage(id: string): Promise<void> {
    await fetch(`/api/messages/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
  },

  async refineCanvas(code: string, language: string, instruction: string): Promise<{ updatedCode: string; error?: string }> {
    const res = await fetch('/api/canvas/refine', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ code, language, instruction }),
    });
    return res.json();
  },
};
