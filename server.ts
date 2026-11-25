import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ThinkingLevel } from '@google/genai';
import { db } from './server/db.ts';
import {
  ai,
  buildSystemPrompt,
  DEFAULT_MODEL,
  FAST_MODEL,
  RESILIENT_FALLBACK_MODELS,
  formatAIError,
  resolveModelAndThinking,
  generateConversationTitle,
  extractAndSaveMemories,
  expandQueryForWorldDatabases,
  generateContentWithRetry,
  generateImageArtwork,
  isImageGenerationIntent,
  isRateLimitOrTransient,
  markModelTransientFailure,
  clearModelCooldown,
  orderAttemptsByHealth,
  sleep,
  tryEvaluateDeterministicMath,
  Tools,
} from './server/ai.ts';
import { executeGlobalSearch, needsLiveWorldSearch, shouldSkipWorldSearchForDirectPrompt } from './server/global_search.ts';
import { SPECIALIZED_AGENTS } from './server/agents.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'on');
  next();
});

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

function resolvePublicBaseUrl(req: express.Request): string {
  const fwdHost = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim();
  const reqHost = fwdHost || req.get('host');
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  if (reqHost && !reqHost.startsWith('127.0.0.1') && !reqHost.startsWith('localhost')) {
    return `${proto}://${reqHost}`.replace(/\/+$/, '');
  }
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured) && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/+$/, '');
  }
  return `${proto}://${reqHost || `localhost:${PORT}`}`.replace(/\/+$/, '');
}

app.get(['/health', '/api/health'], (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'UmidjonAi',
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/robots.txt', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  res.type('text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  const lastmod = new Date().toISOString().split('T')[0];
  res.type('application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`);
});

// Helper to get active user ID (defaults to root admin session)
function getUserId(req: express.Request): string {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const session = db.getRawData().authentication_sessions.find((s) => s.session_token === token);
    if (session) return session.user_id;
  }
  return 'usr_nexora_admin';
}

// ----------------------------------------------------
// 1. AUTHENTICATION API
// ----------------------------------------------------
app.post('/api/users/register', (req, res) => {
  const { email, username, password } = req.body;
  if (!email || !username) {
    return res.status(400).json({ error: 'Email and username are required' });
  }

  const existing = db.getRawData().users.find((u) => u.email === email || u.username === username);
  if (existing) {
    return res.status(400).json({ error: 'User with this email or username already exists' });
  }

  const id = `usr_${Date.now()}`;
  const now = new Date().toISOString();
  const newUser = {
    id,
    email,
    username,
    password_hash: `hash_${password}`,
    role: 'user',
    created_at: now,
    updated_at: now,
  };
  db.getRawData().users.push(newUser);

  db.getRawData().user_profiles.push({
    id: `prof_${id}`,
    user_id: id,
    display_name: username,
    bio: 'UmidjonAi Member',
    avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`,
    preferences: {},
    created_at: now,
  });

  const sessionToken = `nexora_token_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  db.getRawData().authentication_sessions.push({
    id: `sess_${Date.now()}`,
    user_id: id,
    session_token: sessionToken,
    ip_address: req.ip || '127.0.0.1',
    expires_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    created_at: now,
  });

  db.save();
  res.json({ success: true, token: sessionToken, user: newUser });
});

app.post('/api/users/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.getRawData().users.find((u) => u.email === email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const sessionToken = `nexora_token_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  db.getRawData().authentication_sessions.push({
    id: `sess_${Date.now()}`,
    user_id: user.id,
    session_token: sessionToken,
    ip_address: req.ip || '127.0.0.1',
    expires_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    created_at: new Date().toISOString(),
  });
  db.save();

  const profile = db.getRawData().user_profiles.find((p) => p.user_id === user.id);
  res.json({
    success: true,
    token: sessionToken,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      profile,
    },
  });
});

app.get('/api/users/me', (req, res) => {
  const userId = getUserId(req);
  const user = db.getRawData().users.find((u) => u.id === userId) || db.getRawData().users[0];
  const profile = db.getRawData().user_profiles.find((p) => p.user_id === user.id);
  const settings = db.getUserSettings(user.id);
  res.json({ user, profile, settings });
});

app.post('/api/users/logout', (req, res) => {
  res.json({ success: true });
});

// ----------------------------------------------------
// 2. CONVERSATION API
// ----------------------------------------------------
app.get('/api/conversations', (req, res) => {
  const userId = getUserId(req);
  const convs = db.getConversations(userId);
  res.json(convs);
});

app.post('/api/conversations', (req, res) => {
  const userId = getUserId(req);
  const { title, model } = req.body;
  const conv = db.createConversation(userId, title || 'New Conversation', model || DEFAULT_MODEL);
  res.json(conv);
});

app.get('/api/conversations/:id', (req, res) => {
  const conv = db.getConversation(req.params.id);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });
  const messages = db.getMessages(conv.id);
  res.json({ ...conv, messages });
});

