import React, { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { Header, ReasoningMode } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ChatView, ImageAttachmentInput } from './components/ChatView';
import { ToastContainer, ToastMessage } from './components/Toast';
import { useVoice } from './hooks/useVoice';
import { Conversation, Message, User, UserProfile, UserSettings } from './types';
import { BackdropStyle, ChatDensity, DesignPresetId, UiSurfaceStyle, getDesignPreset } from './types/design';
import type { ArtifactData } from './components/ArtifactCanvasModal';
import { api } from './services/api';

const GlobalResearchView = lazy(() =>
  import('./components/GlobalResearchView').then((m) => ({ default: m.GlobalResearchView }))
);
const AgentStudioView = lazy(() =>
  import('./components/AgentStudioView').then((m) => ({ default: m.AgentStudioView }))
);
const KnowledgeBaseView = lazy(() =>
  import('./components/KnowledgeBaseView').then((m) => ({ default: m.KnowledgeBaseView }))
);
const MemoryDashboardView = lazy(() =>
  import('./components/MemoryDashboardView').then((m) => ({ default: m.MemoryDashboardView }))
);
const CodingLabView = lazy(() =>
  import('./components/CodingLabView').then((m) => ({ default: m.CodingLabView }))
);
const DatabaseInspectorView = lazy(() =>
  import('./components/DatabaseInspectorView').then((m) => ({ default: m.DatabaseInspectorView }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const ArtifactCanvasModal = lazy(() =>
  import('./components/ArtifactCanvasModal').then((m) => ({ default: m.ArtifactCanvasModal }))
);
const PromptLibraryModal = lazy(() =>
  import('./components/PromptLibraryModal').then((m) => ({ default: m.PromptLibraryModal }))
);
const CommandPaletteModal = lazy(() =>
  import('./components/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal }))
);

export default function App() {
  const [activeView, setActiveView] = useState<
    'chat' | 'research' | 'agent' | 'knowledge' | 'memory' | 'code' | 'database'
  >('chat');

  // Theme, Design Preset, Backdrop, UI Surface & Reasoning Mode
  const [designPreset, setDesignPreset] = useState<DesignPresetId>(() => {
    const saved = localStorage.getItem('umidjonai_design_preset') as DesignPresetId | null;
    if (saved) return saved;
    const savedTheme = localStorage.getItem('nexora_theme');
    return savedTheme === 'light' ? 'arctic' : 'obsidian';
  });
  const [backdropStyle, setBackdropStyle] = useState<BackdropStyle>(() => {
    const saved = localStorage.getItem('umidjonai_backdrop_style') as BackdropStyle | null;
    return saved || 'solar_orbits';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const savedPreset = localStorage.getItem('umidjonai_design_preset');
    if (savedPreset) return getDesignPreset(savedPreset).mode;
    const saved = localStorage.getItem('nexora_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [chatDensity, setChatDensity] = useState<ChatDensity>(() => {
    return localStorage.getItem('umidjonai_chat_density') === 'wide' ? 'wide' : 'standard';
  });
  const [uiSurface, setUiSurface] = useState<UiSurfaceStyle>(() => {
    const saved = localStorage.getItem('umidjonai_ui_surface');
    return saved === 'glass' || saved === 'crisp' ? saved : 'soft';
  });
  const [reasoningMode, setReasoningMode] = useState<ReasoningMode>(() => {
    const saved = localStorage.getItem('umidjonai_reasoning_mode');
    if (saved === 'balanced' || saved === 'deep' || saved === 'lite' || saved === 'fast') return saved;
    return 'fast';
  });

  // User & Settings
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);

  // Active Agent Persona
  const [selectedAgent, setSelectedAgent] = useState<string>('research');

  // Code Lab Initial state for run-in-lab shortcut
  const [codeLabInitial, setCodeLabInitial] = useState<{ code: string; language: string } | null>(null);

  // Artifact Canvas modal state
  const [activeArtifact, setActiveArtifact] = useState<ArtifactData | null>(null);
  const [canvasViewMode, setCanvasViewMode] = useState<'split' | 'modal'>('split');

  // Streaming citations & error banner
  const [streamingCitations, setStreamingCitations] = useState<any[]>([]);
  const [streamError, setStreamError] = useState<string | null>(null);

  // Non-blocking Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Enterprise Prompt Library modal state
  const [isPromptLibraryOpen, setIsPromptLibraryOpen] = useState(false);

  // Conversations
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [currentConversation, setCurrentConversation] = useState<
    (Conversation & { messages: Message[] }) | null
  >(null);
  const [isTemporaryChat, setIsTemporaryChat] = useState(false);

  // Chat Streaming State
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingReasoning, setStreamingReasoning] = useState('');
  const [streamingContent, setStreamingContent] = useState('');
  const [streamingStatus, setStreamingStatus] = useState('');
  const [activeTools, setActiveTools] = useState<string[]>([]);

  // Abort controller for canceling stream + instant conversation cache
  const abortControllerRef = useRef<AbortController | null>(null);
  const conversationCacheRef = useRef<Map<string, Conversation & { messages: Message[] }>>(new Map());

  // Mobile drawer, Desktop collapsible sidebar, Command Palette & Settings modal
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState<boolean>(() => {
    return localStorage.getItem('umidjonai_sidebar_open') !== 'false';
  });
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'model' | 'language'>('model');

  useEffect(() => {
    localStorage.setItem('umidjonai_sidebar_open', String(isDesktopSidebarOpen));
  }, [isDesktopSidebarOpen]);

  const handleToggleSidebar = useCallback(() => {
    if (window.innerWidth < 1024) {
      setIsMobileSidebarOpen((prev) => !prev);
    } else {
      setIsDesktopSidebarOpen((prev) => !prev);
    }
  }, []);

  // Sync theme class, data-design preset, and data-surface on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('data-design', designPreset);
    document.documentElement.setAttribute('data-surface', uiSurface);
    localStorage.setItem('nexora_theme', theme);
    localStorage.setItem('umidjonai_design_preset', designPreset);
    localStorage.setItem('umidjonai_ui_surface', uiSurface);
  }, [theme, designPreset, uiSurface]);

  useEffect(() => {
    localStorage.setItem('umidjonai_chat_density', chatDensity);
  }, [chatDensity]);

  useEffect(() => {
    localStorage.setItem('umidjonai_backdrop_style', backdropStyle);
  }, [backdropStyle]);

  useEffect(() => {
    localStorage.setItem('umidjonai_reasoning_mode', reasoningMode);
  }, [reasoningMode]);

  const handleChangeDesignPreset = async (presetId: DesignPresetId) => {
    const preset = getDesignPreset(presetId);
    setDesignPreset(preset.id);
    setTheme(preset.mode);
    setSettings((prev) => (prev ? { ...prev, theme: preset.mode } : null));
    try {
      await api.updateSettings({ theme: preset.mode });
    } catch (e) {
      console.error('Failed to persist theme setting', e);
    }
  };

  const handleToggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const currentIsLight = getDesignPreset(designPreset).mode === 'light';
    const nextPreset: DesignPresetId =
      nextTheme === 'light'
        ? currentIsLight
          ? designPreset
          : 'arctic'
        : !currentIsLight
        ? designPreset
        : 'obsidian';
    setTheme(nextTheme);
    setDesignPreset(nextPreset);
    setSettings((prev) => (prev ? { ...prev, theme: nextTheme } : null));
    try {
      await api.updateSettings({ theme: nextTheme });
    } catch (e) {
      console.error('Failed to persist theme setting', e);
    }
  };

  // Voice Hook
  const {
    isListening,
    isSpeaking,
    transcript: voiceTranscript,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoice(settings?.language || 'en');

  // Keep conversation cache updated on live chat updates
  useEffect(() => {
    if (currentConversation && !isTemporaryChat && currentConversation.id && !currentConversation.id.startsWith('temp_')) {
      conversationCacheRef.current.set(currentConversation.id, currentConversation);
    }
  }, [currentConversation, isTemporaryChat]);

  // Parallel Initial Load + Idle Chunk Prefetch for Instant View Switching
  useEffect(() => {
    Promise.all([loadUserData(), loadConversations()]);
    const timer = setTimeout(() => {
      import('./components/GlobalResearchView');
      import('./components/AgentStudioView');
      import('./components/KnowledgeBaseView');
      import('./components/MemoryDashboardView');
      import('./components/CodingLabView');
      import('./components/DatabaseInspectorView');
      import('./components/SettingsModal');
      import('./components/CommandPaletteModal');
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  // Global Keyboard Shortcuts: Ctrl/Cmd+K Command Palette, Ctrl/Cmd+B Sidebar, Escape closes overlays, Ctrl/Cmd+Shift+O New Chat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        handleToggleSidebar();
      } else if (e.key === 'Escape') {
        if (isCommandPaletteOpen) setIsCommandPaletteOpen(false);
        else if (isSettingsOpen) setIsSettingsOpen(false);
        else if (isPromptLibraryOpen) setIsPromptLibraryOpen(false);
        else if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
        else if (activeArtifact && canvasViewMode === 'modal') setActiveArtifact(null);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setActiveView('chat');
        handleNewConversation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCommandPaletteOpen, isSettingsOpen, isPromptLibraryOpen, isMobileSidebarOpen, activeArtifact, canvasViewMode, handleToggleSidebar]);

  const loadUserData = async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      setProfile(data.profile);
      setSettings(data.settings);
      if (data.settings?.theme === 'light' || data.settings?.theme === 'dark') {
        const hasSavedPreset = Boolean(localStorage.getItem('umidjonai_design_preset'));
        if (!hasSavedPreset) {
          setTheme(data.settings.theme);
          setDesignPreset(data.settings.theme === 'light' ? 'arctic' : 'obsidian');
        }
      }
    } catch (e) {
      console.error('Failed to load user info', e);
    }
  };

  const handleLanguageChange = async (newLang: any) => {
    if (!settings) return;
    setSettings((prev) => (prev ? { ...prev, language: newLang } : null));
    try {
      await api.updateSettings({ language: newLang });
    } catch (e) {
      console.error('Failed to update language', e);
    }
  };

  const loadConversations = async () => {
    try {
      const convs = await api.getConversations();
      setConversations(convs);
    } catch (e) {
      console.error('Failed to load conversations', e);
    }
  };

  const selectConversation = async (id: string) => {
    setIsTemporaryChat(false);
    setActiveConversationId(id);
    setStreamError(null);
    const cached = conversationCacheRef.current.get(id);
    if (cached) {
      setCurrentConversation(cached);
    }
    try {
      const fullConv = await api.getConversation(id);
      conversationCacheRef.current.set(id, fullConv);
      setCurrentConversation(fullConv);
    } catch (e) {
      console.error('Failed to select conversation', e);
    }
  };

  const handleGoHome = () => {
    setIsTemporaryChat(false);
    setActiveConversationId(null);
    setCurrentConversation(null);
    setStreamError(null);
  };

  const handleNewConversation = async () => {
    setIsTemporaryChat(false);
    setStreamError(null);
    try {
      const newConv = await api.createConversation('New Conversation');
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newConv.id);
      setCurrentConversation({ ...newConv, messages: [] });
    } catch (e) {
      console.error('Failed to create conversation', e);
      addToast('error', 'Failed to create a new conversation.');
    }
  };

  const handleToggleTemporaryChat = () => {
    setStreamError(null);
    if (!isTemporaryChat) {
      setIsTemporaryChat(true);
      setActiveConversationId(null);
      setCurrentConversation({
        id: `temp_${Date.now()}`,
        user_id: user?.id || 'default',
        title: 'Temporary Chat',
        pinned: false,
        model: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        messages: [],
      });
    } else {
      setIsTemporaryChat(false);
      setActiveConversationId(null);
      setCurrentConversation(null);
    }
  };

  const handleForkMessage = async (messageId: string) => {
    if (!currentConversation || isTemporaryChat) return;
    try {
      const forked = await api.forkConversation(currentConversation.id, messageId);
      if (forked?.id) {
        setConversations((prev) => [forked, ...prev]);
        setActiveConversationId(forked.id);
        setCurrentConversation(forked);
        const lang = settings?.language;
        addToast(
          'success',
          lang === 'uz_latn'
            ? 'Suhbatdan yangi tarmoq yaratildi.'
            : lang === 'uz_cyrl'
            ? 'Суҳбатдан янги тармоқ яратилди.'
            : lang === 'ru'
            ? 'Создана новая ветка чата.'
            : 'Branched into a new chat.'
        );
      }
    } catch (e) {
      console.error('Failed to fork conversation', e);
      addToast('error', 'Failed to branch conversation.');
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await api.deleteConversation(id);
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeConversationId === id) {
        if (remaining.length > 0) {
          selectConversation(remaining[0].id);
        } else {
          handleNewConversation();
        }
      }
    } catch (e) {
      console.error('Failed to delete conversation', e);
      addToast('error', 'Failed to delete conversation.');
    }
  };

  const handleUpdateConversation = async (id: string, updates: Partial<Conversation>) => {
    try {
      const updated = await api.updateConversation(id, updates);
      setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (currentConversation?.id === id) {
        setCurrentConversation((prev) => (prev ? { ...prev, ...updated } : null));
      }
    } catch (e) {
      console.error('Failed to update conversation', e);
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  // Real-time Chat Streaming via SSE
  const handleSendMessage = async (
    messageText: string,
    useRAG = true,
    useWebSearch = true,
    agentId = selectedAgent,
    fileAttachment?: { name: string; content: string },
    inferenceParams?: {
      customInstructions?: string;
      canvasMode?: boolean;
      imageMode?: boolean;
      aspectRatio?: '1:1' | '16:9' | '4:3' | '9:16';
      imageAttachments?: ImageAttachmentInput[];
    }
  ) => {
    setStreamError(null);

    let convId = activeConversationId;
    if (!isTemporaryChat && !convId) {
      const newConv = await api.createConversation('New Conversation');
      setConversations((prev) => [newConv, ...prev]);
      convId = newConv.id;
      setActiveConversationId(convId);
      setCurrentConversation({ ...newConv, messages: [] });
    } else if (isTemporaryChat && !convId) {
      convId = currentConversation?.id || `temp_${Date.now()}`;
    }

    const hasPdfAtt = inferenceParams?.imageAttachments?.some((a) => a.mimeType === 'application/pdf');
    const displayText =
      messageText.trim() ||
      (hasPdfAtt
        ? 'Analyze and summarize the attached document(s) in detail.'
        : 'Analyze the attached image(s) in detail.');

    const priorEphemeralHistory = isTemporaryChat
      ? (currentConversation?.messages || []).slice(-11).map((m) => ({ role: m.role, content: m.content }))
      : undefined;

    // Optimistically show user message (including image previews & PDF chips)
    const tempUserMsg: Message = {
      id: `tmp_${Date.now()}`,
      conversation_id: convId || 'temp',
      role: 'user',
      content: fileAttachment
        ? `${displayText}\n\n📎 *Attached file:* \`${fileAttachment.name}\``
        : displayText,
      attachments: inferenceParams?.imageAttachments?.map((img) => ({
        name: img.name,
        mimeType: img.mimeType,
        size: img.size,
        previewUrl: img.mimeType.startsWith('image/') ? img.previewUrl : undefined,
      })),
      created_at: new Date().toISOString(),
    };

    setCurrentConversation((prev) =>
      prev
        ? { ...prev, messages: [...prev.messages, tempUserMsg] }
        : {
            id: convId || `temp_${Date.now()}`,
            user_id: user?.id || 'default',
            title: isTemporaryChat ? 'Temporary Chat' : 'New Conversation',
            pinned: false,
            model: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            messages: [tempUserMsg],
          }
    );

    let latestStreamedText = '';
    let latestReasoningText = '';
    let latestCitationsSnapshot: any[] = [];

    setIsStreaming(true);
    setStreamingReasoning('');
    setStreamingContent('');
    setStreamingStatus('Connecting to UmidjonAi...');
    setActiveTools([]);
    setStreamingCitations([]);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          conversation_id: convId,
          message: displayText,
          reasoningMode,
          useRAG,
          useWebSearch,
          canvasMode: inferenceParams?.canvasMode ?? false,
          imageMode: inferenceParams?.imageMode ?? false,
          aspectRatio: inferenceParams?.aspectRatio ?? '1:1',
          agentId,
          fileAttachment,
          imageAttachments: inferenceParams?.imageAttachments,
          customInstructions: inferenceParams?.customInstructions,
          ephemeral: isTemporaryChat,
          ephemeralHistory: priorEphemeralHistory,
        }),
      });

      if (!response.ok) {
        let errMessage = `Request failed (${response.status})`;
        try {
          const errJson = await response.json();
          if (errJson?.error) errMessage = errJson.error;
        } catch {
          // ignore parse failure
        }
        throw new Error(errMessage);
      }

      if (!response.body) throw new Error('ReadableStream not supported');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split(/\r?\n\r?\n/);
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          if (!chunk.trim() || chunk.trim().startsWith(':')) continue;
          const matchEvent = chunk.match(/^event:\s*(.+)$/m);
          const matchData = chunk.match(/^data:\s*(.+)$/m);

          const eventType = matchEvent ? matchEvent[1].trim() : 'message';
          const rawData = matchData ? matchData[1].trim() : '{}';

          try {
            const data = JSON.parse(rawData);

            if (eventType === 'status') {
              setStreamingStatus(data.message || '');
            } else if (eventType === 'reasoning_delta') {
              latestReasoningText += data.delta || '';
              setStreamingReasoning(latestReasoningText);
            } else if (eventType === 'reasoning') {
              latestReasoningText = data.reasoning || '';
              setStreamingReasoning(latestReasoningText);
            } else if (eventType === 'tool_call') {
              setActiveTools((prev) => [...prev, data.tool]);
            } else if (eventType === 'citations') {
              latestCitationsSnapshot = data.citations || [];
              setStreamingCitations(latestCitationsSnapshot);
            } else if (eventType === 'token') {
              latestStreamedText += data.token || '';
              setStreamingContent(latestStreamedText);
            } else if (eventType === 'title') {
              if (data.conversation_id && data.title) {
                setConversations((prev) =>
                  prev.map((c) => (c.id === data.conversation_id ? { ...c, title: data.title } : c))
                );
                setCurrentConversation((prev) =>
                  prev && prev.id === data.conversation_id ? { ...prev, title: data.title } : prev
                );
              }
            } else if (eventType === 'followups') {
              if (data.messageId && Array.isArray(data.followups)) {
                setCurrentConversation((prev) =>
                  prev
                    ? {
                        ...prev,
                        messages: prev.messages.map((m) =>
                          m.id === data.messageId ? { ...m, followups: data.followups } : m
                        ),
                      }
                    : null
                );
              }
            } else if (eventType === 'done') {
              if (data.assistantMessage) {
                setCurrentConversation((prev) => {
                  if (!prev) return null;
                  const updatedMessages = prev.messages.filter((m) => m.id !== tempUserMsg.id);
                  return {
                    ...prev,
                    messages: [
                      ...updatedMessages,
                      { ...tempUserMsg, id: data.userMessageId || tempUserMsg.id },
                      data.assistantMessage,
                    ],
                  };
                });
              }
              if (!isTemporaryChat) {
                loadConversations();
              }
            } else if (eventType === 'error') {
              const msg = data.message || 'AI generation failed.';
              setStreamError(msg);
              addToast('error', msg);
            }
          } catch (e) {
            console.error('Error parsing SSE event chunk:', e, rawData);
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        if (latestStreamedText.trim()) {
          const stoppedMsg: Message = {
            id: `stopped_${Date.now()}`,
            conversation_id: convId || 'temp',
            role: 'assistant',
            content: latestStreamedText,
            reasoning: latestReasoningText.trim() || undefined,
            citations: latestCitationsSnapshot.length > 0 ? latestCitationsSnapshot : undefined,
            created_at: new Date().toISOString(),
          };
          setCurrentConversation((prev) =>
            prev ? { ...prev, messages: [...prev.messages, stoppedMsg] } : null
          );
        }
      } else {
        console.error('Chat error:', err);
        const msg = err.message || 'Connection interrupted while streaming response.';
        setStreamError(msg);
        addToast('error', msg);
      }
    } finally {
      setIsStreaming(false);
      setStreamingReasoning('');
      setStreamingContent('');
      setStreamingStatus('');
      setActiveTools([]);
      setStreamingCitations([]);
      abortControllerRef.current = null;
    }
  };

  const handleRegenerate = () => {
    if (!currentConversation || currentConversation.messages.length === 0) return;
    const userMessages = currentConversation.messages.filter((m) => m.role === 'user');
    if (userMessages.length === 0) return;
    const lastUserMsg = userMessages[userMessages.length - 1];
    handleSendMessage(lastUserMsg.content, true, true, selectedAgent);
  };

  const handleEditMessage = async (id: string, newContent: string) => {
    await api.editMessage(id, newContent);
    handleSendMessage(newContent, true, true, selectedAgent);
  };

  const handleExportChat = () => {
    if (!currentConversation || currentConversation.messages.length === 0) return;
    const lines: string[] = [
      `# ${currentConversation.title}`,
      `_Exported from UmidjonAi · ${new Date().toLocaleString()}_`,
      '',
    ];
    for (const msg of currentConversation.messages) {
      lines.push(`## ${msg.role === 'user' ? 'User' : 'UmidjonAi'}`);
      lines.push(msg.content);
      if (msg.citations && msg.citations.length > 0) {
        lines.push('', '**Sources:**');
        msg.citations.forEach((c) => {
          lines.push(`- [${c.source}] [${c.title}](${c.url})`);
        });
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentConversation.title.replace(/[^\w\u0400-\u04FF-]+/g, '_').slice(0, 48) || 'umidjonai_chat'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    const lang = settings?.language;
    addToast(
      'success',
      lang === 'uz_latn'
        ? 'Suhbat Markdown fayl sifatida yuklandi.'
        : lang === 'uz_cyrl'
        ? 'Суҳбат Markdown файл сифатида юкланди.'
        : lang === 'ru'
        ? 'Чат сохранён в формате Markdown.'
        : 'Conversation exported as Markdown.'
    );
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Top Header */}
      <Header
        user={user}
        profile={profile}
        settings={settings}
        activeView={activeView}
        onOpenSettings={() => {
          setSettingsInitialTab('model');
          setIsSettingsOpen(true);
        }}
        onToggleSidebar={handleToggleSidebar}
        isSpeaking={isSpeaking}
        stopSpeaking={stopSpeaking}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        reasoningMode={reasoningMode}
        onChangeReasoningMode={setReasoningMode}
        onExportChat={handleExportChat}
        canExportChat={
          activeView === 'chat' &&
          Boolean(currentConversation && currentConversation.messages.length > 0)
        }
        isTemporaryChat={isTemporaryChat}
        onToggleTemporaryChat={handleToggleTemporaryChat}
        designPreset={designPreset}
        onChangeDesignPreset={handleChangeDesignPreset}
        backdropStyle={backdropStyle}
        onChangeBackdropStyle={setBackdropStyle}
        onOpenDesignGallery={() => {
          setSettingsInitialTab('language');
          setIsSettingsOpen(true);
        }}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar */}
        <Sidebar
          activeView={activeView}
          setActiveView={setActiveView}
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelectConversation={selectConversation}
          onNewConversation={handleNewConversation}
          onGoHome={handleGoHome}
          onDeleteConversation={handleDeleteConversation}
          onUpdateConversation={handleUpdateConversation}
          isOpen={isMobileSidebarOpen}
          isDesktopOpen={isDesktopSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          language={settings?.language}
        />

        {/* Dynamic Views & Split Canvas Workspace */}
        <main
          className={`flex flex-col overflow-hidden transition-all duration-300 ${
            activeArtifact && canvasViewMode === 'split' ? 'w-full lg:w-1/2 shrink-0' : 'flex-1'
          }`}
        >
          {activeView === 'chat' && (
            <ChatView
              conversation={currentConversation}
              onSendMessage={handleSendMessage}
              isStreaming={isStreaming}
              onStopGeneration={handleStopGeneration}
              onRegenerate={handleRegenerate}
              onEditMessage={handleEditMessage}
              streamingReasoning={streamingReasoning}
              streamingContent={streamingContent}
              streamingStatus={streamingStatus}
              streamingCitations={streamingCitations}
              streamError={streamError}
              onDismissError={() => setStreamError(null)}
              activeTools={activeTools}
              onSpeak={(text) => speak(text, settings?.voice_speed, settings?.voice_pitch)}
              isListening={isListening}
              startListening={startListening}
              stopListening={stopListening}
              voiceTranscript={voiceTranscript}
              selectedAgent={selectedAgent}
              setSelectedAgent={setSelectedAgent}
              language={settings?.language}
              onOpenInCodeLab={(code, language) => {
                setCodeLabInitial({ code, language });
                setActiveView('code');
              }}
              onOpenArtifact={(art) => {
                setActiveArtifact(art);
                setCanvasViewMode('split');
              }}
              onOpenPromptLibrary={() => setIsPromptLibraryOpen(true)}
              isTemporaryChat={isTemporaryChat}
              onForkMessage={handleForkMessage}
              chatDensity={chatDensity}
              backdropStyle={backdropStyle}
            />
          )}

          {activeView !== 'chat' && (
            <div key={activeView} className="flex-1 flex flex-col overflow-hidden animate-umidjon-enter">
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-xs text-[var(--text-muted)]">
                    <div className="w-5 h-5 rounded-full border-2 border-[var(--border-subtle)] border-t-[var(--accent)] animate-spin" />
                  </div>
                }
              >
                {activeView === 'research' && (
                  <GlobalResearchView
                    language={settings?.language}
                    onSendToChat={(prompt) => {
                      setActiveView('chat');
                      handleSendMessage(prompt, true, true, selectedAgent);
                    }}
                  />
                )}

                {activeView === 'agent' && (
                  <AgentStudioView
                    language={settings?.language}
                    onSendToChat={(prompt) => {
                      setActiveView('chat');
                      handleSendMessage(prompt, true, true, selectedAgent);
                    }}
                  />
                )}

                {activeView === 'knowledge' && (
                  <KnowledgeBaseView
                    language={settings?.language}
                    onSendToChat={(prompt) => {
                      setActiveView('chat');
                      handleSendMessage(prompt, true, true, selectedAgent);
                    }}
                  />
                )}

                {activeView === 'memory' && <MemoryDashboardView language={settings?.language} />}

                {activeView === 'code' && (
                  <CodingLabView
                    initialCode={codeLabInitial?.code}
                    initialLanguage={codeLabInitial?.language}
                    language={settings?.language}
                    onSendToChat={(prompt) => {
                      setActiveView('chat');
                      handleSendMessage(prompt, true, true, 'coding');
                    }}
                  />
                )}

                {activeView === 'database' && <DatabaseInspectorView language={settings?.language} />}
              </Suspense>
            </div>
          )}
        </main>

        {/* Docked Split View Canvas Workspace */}
        {activeArtifact && canvasViewMode === 'split' && (
          <div className="hidden lg:flex flex-1 h-full border-l border-[var(--border-subtle)] shrink-0 overflow-hidden">
            <Suspense fallback={null}>
              <ArtifactCanvasModal
                artifact={activeArtifact}
                isSplitView={true}
                language={settings?.language}
                onToggleSplitView={() => setCanvasViewMode('modal')}
                onClose={() => setActiveArtifact(null)}
                onOpenInCodeLab={(code, language) => {
                  setCodeLabInitial({ code, language });
                  setActiveView('code');
                }}
              />
            </Suspense>
          </div>
        )}
      </div>

      {/* Artifact Floating Modal if in modal mode */}
      {activeArtifact && canvasViewMode === 'modal' && (
        <Suspense fallback={null}>
          <ArtifactCanvasModal
            artifact={activeArtifact}
            isSplitView={false}
            language={settings?.language}
            onToggleSplitView={() => setCanvasViewMode('split')}
            onClose={() => setActiveArtifact(null)}
            onOpenInCodeLab={(code, language) => {
              setCodeLabInitial({ code, language });
              setActiveView('code');
            }}
          />
        </Suspense>
      )}

      {/* Enterprise Prompt Library Modal */}
      {isPromptLibraryOpen && (
        <Suspense fallback={null}>
          <PromptLibraryModal
            isOpen={isPromptLibraryOpen}
            onClose={() => setIsPromptLibraryOpen(false)}
            language={settings?.language}
            onSelectPrompt={(prompt, agentId) => {
              setSelectedAgent(agentId);
              setActiveView('chat');
              handleSendMessage(prompt, true, true, agentId);
            }}
          />
        </Suspense>
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            onSettingsSaved={loadUserData}
            language={settings?.language}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            designPreset={designPreset}
            onChangeDesignPreset={handleChangeDesignPreset}
            backdropStyle={backdropStyle}
            onChangeBackdropStyle={setBackdropStyle}
            chatDensity={chatDensity}
            onChangeChatDensity={setChatDensity}
            uiSurface={uiSurface}
            onChangeUiSurface={setUiSurface}
            initialTab={settingsInitialTab}
          />
        </Suspense>
      )}

      {/* Global Ctrl+K Command Palette */}
      {isCommandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPaletteModal
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            language={settings?.language}
            theme={theme}
            conversations={conversations}
            onSelectView={setActiveView}
            onSelectConversation={selectConversation}
            onNewChat={handleNewConversation}
            onToggleTheme={handleToggleTheme}
            onOpenSettings={(tab) => {
              setSettingsInitialTab(tab);
              setIsSettingsOpen(true);
            }}
            onChangeReasoningMode={setReasoningMode}
            onOpenPromptLibrary={() => setIsPromptLibraryOpen(true)}
            onToggleSidebar={handleToggleSidebar}
          />
        </Suspense>
      )}

      {/* Non-blocking Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