app.patch('/api/conversations/:id', (req, res) => {
  const updated = db.updateConversation(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Conversation not found' });
  res.json(updated);
});

app.post('/api/conversations/:id/fork', (req, res) => {
  const userId = getUserId(req);
  const { upToMessageId } = req.body || {};
  const forked = db.forkConversation(userId, req.params.id, upToMessageId);
  if (!forked) return res.status(404).json({ error: 'Conversation not found' });
  res.json(forked);
});

app.delete('/api/conversations/:id', (req, res) => {
  db.deleteConversation(req.params.id);
  res.json({ success: true });
});

// ----------------------------------------------------
// 3. MESSAGES API
// ----------------------------------------------------
app.get('/api/messages/:conversation_id', (req, res) => {
  const messages = db.getMessages(req.params.conversation_id);
  res.json(messages);
});

app.post('/api/messages', (req, res) => {
  const { conversation_id, role, content, reasoning, tool_calls, tokens } = req.body;
  if (!conversation_id || !content) {
    return res.status(400).json({ error: 'conversation_id and content are required' });
  }
  const msg = db.addMessage({ conversation_id, role, content, reasoning, tool_calls, tokens });
  res.json(msg);
});

// ----------------------------------------------------
// 4. REAL-TIME AI CHAT STREAMING (SSE)
// ----------------------------------------------------
app.post('/api/chat/stream', async (req, res) => {
  const userId = getUserId(req);
  const {
    conversation_id,
    message,
    model: requestedModel,
    reasoningMode = 'fast',
    useRAG = true,
    useWebSearch = false,
    canvasMode = false,
    imageMode = false,
    aspectRatio = '1:1',
    agentId = 'research',
    fileAttachment,
    imageAttachments,
    customInstructions,
    ephemeral = false,
    ephemeralHistory = [],
  } = req.body;

  if ((!ephemeral && !conversation_id) || (!message && (!imageAttachments || imageAttachments.length === 0) && !fileAttachment)) {
    return res.status(400).json({ error: 'conversation_id and message are required' });
  }

  const hasPdfAttachment = Array.isArray(imageAttachments) && imageAttachments.some((att: any) => att?.mimeType === 'application/pdf');
  const defaultAttachmentPrompt = hasPdfAttachment
    ? 'Analyze and summarize the attached document(s) in detail.'
    : 'Analyze the attached image(s) in detail.';
  const normalizedMessage = (message || '').trim() || defaultAttachmentPrompt;
  const storedAttachments = Array.isArray(imageAttachments)
    ? imageAttachments.map((img: any) => {
        const mime = img.mimeType || 'image/png';
        const isImage = mime.startsWith('image/');
        return {
          name: img.name || (isImage ? 'image' : 'document.pdf'),
          mimeType: mime,
          size: img.size,
          previewUrl: isImage ? img.previewUrl || (img.data ? `data:${mime};base64,${img.data}` : undefined) : undefined,
        };
      })
    : undefined;

  const userDisplayContent = fileAttachment
    ? `${normalizedMessage}\n\n📎 *Attached file:* \`${fileAttachment.name}\``
    : normalizedMessage;

  // Persist User Message unless Temporary / Ephemeral Chat
  const userMsg = ephemeral
    ? {
        id: `msg_tmp_u_${Date.now()}`,
        conversation_id: conversation_id || 'temp',
        role: 'user' as const,
        content: userDisplayContent,
        attachments: storedAttachments,
        created_at: new Date().toISOString(),
      }
    : db.addMessage({
        conversation_id,
        role: 'user',
        content: userDisplayContent,
        attachments: storedAttachments,
      });

  // Set SSE Headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (event: string, data: any) => {
    if (res.writableEnded || res.destroyed) return;
    try {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch {
      // ignore write on closed stream
    }
  };

  try {
    if (!process.env.GEMINI_API_KEY) {
      sendEvent('error', {
        message: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      res.end();
      return;
    }

    const { model: activeModel, thinkingLevel } = resolveModelAndThinking(reasoningMode, requestedModel);
    const requestStart = Date.now();
    let firstAnswerTokenAt: number | null = null;

    // 0. Image Generation Mode (explicit toggle, /image command, or automatic visual creation prompt)
    const shouldGenerateImage =
      Boolean(imageMode) ||
      /^\/image\b/i.test(normalizedMessage) ||
      (!fileAttachment && isImageGenerationIntent(normalizedMessage));

    if (shouldGenerateImage) {
      sendEvent('status', { message: 'Creating image...' });
      const validRatio = ['1:1', '16:9', '4:3', '9:16'].includes(aspectRatio)
        ? (aspectRatio as '1:1' | '16:9' | '4:3' | '9:16')
        : '1:1';
      const artwork = await generateImageArtwork(
        normalizedMessage,
        validRatio,
        Array.isArray(imageAttachments) ? imageAttachments : undefined
      );
      const replyContent = `\`\`\`generated-image\n${JSON.stringify(artwork)}\n\`\`\``;
      sendEvent('token', { token: replyContent });

      const tokensEst = Math.ceil(replyContent.length / 4);
      if (!ephemeral) {
        db.recordUsage(userId, Math.ceil(normalizedMessage.length / 4), tokensEst);
      }

      const assistantMsg = ephemeral
        ? {
            id: `msg_tmp_a_${Date.now()}`,
            conversation_id: conversation_id || 'temp',
            role: 'assistant' as const,
            content: replyContent,
            model: activeModel,
            tokens: tokensEst,
            created_at: new Date().toISOString(),
          }
        : db.addMessage({
            conversation_id,
            role: 'assistant',
            content: replyContent,
            model: activeModel,
            tokens: tokensEst,
          });

      if (!ephemeral) {
        const historyNow = db.getMessages(conversation_id);
        const conv = db.getConversation(conversation_id);
        if (conv && historyNow.length <= 2) {
          const generatedTitle = await generateConversationTitle(normalizedMessage);
          if (generatedTitle) {
            db.updateConversation(conversation_id, { title: generatedTitle });
            sendEvent('title', { conversation_id, title: generatedTitle });
          }
        }
      }

      sendEvent('done', {
        userMessageId: userMsg.id,
        assistantMessage: assistantMsg,
        tokens: tokensEst,
        model: activeModel,
      });
      res.end();
      return;
    }

    let retrievedContext = '';
    const toolsUsed: any[] = [];
    const activeCitations: any[] = [];
    const seenUrls = new Set<string>();

    const pushCitation = (cit: any) => {
      if (!cit?.url || seenUrls.has(cit.url)) return;
      seenUrls.add(cit.url);
      activeCitations.push(cit);
    };

    // 1. Ingest In-Chat Text File Attachment if provided
    if (fileAttachment && fileAttachment.content) {
      sendEvent('status', { message: `Reading ${fileAttachment.name}...` });
      try {
        if (!ephemeral) {
          db.addDocument(
            userId,
            fileAttachment.name || 'User Attachment',
            fileAttachment.content,
            {
              type: fileAttachment.name?.endsWith('.csv')
                ? 'csv'
                : fileAttachment.name?.endsWith('.json')
                ? 'json'
                : 'text',
            }
          );
        }
        retrievedContext += `\n### USER ATTACHED FILE (${fileAttachment.name}):\n\`\`\`\n${fileAttachment.content.slice(0, 12000)}\n\`\`\`\n`;
        toolsUsed.push({
          tool: 'file_attachment_ingest',
          detail: `Parsed ${fileAttachment.name} (${fileAttachment.content.length} chars)`,
        });
        sendEvent('tool_call', { tool: `File: ${fileAttachment.name}`, count: 1 });
      } catch (attachErr) {
        console.error('Failed to index attached file', attachErr);
      }
    }

    // 2. Database & RAG Context Retrieval if enabled (skip on pure math / greetings)
    const isDirectNonSearchPrompt = shouldSkipWorldSearchForDirectPrompt(normalizedMessage);
    const liveSearchNeeded = needsLiveWorldSearch(normalizedMessage);
    if ((useRAG || agentId === 'studio') && !isDirectNonSearchPrompt) {
      const chunks = db.searchDocumentChunks(normalizedMessage, 4);
      const relevantMemories = db.searchMemories(userId, normalizedMessage, 4);
      if (chunks.length > 0) {
        retrievedContext +=
          `\n### RETRIEVED KNOWLEDGE BASE CONTEXT:\n` +
          chunks.map((c) => `[Doc: ${c.doc_title}] ${c.content}`).join('\n');
        toolsUsed.push({
          tool: 'knowledge_retriever',
          detail: `Retrieved ${chunks.length} chunks from Knowledge Base`,
        });
        sendEvent('tool_call', { tool: 'Knowledge Base', count: chunks.length });
      }
      if (relevantMemories.length > 0) {
        retrievedContext +=
          `\n### VERIFIED DATABASE MEMORY RECORDS:\n` +
          relevantMemories.map((m) => `[${m.category}] ${m.content}`).join('\n');
        toolsUsed.push({
          tool: 'memory_search',
          detail: `Matched ${relevantMemories.length} database memory entries`,
        });
        sendEvent('tool_call', { tool: 'Database Memory', count: relevantMemories.length });
      }
      if (agentId === 'studio') {
        const studioDocs = db.getDocuments(userId);
        if (chunks.length === 0 && studioDocs.length > 0) {
          const studioExcerpt = studioDocs
            .slice(0, 3)
            .map((d) => `[Studio KB: ${d.title}]\n${d.content.slice(0, 1800)}`)
            .join('\n\n');
          retrievedContext += `\n### STUDIO KNOWLEDGE BASE DOCUMENTS:\n${studioExcerpt}\n`;
          toolsUsed.push({
            tool: 'studio_kb_lookup',
            detail: `Loaded ${Math.min(3, studioDocs.length)} Studio Knowledge Base documents`,
          });
          sendEvent('tool_call', { tool: 'Studio KB', count: Math.min(3, studioDocs.length) });
        } else if (chunks.length === 0 && relevantMemories.length === 0) {
          retrievedContext += `\n### DATABASE CHECK RESULT:\nNo matching records found in the internal Knowledge Base or user_memories table for this question.\n`;
        }
      }
    }

    // 2b. Exact deterministic math verification if user asks an arithmetic expression
    const exactMath = tryEvaluateDeterministicMath(normalizedMessage);
    if (exactMath) {
      retrievedContext += `\n### VERIFIED EXACT COMPUTATION:\n${exactMath}\n`;
    }

    // 3. Global Academic, Economic, Medical & Worldwide Databases Search (live queries only + responsive budget)
    let fallbackSearchRecords: Array<{ title: string; snippet: string; url: string; source?: string }> = [];
    if (useWebSearch && !isDirectNonSearchPrompt && liveSearchNeeded) {
      sendEvent('status', { message: 'Searching...' });
      const userLang = db.getUserSettings(userId).language;
      const searchBudgetMs = reasoningMode === 'fast' || reasoningMode === 'lite' ? 1500 : 2250;
      const searchRes = await executeGlobalSearch(normalizedMessage, userLang, undefined, undefined, searchBudgetMs);
      if (searchRes && searchRes.citations.length > 0) {
        fallbackSearchRecords = searchRes.citations.slice(0, 4).map((c) => ({
          title: c.title,
          snippet: c.snippet,
          url: c.url,
          source: c.source,
        }));
        searchRes.citations.slice(0, 4).forEach(pushCitation);
        retrievedContext += searchRes.formattedContext;
        toolsUsed.push({
          tool: 'global_web_search',
          detail: `Retrieved ${searchRes.totalFound} verified records (${searchRes.sourcesQueried.join(', ')})`,
        });
        if (!ephemeral) {
          db.recordSearchHistory(userId, normalizedMessage, searchRes.sourcesQueried, searchRes.totalFound);
        }
        sendEvent('citations', { citations: activeCitations });
      }
    }

    if (retrievedContext.length > 16000) {
      retrievedContext = retrievedContext.slice(0, 16000);
    }

    // 4. System Instruction with Dynamic Database Slot, Agent Persona, Canvas Mode & Custom Directives
    let systemInstruction = buildSystemPrompt(userId, activeModel, agentId, canvasMode, retrievedContext);
    if (customInstructions?.trim()) {
      systemInstruction = `### USER SESSION DIRECTIVES:\n${customInstructions.trim()}\n\n` + systemInstruction;
    }

    // 5. Build Multi-Turn Contents + Multimodal Vision/PDF Parts on Latest User Turn
    const history = ephemeral
      ? [
          ...(Array.isArray(ephemeralHistory) ? ephemeralHistory : [])
            .filter((m: any) => m && typeof m.content === 'string')
            .slice(-11)
            .map((m: any) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })),
          { role: 'user', content: userDisplayContent },
        ]
      : db.getMessages(conversation_id).slice(-12);
    const contents = history.map((m, idx) => {
      const isLatestUser = idx === history.length - 1 && m.role === 'user';
      const parts: any[] = [{ text: m.content }];

      if (isLatestUser && Array.isArray(imageAttachments) && imageAttachments.length > 0) {
        for (const img of imageAttachments) {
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

      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

    sendEvent('status', {
      message:
        thinkingLevel === ThinkingLevel.HIGH
          ? 'Thinking deeply...'
          : useWebSearch
          ? 'Synthesizing live web & knowledge...'
          : 'Generating response...',
    });

    // 6. Stream from Gemini 4 with ThinkingConfig, Google Search Grounding & automatic transient fallback
    let modelUsed = activeModel;
    let clientClosed = false;
    let activeAbortController: AbortController | null = null;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
        activeAbortController?.abort();
      }
    });

    const hasUrlsInMessage = /https?:\/\/[^\s]+/i.test(normalizedMessage);
    const shouldUseGoogleGrounding =
      (hasUrlsInMessage || (Boolean(useWebSearch) && liveSearchNeeded && reasoningMode !== 'fast' && reasoningMode !== 'lite')) &&
      !isDirectNonSearchPrompt &&
      (!imageAttachments || imageAttachments.length === 0);

    const makeStreamConfig = (
      level: ThinkingLevel | undefined,
      abortSignal: AbortSignal,
      enableGoogleGrounding: boolean
    ) => {
      const enabledTools: any[] = [];
      if (enableGoogleGrounding) {
        enabledTools.push({ googleSearch: {} });
        if (hasUrlsInMessage) {
          enabledTools.push({ urlContext: {} });
        }
      }
      return {
        systemInstruction,
        abortSignal,
        ...(level
          ? {
              thinkingConfig: {
                thinkingLevel: level,
                ...(level === ThinkingLevel.HIGH ? { includeThoughts: true } : {}),
              },
            }
          : {}),
        ...(enabledTools.length > 0 ? { tools: enabledTools } : {}),
      };
    };

    let fullAssistantReply = '';
    let fullReasoning = '';

    const keepaliveTimer = setInterval(() => {
      if (!clientClosed && !res.writableEnded) {
        try {
          res.write(': keepalive\n\n');
        } catch {
          // ignore write after close
        }
      }
    }, 4000);

    const consumeStream = async (
      targetModel: string,
      targetLevel: ThinkingLevel | undefined,
      enableGoogleGrounding: boolean,
      timeoutMs = 15000
    ) => {
      const controller = new AbortController();
      activeAbortController = controller;
      let gotAnyChunk = false;
      let timedOut = false;
      let pendingTokenBuffer = '';
      let flushedInitialTokens = false;
      const timeoutHandle = setTimeout(() => {
        if (!gotAnyChunk) {
          timedOut = true;
          controller.abort(new Error('Upstream AI request timed out (503)'));
        }
      }, timeoutMs);

      const emitAnswerChunk = (text: string) => {
        if (!text) return;
        if (!flushedInitialTokens) {
          pendingTokenBuffer += text;
          if (pendingTokenBuffer.length >= 6) {
            flushedInitialTokens = true;
            if (firstAnswerTokenAt === null) {
              firstAnswerTokenAt = Date.now();
            }
            fullAssistantReply += pendingTokenBuffer;
            sendEvent('token', { token: pendingTokenBuffer });
            pendingTokenBuffer = '';
          }
          return;
        }
        if (firstAnswerTokenAt === null) {
          firstAnswerTokenAt = Date.now();
        }
        fullAssistantReply += text;
        sendEvent('token', { token: text });
      };

      try {
        const stream = await ai.models.generateContentStream({
          model: targetModel,
          contents,
          config: makeStreamConfig(targetLevel, controller.signal, enableGoogleGrounding),
        });

        for await (const chunk of stream) {
          if (!gotAnyChunk) {
            gotAnyChunk = true;
            clearTimeout(timeoutHandle);
          }
          if (clientClosed) break;

          const candidates = (chunk as any).candidates;
          const parts = candidates?.[0]?.content?.parts;

          if (Array.isArray(parts) && parts.length > 0) {
            for (const part of parts) {
              if (part.thought && part.text) {
                fullReasoning += part.text;
                sendEvent('reasoning_delta', { delta: part.text });
              } else if (part.text) {
                emitAnswerChunk(part.text);
              }
            }
          } else if (chunk.text) {
            emitAnswerChunk(chunk.text);
          }

          // Capture native Google Search grounding chunks if present (cap total citations cleanly)
          const groundingChunks = candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(groundingChunks) && groundingChunks.length > 0 && activeCitations.length < 5) {
            let addedGoogle = false;
            for (const gc of groundingChunks) {
              if (activeCitations.length >= 5) break;
              if (gc?.web?.uri) {
                const before = activeCitations.length;
                pushCitation({
                  source: 'Google Search',
                  title: gc.web.title || gc.web.uri,
                  snippet: 'Verified web source',
                  url: gc.web.uri,
                });
                if (activeCitations.length > before) addedGoogle = true;
              }
            }
            if (addedGoogle) {
              sendEvent('citations', { citations: activeCitations });
            }
          }
        }

        // Flush short genuine replies (e.g. "360", "Ha", "OK") only when stream completed normally
        if (!clientClosed && pendingTokenBuffer) {
          if (firstAnswerTokenAt === null) {
            firstAnswerTokenAt = Date.now();
          }
          fullAssistantReply += pendingTokenBuffer;
          sendEvent('token', { token: pendingTokenBuffer });
          pendingTokenBuffer = '';
        }
      } catch (err: any) {
        if (timedOut) {
          throw new Error('Upstream AI request timed out (503)');
        }
        throw err;
      } finally {
        clearTimeout(timeoutHandle);
      }
    };

    const pairedModel = activeModel === FAST_MODEL ? DEFAULT_MODEL : FAST_MODEL;
    const pairedLevel = pairedModel === FAST_MODEL ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;
    const rawAttempts: Array<{
      model: string;
      level?: ThinkingLevel;
      grounding: boolean;
      timeoutMs: number;
    }> = [
      {
        model: activeModel,
        level: thinkingLevel,
        grounding: shouldUseGoogleGrounding,
        timeoutMs: thinkingLevel === ThinkingLevel.HIGH || shouldUseGoogleGrounding ? 6500 : 3500,
      },
      {
        model: pairedModel,
        level: pairedLevel,
        grounding: false,
        timeoutMs: 3200,
      },
      {
        model: RESILIENT_FALLBACK_MODELS[0],
        grounding: false,
        timeoutMs: 12000,
      },
      {
        model: RESILIENT_FALLBACK_MODELS[1],
        grounding: false,
        timeoutMs: 12000,
      },
    ];
    const seenAttemptKeys = new Set<string>();
    const streamAttempts = orderAttemptsByHealth(
      rawAttempts.filter((a) => {
        const key = `${a.model}:${a.grounding}`;
        if (seenAttemptKeys.has(key)) return false;
        seenAttemptKeys.add(key);
        return true;
      })
    );

    try {
      let lastStreamErr: any = null;
      for (let i = 0; i < streamAttempts.length; i++) {
        if (clientClosed) break;
        const attempt = streamAttempts[i];
        modelUsed = attempt.model;
        if (i > 0) {
          sendEvent('status', { message: `Switching to responsive node (${attempt.model})...` });
        }
        try {
          await consumeStream(attempt.model, attempt.level, attempt.grounding, attempt.timeoutMs);
          clearModelCooldown(attempt.model);
          lastStreamErr = null;
          break;
        } catch (attemptErr: any) {
          lastStreamErr = attemptErr;
          if (isRateLimitOrTransient(attemptErr)) {
            markModelTransientFailure(attempt.model);
          }
          if (clientClosed) break;
          const canRetry =
            (isRateLimitOrTransient(attemptErr) || attempt.grounding) &&
            fullAssistantReply.length === 0 &&
            i < streamAttempts.length - 1;
          if (!canRetry) {
            break;
          }
          await sleep(100);
        }
      }

      // Final non-streaming rescue if streaming failed transiently with zero output
      if (!clientClosed && fullAssistantReply.length === 0 && (!lastStreamErr || isRateLimitOrTransient(lastStreamErr))) {
        try {
          sendEvent('status', { message: 'Retrying with resilient fallback...' });
          const rescueResponse = await generateContentWithRetry({
            model: activeModel,
            contents,
            config: {
              systemInstruction,
            },
          });
          const rescueText = (rescueResponse?.text || '').trim();
          if (rescueText) {
            if (firstAnswerTokenAt === null) {
              firstAnswerTokenAt = Date.now();
            }
            fullAssistantReply = rescueText;
            modelUsed = RESILIENT_FALLBACK_MODELS[0];
            sendEvent('token', { token: rescueText });
            lastStreamErr = null;
          }
        } catch (rescueErr: any) {
          lastStreamErr = rescueErr;
        }
      }

      // Deterministic factual/math rescue if AI nodes hit transient capacity limits
      if (!clientClosed && fullAssistantReply.length === 0) {
        if (exactMath) {
          const mathAnswer = `**${exactMath}**`;
          fullAssistantReply = mathAnswer;
          modelUsed = 'deterministic-calculator';
          sendEvent('token', { token: mathAnswer });
          lastStreamErr = null;
        } else if (fallbackSearchRecords.length > 0) {
          const synthesized = fallbackSearchRecords
            .slice(0, 3)
            .map((rec, idx) => `${idx + 1}. **${rec.title}** (${rec.source || 'Web'}): ${rec.snippet}`)
            .join('\n\n');
          fullAssistantReply = synthesized;
          modelUsed = 'global-knowledge-rescue';
          sendEvent('token', { token: synthesized });
          lastStreamErr = null;
        }
      }

      if (lastStreamErr && !clientClosed && fullAssistantReply.length === 0) {
        throw lastStreamErr;
      }
    } finally {
      clearInterval(keepaliveTimer);
    }

    const thinkingTimeMs = firstAnswerTokenAt ? Math.max(200, firstAnswerTokenAt - requestStart) : undefined;

    // 7. Record usage & persist Assistant Message (skip when ephemeral)
    const promptTokensEstimate = Math.ceil((normalizedMessage.length + systemInstruction.length) / 4);
    const candidateTokensEstimate = Math.ceil(fullAssistantReply.length / 4);
    if (!ephemeral) {
      db.recordUsage(userId, promptTokensEstimate, candidateTokensEstimate);
    }

    const assistantMsg = ephemeral
      ? {
          id: `msg_tmp_a_${Date.now()}`,
          conversation_id: conversation_id || 'temp',
          role: 'assistant' as const,
          content: fullAssistantReply,
          reasoning: fullReasoning.trim() || undefined,
          thinkingTimeMs,
          tool_calls: toolsUsed,
          citations: activeCitations,
          model: modelUsed,
          tokens: candidateTokensEstimate,
          created_at: new Date().toISOString(),
        }
      : db.addMessage({
          conversation_id,
          role: 'assistant',
          content: fullAssistantReply,
          reasoning: fullReasoning.trim() || undefined,
          thinkingTimeMs,
          tool_calls: toolsUsed,
          citations: activeCitations,
          model: modelUsed,
          tokens: candidateTokensEstimate,
        });

    // 8. Non-blocking Smart Auto-Title (first exchange)
    if (!ephemeral) {
      const conv = db.getConversation(conversation_id);
      const shouldAutoTitle = conv && history.length <= 2;

      if (shouldAutoTitle) {
        const generatedTitle = await generateConversationTitle(normalizedMessage);
        if (generatedTitle && conv) {
          db.updateConversation(conversation_id, { title: generatedTitle });
          sendEvent('title', { conversation_id, title: generatedTitle });
        }
      }

      // 9. Background memory extraction (non-blocking)
      void extractAndSaveMemories(userId, normalizedMessage, fullAssistantReply);
    }

    sendEvent('done', {
      userMessageId: userMsg.id,
      assistantMessage: assistantMsg,
      tokens: candidateTokensEstimate,
      thinkingTimeMs,
      model: modelUsed,
    });
    if (!res.writableEnded) res.end();
  } catch (err: any) {
    if (isRateLimitOrTransient(err)) {
      console.warn('Chat stream transient upstream issue:', formatAIError(err));
    } else {
      console.error('Chat stream error:', err);
    }
    sendEvent('error', { message: formatAIError(err) });
    if (!res.writableEnded) res.end();
  }
});

// ----------------------------------------------------
// 4b. CANVAS AI REFINE ENDPOINT (ChatGPT Canvas Edit)
// ----------------------------------------------------
app.post('/api/canvas/refine', async (req, res) => {
  const { code, language, instruction } = req.body;
  if (!code || !instruction) {
    return res.status(400).json({ error: 'code and instruction are required' });
  }

  try {
    const prompt = `You are the UmidjonAi Canvas Editor. Apply the user's requested edit cleanly to the provided ${language || 'code'} artifact.
Return ONLY the updated raw ${language || 'code'} content — no markdown code fences, no commentary before or after.

USER EDIT REQUEST:
${instruction}

CURRENT CONTENT:
${code}`;

    const aiRes = await generateContentWithRetry({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
      fallbackModel: FAST_MODEL,
    });

    let updated = (aiRes.text || '').trim();
    // Strip accidental markdown fences if model emitted them
    const fenceMatch = updated.match(/^```[a-zA-Z0-9_-]*\n([\s\S]*?)```$/);
    if (fenceMatch) {
      updated = fenceMatch[1].trim();
    }

    res.json({ updatedCode: updated || code });
  } catch (err: any) {
    res.status(500).json({ error: formatAIError(err) || 'Canvas refinement failed' });
  }
});

// ----------------------------------------------------
// 4c. IMAGE ARTWORK GENERATION ENDPOINT
// ----------------------------------------------------
app.post('/api/images/generate', async (req, res) => {
  const userId = getUserId(req);
  const { prompt, aspectRatio = '1:1' } = req.body;
  if (!prompt || !String(prompt).trim()) {
    return res.status(400).json({ error: 'prompt is required' });
  }

  try {
    const validRatio = ['1:1', '16:9', '4:3', '9:16'].includes(aspectRatio)
      ? (aspectRatio as '1:1' | '16:9' | '4:3' | '9:16')
      : '1:1';
    const artwork = await generateImageArtwork(String(prompt).trim(), validRatio);
    db.recordUsage(userId, Math.ceil(String(prompt).length / 4), Math.ceil(artwork.svg.length / 4));
    res.json(artwork);
  } catch (err: any) {
    console.error('Image generation error:', err);
    res.status(500).json({ error: formatAIError(err) });
  }
});

// ----------------------------------------------------
// 5. LONG-TERM MEMORIES API
// ----------------------------------------------------
app.get('/api/memories', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getMemories(userId));
});

app.post('/api/memories', (req, res) => {
  const userId = getUserId(req);
  const { category, content, importance } = req.body;
  if (!content) return res.status(400).json({ error: 'Content is required' });
  const mem = db.addMemory(userId, category || 'fact', content, importance || 3);
  res.json(mem);
});

app.patch('/api/memories/:id', (req, res) => {
  const updated = db.updateMemory(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Memory not found' });
  res.json(updated);
});

app.delete('/api/memories/:id', (req, res) => {
  db.deleteMemory(req.params.id);
  res.json({ success: true });
});

app.post('/api/memories/search', (req, res) => {
  const userId = getUserId(req);
  const { query, topK } = req.body;
  const results = db.searchMemories(userId, query || '', topK || 5);
  res.json(results);
});

// ----------------------------------------------------
// 6. KNOWLEDGE BASE & DOCUMENT INTELLIGENCE
// ----------------------------------------------------
app.get('/api/documents', (req, res) => {
  const userId = getUserId(req);
  const docs = db.getDocuments(userId);
  res.json(docs);
});

app.post('/api/documents/upload', (req, res) => {
  const userId = getUserId(req);
  const { title, content, meta_data } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }
  const doc = db.addDocument(userId, title, content, meta_data || {});
  res.json(doc);
});

app.delete('/api/documents/:id', (req, res) => {
  db.deleteDocument(req.params.id);
  res.json({ success: true });
});

app.post('/api/documents/rag-search', (req, res) => {
  const { query, topK } = req.body;
  const chunks = db.searchDocumentChunks(query || '', topK || 4);
  res.json(chunks);
});

// ----------------------------------------------------
// 6b. GLOBAL INTERNET & ACADEMIC KNOWLEDGE RETRIEVAL
// ----------------------------------------------------
app.post('/api/knowledge/search', async (req, res) => {
  const userId = getUserId(req);
  const { query, lang, sources } = req.body;
  if (!query) return res.status(400).json({ error: 'Query is required' });

  try {
    const effectiveLang = lang || db.getUserSettings(userId).language;
    const englishQuery = await expandQueryForWorldDatabases(query);
    const result = await executeGlobalSearch(query, effectiveLang, sources, englishQuery);
    db.recordSearchHistory(userId, query, result.sourcesQueried, result.totalFound);
    db.recordAuditLog(userId, 'GLOBAL_SEARCH', query, req.ip);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Search execution failed' });
  }
});

app.get('/api/knowledge/sources', (req, res) => {
  res.json(db.getKnowledgeSources());
});

app.get('/api/knowledge/history', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getSearchHistory(userId));
});

app.get('/api/agents', (req, res) => {
  res.json(Object.values(SPECIALIZED_AGENTS));
});

app.get('/api/audit/logs', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getAuditLogs(userId));
});

app.patch('/api/messages/:id', (req, res) => {
  const { content } = req.body;
  const msg = db.getRawData().messages.find((m) => m.id === req.params.id);
  if (!msg) return res.status(404).json({ error: 'Message not found' });
  if (content !== undefined) msg.content = content;
  db.save();
  res.json(msg);
});

app.delete('/api/messages/:id', (req, res) => {
  db.getRawData().messages = db.getRawData().messages.filter((m) => m.id !== req.params.id);
  db.save();
  res.json({ success: true });
});

// ----------------------------------------------------
// 7. AUTONOMOUS AI AGENT API
// ----------------------------------------------------
app.get('/api/agent/tasks', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getTasks(userId));
});

app.get('/api/agent/tasks/:id', (req, res) => {
  const task = db.getTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const logs = db.getExecutionLogs(task.id);
  res.json({ task, logs });
});

app.post('/api/agent/create-and-run', async (req, res) => {
  const userId = getUserId(req);
  const { goal, agentId = 'research' } = req.body;
  if (!goal) return res.status(400).json({ error: 'Goal is required' });

  const agent = SPECIALIZED_AGENTS[agentId] || SPECIALIZED_AGENTS['research'];
  const userLang = db.getUserSettings(userId).language || 'en';

  try {
    // 1. Plan Subtasks using Gemini aligned with selected Specialist Agent & User Language
    const planPrompt = `You are the UmidjonAi Autonomous Agent Orchestrator acting as "${agent.name}" (${agent.category}).
Specialist Guidance: ${agent.systemPrompt}
Preferred Tools for this specialist: ${agent.recommendedTools.join(', ')}

Decompose this goal into 3 to 4 sequential actionable subtasks. Write each step "action" in the same language as the Goal (or UI locale: ${userLang}).
Available tools:
- "knowledge_retriever" (search internal uploaded documents)
- "calculator" (arithmetic & math expressions)
- "memory_search" (user preferences & facts)
- "web_search" (25 worldwide open databases: Wikipedia, Wikidata, OpenAlex, arXiv, Crossref, PubMed, ClinicalTrials, DOAJ, World Bank, Country Registry, Open-Meteo, OpenStreetMap, Open Library, Internet Archive, GitHub, StackOverflow, NPM, PyPI, NASA, Hacker News, GBIF, CBU.uz FX, FX/Crypto, Dictionary, AlQuran Cloud)
- "code_sandbox" (run JS/TS/SQL snippets)
- "ai_reasoner" (synthesis & structural reasoning)

Goal: "${goal}"

Output ONLY a JSON array:
[
  {"step": 1, "action": "Concise step description", "tool": "tool_name", "input": "tool input query or expression"}
]`;

    const planRes = await generateContentWithRetry({
      model: DEFAULT_MODEL,
      contents: planPrompt,
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
      fallbackModel: FAST_MODEL,
    });

    let planItems: any[] = [];
    try {
      planItems = JSON.parse(planRes.text || '[]');
      if (!Array.isArray(planItems) || planItems.length === 0) throw new Error('Empty plan');
    } catch {
      planItems = [
        { step: 1, action: 'Retrieve user context & documents', tool: 'memory_search', input: goal },
        { step: 2, action: 'Query worldwide open knowledge databases', tool: 'web_search', input: goal },
        { step: 3, action: 'Synthesize verified plan', tool: 'ai_reasoner', input: goal },
      ];
    }

    const taskPlan = planItems.map((item: any, idx: number) => ({
      step: idx + 1,
      action: item.action || `Execute phase ${idx + 1}`,
      tool: item.tool || 'ai_reasoner',
      status: 'pending' as 'pending' | 'running' | 'completed' | 'failed',
      detail: item.input || goal,
    }));

    const task = db.createTask(userId, `[${agent.name}] ${goal}`, taskPlan);
    db.updateTask(task.id, { status: 'running' });

    const executedLogs = [];
    for (const step of taskPlan) {
      step.status = 'running';
      let toolOutput: any = null;

      try {
        if (step.tool === 'calculator') {
          toolOutput = await Tools.calculator(step.detail || '0');
        } else if (step.tool === 'knowledge_retriever') {
          toolOutput = await Tools.knowledge_retriever(step.detail || goal);
        } else if (step.tool === 'memory_search') {
          toolOutput = await Tools.memory_search(userId, step.detail || goal);
        } else if (step.tool === 'web_search') {
          toolOutput = await Tools.web_search(step.detail || goal, userLang);
        } else if (step.tool === 'code_sandbox') {
          toolOutput = await Tools.code_sandbox('javascript', step.detail || 'console.log("OK");');
        } else {
          toolOutput = { result: `Analytical pass completed for: ${step.action}` };
        }

        step.status = 'completed';
        const log = db.addExecutionLog({
          task_id: task.id,
          step_number: step.step,
          action: step.tool,
          input_data: { input: step.detail },
          output_data: toolOutput,
          status: 'success',
        });
        executedLogs.push(log);
      } catch (err: any) {
        step.status = 'failed';
        const errLog = db.addExecutionLog({
          task_id: task.id,
          step_number: step.step,
          action: step.tool,
          input_data: { input: step.detail },
          output_data: { error: err.message },
          status: 'error',
        });
        executedLogs.push(errLog);
      }
    }

    // Synthesize final executive intelligence report with Gemini
    let finalReport = '';
    const synthesisPrompt = `You are "${agent.name}" (${agent.category}) on UmidjonAi.
${agent.systemPrompt}

User Goal: "${goal}"
UI Locale: ${userLang}

Executed Subtasks & Live Tool Outputs:
${executedLogs.map((l) => `Step ${l.step_number} [${l.action}]: ${JSON.stringify(l.output_data).slice(0, 2200)}`).join('\n\n')}

Respond in the exact language and script of the User Goal (Uzbek Latin, Uzbek Cyrillic, Russian, or English).
Synthesize an executive intelligence report in clean Markdown:
1. Executive Verdict & Key Findings
2. Grounded Evidence & Quantitative Data (include markdown links [Source](url) where provided in tool outputs)
3. Deep Technical / Domain Analysis
4. Actionable Next Steps`;

    try {
      const summaryRes = await generateContentWithRetry({
        model: DEFAULT_MODEL,
        contents: synthesisPrompt,
        config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
        fallbackModel: FAST_MODEL,
      });
      finalReport = summaryRes.text || '';
    } catch {
      finalReport = `### ${agent.name}\n\n**Goal:** ${goal}\n\nCompleted ${taskPlan.length} autonomous tool steps.`;
    }

    db.updateTask(task.id, { status: 'completed', plan: taskPlan, result: finalReport });

    res.json({
      task: db.getTask(task.id),
      logs: executedLogs,
    });
  } catch (e: any) {
    res.status(500).json({ error: formatAIError(e) || 'Failed to orchestrate task' });
  }
});

// ----------------------------------------------------
// 8. CODING LAB & CODE AUDIT API
// ----------------------------------------------------
app.post('/api/code/run', async (req, res) => {
  const { language, code } = req.body;
  if (!code) return res.status(400).json({ error: 'Code is required' });
  const result = await Tools.code_sandbox(language || 'javascript', code);
  res.json(result);
});

app.post('/api/code/audit', async (req, res) => {
  const { language, code } = req.body;
  if (!code) return res.status(400).json({ error: 'Code is required' });

  try {
    const prompt = `Perform a senior software engineer code review on this ${language} code.
Analyze:
1. Security vulnerabilities & injection vectors
2. Big-O Time & Space Complexity
3. Code quality, edge cases & best practices
4. Refactored or optimized version

Code:
\`\`\`${language}
${code}
\`\`\`

Return a JSON object:
{
  "rating": "A" | "B" | "C" | "D",
  "security_findings": ["item 1", ...],
  "complexity": {"time": "O(n)", "space": "O(1)"},
  "suggestions": ["suggestion 1", ...],
  "improved_code": "optimized code string"
}`;

    const resAi = await generateContentWithRetry({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
      fallbackModel: FAST_MODEL,
    });

    const parsed = JSON.parse(resAi.text || '{}');
    res.json(parsed);
  } catch (e: any) {
    res.status(500).json({ error: formatAIError(e) || 'Audit failed' });
  }
});

// ----------------------------------------------------
// 9. DATABASE INSPECTION & SQL API
// ----------------------------------------------------
app.get('/api/health/database', (req, res) => {
  const stats = db.getTableStats();
  const storage = db.getStorageStats();
  res.json({
    status: 'healthy',
    engine: 'UmidjonAi Relational + Vector Store',
    vector_extension: 'pgvector-compatible (cosine distance)',
    tables_count: Object.keys(stats).length,
    ...storage,
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/database/tables', (req, res) => {
  const stats = db.getTableStats();
  res.json(stats);
});

app.get('/api/database/export', (req, res) => {
  const snapshot = db.getRawData();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="umidjonai_database_backup.json"');
  res.send(JSON.stringify(snapshot, null, 2));
});

app.post('/api/database/vector-search', (req, res) => {
  const { query, topK } = req.body || {};
  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'Search query is required' });
  }
  const start = Date.now();
  const k = typeof topK === 'number' && topK > 0 && topK <= 50 ? topK : 8;
  const results = db.searchAllVectors(query.trim(), k);
  res.json({
    results,
    durationMs: Date.now() - start,
  });
});

app.post('/api/database/query', (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'Query is required' });
  const result = db.runQuery(query);
  res.json(result);
});

// ----------------------------------------------------
// 10. SETTINGS & CONFIGURATION API
// ----------------------------------------------------
app.get('/api/settings', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getUserSettings(userId));
});

app.patch('/api/settings', (req, res) => {
  const userId = getUserId(req);
  const updated = db.updateUserSettings(userId, req.body);
  res.json(updated);
});

app.get('/api/models/config', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getModelConfig(userId));
});

app.patch('/api/models/config', (req, res) => {
  const userId = getUserId(req);
  const updated = db.updateModelConfig(userId, req.body);
  res.json(updated);
});

app.get('/api/stats/usage', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getUsage(userId));
});

app.get('/api/tools/permissions', (req, res) => {
  const userId = getUserId(req);
  res.json(db.getToolPermissions(userId));
});

app.patch('/api/tools/permissions/:id', (req, res) => {
  const { is_enabled, requires_confirmation } = req.body;
  const perm = db.updateToolPermission(req.params.id, is_enabled, requires_confirmation);
  res.json(perm);
});

// ----------------------------------------------------
// 11. VITE INTEGRATION & SERVER STARTUP
// ----------------------------------------------------
async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const indexHtmlPath = path.resolve(distPath, 'index.html');
  const hasDistBuild = fs.existsSync(indexHtmlPath);
  const isDevRunner =
    process.env.npm_lifecycle_event === 'dev' ||
    process.argv.some((a) => a.includes('tsx')) ||
    process.execArgv.some((a) => a.includes('tsx'));
  const isProd = process.env.NODE_ENV === 'production' || (hasDistBuild && !isDevRunner);

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled server error:', err);
    if (res.headersSent) return next(err);
    if (req.path.startsWith('/api/')) {
      return res.status(err?.status || 500).json({ error: err?.message || 'Internal server error' });
    }
    return res.status(err?.status || 500).send('Internal Server Error');
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const assetsPath = path.join(distPath, 'assets');
    if (fs.existsSync(assetsPath)) {
      app.use('/assets', express.static(assetsPath, { maxAge: '1y', immutable: true }));
    }
    app.use(express.static(distPath, { index: false, maxAge: '1d' }));

    const cachedIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : '';

    app.get('*', (req, res) => {
      if (!cachedIndexHtml) {
        return res.status(503).send('Application build missing. Run npm run build.');
      }
      const baseUrl = resolvePublicBaseUrl(req);
      const canonicalUrl = `${baseUrl}${req.path === '/' ? '/' : req.path}`;
      const ogImageUrl = `${baseUrl}/og-cover.jpg`;
      const html = cachedIndexHtml
        .replace(/__APP_URL__/g, canonicalUrl)
        .replace(/__OG_IMAGE_URL__/g, ogImageUrl);
      res.setHeader('Cache-Control', 'no-cache');
      res.type('text/html; charset=utf-8').send(html);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 UmidjonAi Platform Server running on port ${PORT}`);
  });

  const shutdown = () => {
    db.flush();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2500).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal Server Boot Error:', err);
});
