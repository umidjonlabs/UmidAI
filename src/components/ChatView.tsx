import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Mic,
  MicOff,
  Sparkles,
  Copy,
  Check,
  Volume2,
  Brain,
  RotateCcw,
  Square,
  Globe,
  Download,
  Edit2,
  ExternalLink,
  Loader2,
  Paperclip,
  X,
  FileText,
  Command,
  SlidersHorizontal,
  Columns,
  AlertCircle,
  Image as ImageIcon,
  Bot,
  GitFork,
  MessageSquareDashed,
  Code2,
  ArrowDown,
  ArrowUpRight,
} from 'lucide-react';
import { Conversation, Message, MessageCitation } from '../types';
import { BackdropStyle } from '../types/design';
import { MarkdownRenderer } from './MarkdownRenderer';
import { BackgroundStage } from './BackgroundStage';

export interface ImageAttachmentInput {
  name: string;
  mimeType: string;
  size: number;
  data: string; // raw base64 without prefix
  previewUrl: string;
}

interface ChatViewProps {
  conversation: (Conversation & { messages: Message[] }) | null;
  onSendMessage: (
    message: string,
    useRAG: boolean,
    useWebSearch: boolean,
    agentId: string,
    fileAttachment?: { name: string; content: string },
    inferenceParams?: {
      customInstructions?: string;
      canvasMode?: boolean;
      imageMode?: boolean;
      aspectRatio?: '1:1' | '16:9' | '4:3' | '9:16';
      imageAttachments?: ImageAttachmentInput[];
    }
  ) => Promise<void>;
  isStreaming: boolean;
  onStopGeneration?: () => void;
  onRegenerate?: () => void;
  onEditMessage?: (id: string, newContent: string) => void;
  onOpenInCodeLab?: (code: string, language: string) => void;
  onOpenArtifact?: (artifact: { title: string; content: string; language: string }) => void;
  onOpenPromptLibrary?: () => void;
  streamingReasoning: string;
  streamingContent: string;
  streamingStatus: string;
  streamingCitations?: MessageCitation[];
  streamError?: string | null;
  onDismissError?: () => void;
  activeTools: string[];
  onSpeak: (text: string) => void;
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  voiceTranscript: string;
  selectedAgent: string;
  setSelectedAgent: (agentId: string) => void;
  language?: string;
  isTemporaryChat?: boolean;
  onForkMessage?: (messageId: string) => void;
  chatDensity?: 'standard' | 'wide';
  backdropStyle?: BackdropStyle;
}

const CitationsStrip: React.FC<{ citations: MessageCitation[]; sourcesLabel: string }> = ({
  citations,
  sourcesLabel,
}) => {
  if (!citations || citations.length === 0) return null;
  return (
    <div className="mb-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] mb-2">
        <Globe className="w-3.5 h-3.5" />
        <span className="tabular-nums">
          {sourcesLabel} ({citations.length})
        </span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1.5">
        {citations.map((c, idx) => (
          <a
            key={idx}
            href={c.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 w-52 p-2.5 rounded-xl bg-[var(--bg-surface)] hover:opacity-95 border border-[var(--border-subtle)] transition-opacity group block text-left"
            title={c.snippet || c.title}
          >
            <div className="flex items-center justify-between gap-1 mb-1 text-[10px] font-mono text-[var(--text-muted)]">
              <span className="truncate">
                {idx + 1} · {c.source || 'Web'}
              </span>
              <ExternalLink className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100" />
            </div>
            <p className="text-xs font-medium text-[var(--text-primary)] line-clamp-1">
              {c.title}
            </p>
            {c.snippet && (
              <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 mt-0.5 leading-snug">
                {c.snippet}
              </p>
            )}
          </a>
        ))}
      </div>
    </div>
  );
};

export const ChatView: React.FC<ChatViewProps> = ({
  conversation,
  onSendMessage,
  isStreaming,
  onStopGeneration,
  onRegenerate,
  onEditMessage,
  onOpenInCodeLab,
  onOpenArtifact,
  onOpenPromptLibrary,
  streamingReasoning,
  streamingContent,
  streamingStatus,
  streamingCitations = [],
  streamError,
  onDismissError,
  activeTools = [],
  onSpeak,
  isListening,
  startListening,
  stopListening,
  voiceTranscript,
  selectedAgent,
  setSelectedAgent,
  language = 'en',
  isTemporaryChat = false,
  onForkMessage,
  chatDensity = 'standard',
  backdropStyle = 'orbital_brand',
}) => {
  const containerMaxWidth = chatDensity === 'wide' ? 'max-w-5xl' : 'max-w-3xl';
  const [input, setInput] = useState('');
  const [useRAG, setUseRAG] = useState(true);
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [canvasMode, setCanvasMode] = useState(false);
  const [imageMode, setImageMode] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '4:3' | '9:16'>('1:1');

  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [expandedReasoningIds, setExpandedReasoningIds] = useState<Record<string, boolean>>({});
  const [expandedCitationsIds, setExpandedCitationsIds] = useState<Record<string, boolean>>({});
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string; size: number } | null>(null);
  const [imageAttachments, setImageAttachments] = useState<ImageAttachmentInput[]>([]);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashIndex, setSlashIndex] = useState(0);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showDirectivesModal, setShowDirectivesModal] = useState(false);
  const [customDirectives, setCustomDirectives] = useState('');
  const [showScrollDown, setShowScrollDown] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const isEmpty = (!conversation || conversation.messages.length === 0) && !isStreaming;

  const uzL = language === 'uz_latn';
  const uzC = language === 'uz_cyrl';
  const ru = language === 'ru';

  const ui = {
    greeting: uzL
      ? 'Bugun sizga qanday yordam bera olaman?'
      : uzC
      ? 'Бугун сизга қандай ёрдам бера оламан?'
      : ru
      ? 'Чем я могу помочь вам сегодня?'
      : 'What can I help with?',
    listening: uzL
      ? 'Tinglanmoqda...'
      : uzC
      ? 'Тингланмоқда...'
      : ru
      ? 'Слушаю...'
      : 'Listening...',
    imagePlaceholder: uzL
      ? 'Qanday rasm yaratay? Tasvirni batafsil yozing...'
      : uzC
      ? 'Қандай расм яратай? Тасвирни батафсил ёзинг...'
      : ru
      ? 'Опишите изображение, которое нужно создать...'
      : 'Describe the image you want to create...',
    askPlaceholder: uzL
      ? 'Istalgan savolingizni yozing — fan, kod, biznes, tibbiyot, tarix, tarjima...'
      : uzC
      ? 'Исталган саволингизни ёзинг — фан, код, бизнес, тиббиёт, тарих, таржима...'
      : ru
      ? 'Задайте любой вопрос — наука, код, бизнес, медицина, право, перевод...'
      : 'Ask anything — science, coding, business, health, law, history, translation...',
    shortcuts: uzL ? 'Buyruqlar' : uzC ? 'Буйруқлар' : ru ? 'Команды' : 'Shortcuts',
    search: uzL ? 'Qidiruv' : uzC ? 'Қидирув' : ru ? 'Поиск' : 'Search',
    memory: uzL ? 'Xotira' : uzC ? 'Хотира' : ru ? 'Память' : 'Memory',
    image: uzL ? 'Rasm' : uzC ? 'Расм' : ru ? 'Картинка' : 'Image',
    canvas: uzL ? 'Kanvas' : uzC ? 'Канвас' : ru ? 'Холст' : 'Canvas',
    prompts: uzL ? 'Shablonlar' : uzC ? 'Шаблонлар' : ru ? 'Промпты' : 'Prompts',
    exportBtn: uzL ? 'Eksport' : uzC ? 'Экспорт' : ru ? 'Экспорт' : 'Export',
    sources: uzL ? 'Manbalar' : uzC ? 'Манбалар' : ru ? 'Источники' : 'Sources',
    thinking: uzL ? 'Fikrlash' : uzC ? 'Фикрлаш' : ru ? 'Мышление' : 'Thinking',
    thinkingStatus: uzL ? 'Oʻylanmoqda...' : uzC ? 'Ўйланмоқда...' : ru ? 'Думаю...' : 'Thinking...',
    failedTitle: uzL
      ? 'Javob olishda xatolik'
      : uzC
      ? 'Жавоб олишда хатолик'
      : ru
      ? 'Не удалось получить ответ'
      : 'Response failed',
    retry: uzL ? 'Qayta urinish' : uzC ? 'Қайта уриниш' : ru ? 'Повторить' : 'Retry',
    cancel: uzL ? 'Bekor qilish' : uzC ? 'Бекор қилиш' : ru ? 'Отмена' : 'Cancel',
    saveSend: uzL ? 'Saqlash va yuborish' : uzC ? 'Сақлаш ва юбориш' : ru ? 'Отправить' : 'Save & Send',
    copy: uzL ? 'Nusxalash' : uzC ? 'Нусхалаш' : ru ? 'Копировать' : 'Copy',
    edit: uzL ? 'Tahrirlash' : uzC ? 'Таҳрирлаш' : ru ? 'Изменить' : 'Edit',
    speak: uzL ? 'Ovozda oʻqish' : uzC ? 'Овозда ўқиш' : ru ? 'Озвучить' : 'Read aloud',
    regenerate: uzL ? 'Qayta yaratish' : uzC ? 'Қайта яратиш' : ru ? 'Обновить' : 'Regenerate',
    editCanvas: uzL ? 'Kanvasda ochish' : uzC ? 'Канвасда очиш' : ru ? 'Открыть в холсте' : 'Edit in Canvas',
    branchChat: uzL
      ? 'Shu yerdan yangi chat ochish'
      : uzC
      ? 'Шу ердан янги чат очиш'
      : ru
      ? 'Разветвить в новый чат'
      : 'Branch in new chat',
    tempBanner: uzL
      ? 'Vaqtinchalik chat faol — tarix va xotirada saqlanmaydi'
      : uzC
      ? 'Вақтинчалик чат фаол — тарих ва хотирада сақланмайди'
      : ru
      ? 'Временный чат активен — история и память не сохраняются'
      : 'Temporary chat active — not saved to history or memory',
    dropTitle: uzL
      ? 'Rasm, PDF yoki fayllarni shu yerga tashlang'
      : uzC
      ? 'Расм, PDF ёки файлларни шу ерга ташланг'
      : ru
      ? 'Перетащите изображения, PDF или файлы сюда'
      : 'Drop images, PDF or files here',
    disclaimer: uzL
      ? 'UmidjonAi xato qilishi mumkin. Muhim fakt va kodlarni tekshirib oling.'
      : uzC
      ? 'UmidjonAi хато қилиши мумкин. Муҳим факт ва кодларни текшириб олинг.'
      : ru
      ? 'UmidjonAi может допускать ошибки. Проверяйте важные факты и код.'
      : 'UmidjonAi can make mistakes. Verify important facts and code.',
    personaTitle: uzL
      ? 'Mutaxassis roli va koʻrsatmalar'
      : uzC
      ? 'Мутахассис роли ва кўрсатмалар'
      : ru
      ? 'Специализация и инструкции'
      : 'Assistant Persona & Session Directives',
    agentMode: uzL
      ? 'Mutaxassis rejimi'
      : uzC
      ? 'Мутахассис режими'
      : ru
      ? 'Режим специалиста'
      : 'Specialist Agent Mode',
    customLabel: uzL
      ? 'Maxsus sessiya koʻrsatmasi'
      : uzC
      ? 'Махсус сессия кўрсатмаси'
      : ru
      ? 'Персональные инструкции сессии'
      : 'Custom Session Instructions',
    customPlaceholder: uzL
      ? 'Masalan: Javoblarni qisqa, aniq misollar va jadval bilan ber...'
      : uzC
      ? 'Масалан: Жавобларни қисқа, аниқ мисоллар ва жадвал билан бер...'
      : ru
      ? 'Например: Отвечай кратко, с примерами кода и таблицами...'
      : 'e.g.: Reply concisely with concrete examples and structured tables...',
    reset: uzL ? 'Tiklash' : uzC ? 'Тиклаш' : ru ? 'Сброс' : 'Reset',
    done: uzL ? 'Tayyor' : uzC ? 'Тайёр' : ru ? 'Готово' : 'Done',
  };

  const agentLabels: Record<string, string> = {
    research: uzL ? 'Umumiy ekspert · Barcha sohalar' : uzC ? 'Умумий эксперт · Барча соҳалар' : ru ? 'Универсальный эксперт' : 'Universal Expert · All Domains',
    mentor: uzL ? 'Ustoz · 10 bosqichli oʻqitish' : uzC ? 'Устоз · 10 босқичли ўқитиш' : ru ? 'Наставник · 10 шагов' : 'Universal Knowledge Mentor (10-Step)',
    advisor: uzL ? 'Tahlil, Biznes va Huquq' : uzC ? 'Таҳлил, Бизнес ва Ҳуқуқ' : ru ? 'Стратегия, финансы и право' : 'Strategy, Finance & Legal Advisor',
    coding: uzL ? 'Dasturlash va Arxitektura' : uzC ? 'Дастурлаш ва Архитектура' : ru ? 'Код и архитектура' : 'Coding & System Architecture',
    mathematics: uzL ? 'Matematika va Fan' : uzC ? 'Математика ва Фан' : ru ? 'Математика и STEM' : 'Mathematics & STEM Proofs',
    writing: uzL ? 'Matn va Strategiya' : uzC ? 'Матн ва Стратегия' : ru ? 'Тексты и стратегия' : 'Writing & Executive Strategy',
    translation: uzL ? 'Tarjimon (UZ / EN / RU)' : uzC ? 'Таржимон (UZ / EN / RU)' : ru ? 'Переводчик (UZ / EN / RU)' : 'Polyglot Translator (UZ / EN / RU)',
    document_analysis: uzL ? 'Hujjatlar tahlili' : uzC ? 'Ҳужжатлар таҳлили' : ru ? 'Анализ документов' : 'Document & Contract Analysis',
    knowledge_search: uzL ? 'Ilmiy adabiyot qidiruvi' : uzC ? 'Илмий адабиёт қидируви' : ru ? 'Поиск литературы' : 'Academic Literature Search',
    data_analysis: uzL ? 'Maʼlumot tahlili va jadval' : uzC ? 'Маълумот таҳлили ва жадвал' : ru ? 'Аналитика данных' : 'Data Analytics & Tables',
    studio: uzL ? 'Rasmiy Studiya AI Yordamchisi' : uzC ? 'Расмий Студия AI Ёрдамчиси' : ru ? 'Официальный ИИ-помощник студии' : 'Official Studio Assistant (KB)',
  };

  const localizeStatus = (raw: string): string => {
    if (!raw) return ui.thinkingStatus;
    const low = raw.toLowerCase();
    if (low.includes('searching')) {
      return uzL ? 'Maʼlumot qidirilmoqda...' : uzC ? 'Маълумот қидирилмоқда...' : ru ? 'Поиск информации...' : raw;
    }
    if (low.includes('synthesizing')) {
      return uzL ? 'Javob tayyorlanmoqda...' : uzC ? 'Жавоб тайёрланмоқда...' : ru ? 'Синтез ответа...' : raw;
    }
    if (low.includes('thinking deeply')) {
      return uzL ? 'Chuqur tahlil qilinmoqda...' : uzC ? 'Чуқур таҳлил қилинмоқда...' : ru ? 'Глубокий анализ...' : raw;
    }
    if (low.includes('creating image')) {
      return uzL ? 'Rasm yaratilmoqda...' : uzC ? 'Расм яратилмоқда...' : ru ? 'Создание изображения...' : raw;
    }
    if (low.includes('retrying') || low.includes('switching')) {
      return uzL
        ? 'Barqaror serverga ulanilmoqda...'
        : uzC
        ? 'Барқарор серверга уланилмоқда...'
        : ru
        ? 'Переключение на свободный узел...'
        : 'Switching to responsive model...';
    }
    if (low.includes('generating response')) {
      return uzL ? 'Javob yozilmoqda...' : uzC ? 'Жавоб ёзилмоқда...' : ru ? 'Генерация ответа...' : raw;
    }
    return raw;
  };

  const localizeStreamError = (raw: string): string => {
    const low = (raw || '').toLowerCase();
    if (low.includes('503') || low.includes('high traffic') || low.includes('unavailable')) {
      return uzL
        ? 'AI serveri hozir vaqtinchalik yuqori yuklamada (503). Qayta urinib koʻring — tizim avtomatik zaxira tuguniga ulanadi.'
        : uzC
        ? 'AI сервери ҳозир вақтинчалик юқори юкламада (503). Қайта уриниб кўринг — тизим автоматик захира тугунига уланади.'
        : ru
        ? 'Сервер ИИ временно перегружен (503). Нажмите «Повторить» — сработает автоматическое переключение на свободный узел.'
        : raw;
    }
    if (low.includes('429') || low.includes('rate limit') || low.includes('quota')) {
      return uzL
        ? 'Soʻrovlar limiti vaqtincha toʻldi (429). Bir necha soniya kutib qayta urinib koʻring.'
        : uzC
        ? 'Сўровлар лимити вақтинча тўлди (429). Бир неча сония кутиб қайта уриниб кўринг.'
        : ru
        ? 'Превышен лимит запросов (429). Подождите несколько секунд и повторите попытку.'
        : raw;
    }
    if (low.includes('timed out') || low.includes('timeout')) {
      return uzL
        ? 'Serverdan javob kutish vaqti tugadi. Qayta urinib koʻring.'
        : uzC
        ? 'Сервердан жавоб кутиш вақти тугади. Қайта уриниб кўринг.'
        : ru
        ? 'Время ожидания ответа истекло. Попробуйте снова.'
        : raw;
    }
    if (low.includes('failed to fetch') || low.includes('network')) {
      return uzL
        ? 'Internet aloqasi uzildi. Ulanishni tekshirib qayta urinib koʻring.'
        : uzC
        ? 'Интернет алоқаси узилди. Уланишни текшириб қайта уриниб кўринг.'
        : ru
        ? 'Сбой сети. Проверьте подключение и попробуйте снова.'
        : raw;
    }
    return raw;
  };

  useEffect(() => {
    if (voiceTranscript) {
      setInput(voiceTranscript);
    }
  }, [voiceTranscript]);

  useEffect(() => {
    if (!showDirectivesModal && !lightboxImage && !showSlashMenu && !showExportMenu) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowDirectivesModal(false);
        setLightboxImage(null);
        setShowSlashMenu(false);
        setShowExportMenu(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [showDirectivesModal, lightboxImage, showSlashMenu, showExportMenu]);

  // Smooth auto-growing composer textarea up to 200px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const minHeight = isEmpty ? 76 : 48;
    const nextHeight = Math.min(200, Math.max(minHeight, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
  }, [input, isEmpty]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages, streamingContent, streamingReasoning]);

  useEffect(() => {
    const handleEscAndOutside = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSlashMenu(false);
        setShowExportMenu(false);
        setShowDirectivesModal(false);
        setLightboxImage(null);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    window.addEventListener('keydown', handleEscAndOutside);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleEscAndOutside);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInput(val);
    const shouldShow = val.startsWith('/') && !val.includes(' ');
    setShowSlashMenu(shouldShow);
    if (shouldShow) setSlashIndex(0);
  };

  const selectSlashCommand = (cmd: string, agent: string) => {
    if (cmd === '/image') {
      setImageMode(true);
      setInput('');
    } else {
      setSelectedAgent(agent);
      setInput(cmd + ' ');
    }
    setShowSlashMenu(false);
    setSlashIndex(0);
    textareaRef.current?.focus();
  };

  const processFile = (file: File) => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (file.type.startsWith('image/') || isPdf) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        if (!dataUrl) return;
        const base64 = dataUrl.split(',')[1] || '';
        setImageAttachments((prev) => [
          ...prev.slice(0, 3),
          {
            name: file.name,
            mimeType: isPdf ? 'application/pdf' : file.type,
            size: file.size,
            data: base64,
            previewUrl: isPdf ? '' : dataUrl,
          },
        ]);
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const content = ev.target?.result as string;
        setAttachedFile({
          name: file.name,
          content: content || '',
          size: file.size,
        });
      };
      reader.readAsText(file);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(processFile);
    e.target.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          processFile(file);
        }
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer?.files;
    if (files) {
      Array.from(files).forEach(processFile);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!input.trim() && !attachedFile && imageAttachments.length === 0) || isStreaming) return;
    const text = input.trim();
    const currentFile = attachedFile ? { name: attachedFile.name, content: attachedFile.content } : undefined;
    const currentImages = imageAttachments.length > 0 ? [...imageAttachments] : undefined;

    setInput('');
    setAttachedFile(null);
    setImageAttachments([]);
    setShowSlashMenu(false);
    if (isListening) stopListening();

    onSendMessage(text, useRAG, useWebSearch, selectedAgent, currentFile, {
      customInstructions: customDirectives.trim() || undefined,
      canvasMode,
      imageMode,
      aspectRatio,
      imageAttachments: currentImages,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSlashMenu && filteredSlashCommands.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex((prev) => (prev + 1) % filteredSlashCommands.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex((prev) => (prev - 1 + filteredSlashCommands.length) % filteredSlashCommands.length);
        return;
      }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey)) {
        const safeIdx = Math.min(slashIndex, filteredSlashCommands.length - 1);
        const activeCmd = filteredSlashCommands[safeIdx];
        if (activeCmd) {
          e.preventDefault();
          selectSlashCommand(activeCmd.cmd, activeCmd.agent);
          return;
        }
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowSlashMenu(false);
        return;
      }
    }

    if (e.key === 'ArrowUp' && !input && !isStreaming && onEditMessage && conversation?.messages.length) {
      const lastUserMsg = [...conversation.messages].reverse().find((m) => m.role === 'user');
      if (lastUserMsg) {
        e.preventDefault();
        setEditingMsgId(lastUserMsg.id);
        setEditContent(lastUserMsg.content);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const toggleReasoning = (id: string) => {
    setExpandedReasoningIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCitations = (id: string) => {
    setExpandedCitationsIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const saveEdit = (id: string) => {
    if (onEditMessage && editContent.trim()) {
      onEditMessage(id, editContent.trim());
    }
    setEditingMsgId(null);
  };

  const exportChatAsMarkdown = () => {
    if (!conversation) return;
    const md = conversation.messages
      .map(
        (m) =>
          `### ${m.role === 'user' ? 'User' : 'UmidjonAi'}\n\n${m.content}\n\n${
            m.reasoning ? `> **Reasoning:** ${m.reasoning}\n\n` : ''
          }---`
      )
      .join('\n\n');
    const blob = new Blob([`# ${conversation.title}\n\n${md}`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${conversation.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const exportChatAsJson = () => {
    if (!conversation) return;
    const blob = new Blob([JSON.stringify(conversation, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${conversation.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const placeholderText = isListening
    ? ui.listening
    : imageMode
    ? ui.imagePlaceholder
    : ui.askPlaceholder;

  const slashCommands = [
    {
      cmd: '/teach',
      label: uzL
        ? '10 bosqichli chuqur oʻqitish (Ustoz)'
        : uzC
        ? '10 босқичли чуқур ўқитиш (Устоз)'
        : ru
        ? 'Пошаговое обучение по 10 пунктам'
        : '10-Step Structured Topic Mastery',
      agent: 'mentor',
    },
    {
      cmd: '/analyze',
      label: uzL
        ? 'Tahlil, solishtirish va qaror rejasi'
        : uzC
        ? 'Таҳлил, солиштириш ва қарор режаси'
        : ru
        ? 'Анализ, сравнение и план действий'
        : 'Pros/Cons Comparison & Action Plan',
      agent: 'advisor',
    },
    {
      cmd: '/studio',
      label: uzL
        ? 'Rasmiy Studiya yordamchisi (Maʼlumotlar bazasi)'
        : uzC
        ? 'Расмий Студия ёрдамчиси (Маълумотлар базаси)'
        : ru
        ? 'Официальный ассистент студии (по базе)'
        : 'Official Studio Assistant (Database-First)',
      agent: 'studio',
    },
    {
      cmd: '/image',
      label: uzL
        ? 'AI rasm yoki illyustratsiya yaratish'
        : uzC
        ? 'AI расм ёки иллюстрация яратиш'
        : ru
        ? 'Создать изображение или иллюстрацию'
        : 'Create AI Image or Illustration',
      agent: selectedAgent,
    },
    {
      cmd: '/research',
      label: uzL
        ? 'Ilmiy tadqiqot va sintez'
        : uzC
        ? 'Илмий тадқиқот ва синтез'
        : ru
        ? 'Научный поиск и синтез'
        : 'Academic Research & Synthesis',
      agent: 'research',
    },
    {
      cmd: '/code',
      label: uzL
        ? 'Arxitektura va dasturlash'
        : uzC
        ? 'Архитектура ва дастурлаш'
        : ru
        ? 'Архитектура и код'
        : 'Architecture & Full-Stack Code',
      agent: 'coding',
    },
    {
      cmd: '/math',
      label: uzL
        ? 'Matematik yechim va isbotlar'
        : uzC
        ? 'Математик ечим ва исботлар'
        : ru
        ? 'Математический разбор'
        : 'Mathematical Derivation & Proof',
      agent: 'mathematics',
    },
    {
      cmd: '/translate',
      label: uzL
        ? 'Professional tarjima (UZ / EN / RU)'
        : uzC
        ? 'Профессионал таржима (UZ / EN / RU)'
        : ru
        ? 'Профессиональный перевод'
        : 'Polyglot Translation (UZ / EN / RU)',
      agent: 'translation',
    },
    {
      cmd: '/table',
      label: uzL
        ? 'Maʼlumot jadvali va grafik'
        : uzC
        ? 'Маълумот жадвали ва график'
        : ru
        ? 'Таблицы и графики'
        : 'Data Extraction & Charts',
      agent: 'data_analysis',
    },
    {
      cmd: '/summary',
      label: uzL
        ? 'Qisqa tahliliy xulosa'
        : uzC
        ? 'Қисқа таҳлилий хулоса'
        : ru
        ? 'Краткая сводка'
        : 'Executive Summary & Brief',
      agent: 'writing',
    },
  ];

  const slashQuery = input.startsWith('/') ? input.slice(1).toLowerCase() : '';
  const filteredSlashCommands = slashQuery
    ? slashCommands.filter((item) => item.cmd.slice(1).toLowerCase().includes(slashQuery) || item.label.toLowerCase().includes(slashQuery))
    : slashCommands;

  const renderComposer = (centered: boolean) => (
    <form
      onSubmit={handleSubmit}
      className={`w-full relative ${containerMaxWidth} mx-auto`}
    >
      {/* Slash Commands Menu */}
      {showSlashMenu && filteredSlashCommands.length > 0 && (
        <div
          className={`animate-umidjon-modal-enter absolute ${
            centered ? 'top-full mt-2' : 'bottom-full mb-2'
          } left-0 w-84 max-w-[calc(100vw-2rem)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xl p-1.5 z-30 space-y-0.5`}
        >
          <div className="flex items-center justify-between gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <Command className="w-3 h-3" />
              <span>{ui.shortcuts}</span>
            </span>
            <span className="font-mono text-[10px] opacity-75">↑↓ ↵</span>
          </div>
          {filteredSlashCommands.map((item, idx) => {
            const isActive = idx === slashIndex;
            return (
              <button
                key={item.cmd}
                type="button"
                onMouseEnter={() => setSlashIndex(idx)}
                onClick={() => selectSlashCommand(item.cmd, item.agent)}
                className={`w-full text-left px-2.5 py-1.5 rounded-xl flex items-center justify-between text-xs transition-colors ${
                  isActive
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <span className={`font-mono font-semibold shrink-0 ${isActive ? '' : 'text-[var(--text-primary)]'}`}>
                  {item.cmd}
                </span>
                <span className={`text-[11px] truncate ml-2 ${isActive ? 'opacity-85' : 'text-[var(--text-muted)]'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Attachments Previews */}
      {(attachedFile || imageAttachments.length > 0) && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {imageAttachments.map((img, i) =>
            img.mimeType === 'application/pdf' ? (
              <div
                key={i}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
              >
                <FileText className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <span className="font-medium truncate max-w-[180px]">{img.name}</span>
                <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                  PDF · {Math.max(1, Math.round(img.size / 1024))} KB
                </span>
                <button
                  type="button"
                  onClick={() => setImageAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                  className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  title="Remove PDF"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                key={i}
                className="relative group rounded-xl overflow-hidden border border-[var(--border-subtle)] w-16 h-16 bg-[var(--bg-surface)]"
              >
                <img
                  src={img.previewUrl}
                  alt={img.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-black/70 text-white opacity-90 hover:opacity-100"
                  title="Remove image"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )
          )}

          {attachedFile && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
              <FileText className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span className="font-medium truncate max-w-[180px]">{attachedFile.name}</span>
              <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                {Math.max(1, Math.round(attachedFile.size / 1024))} KB
              </span>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="ui-composer-shell bg-[var(--bg-composer)]/90 backdrop-blur-md border border-[var(--border-subtle)] focus-within:border-[var(--accent)]/60 shadow-lg transition-colors">
        {selectedAgent !== 'research' && (
          <div className="px-4 pt-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              <Bot className="w-3.5 h-3.5" />
              <span>{agentLabels[selectedAgent] || selectedAgent}</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedAgent('research')}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 rounded transition-colors"
              title={ui.reset}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={placeholderText}
          rows={centered ? 3 : 2}
          className="w-full bg-transparent text-[15px] leading-relaxed text-[var(--text-primary)] placeholder-[var(--text-muted)] px-5 pt-3.5 pb-2 resize-none focus:outline-none overflow-y-auto"
        />

        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileUpload}
          className="hidden"
          accept="image/*,.pdf,.txt,.csv,.json,.md,.js,.ts,.tsx,.jsx,.py,.sql,.html,.css"
        />

        {/* Composer Toolbar */}
        <div className="px-3 pb-2.5 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
              title="Attach image or file"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setUseWebSearch(!useWebSearch)}
              className={`flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                useWebSearch
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title={ui.search}
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.search}</span>
            </button>

            <button
              type="button"
              onClick={() => setUseRAG(!useRAG)}
              className={`flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                useRAG
                  ? 'bg-black/10 dark:bg-white/15 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title={ui.memory}
            >
              <Brain className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.memory}</span>
            </button>

            <button
              type="button"
              onClick={() => setImageMode(!imageMode)}
              className={`flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                imageMode
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title={ui.image}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.image}</span>
            </button>

            {imageMode && (
              <select
                aria-label="Image aspect ratio"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as any)}
                className="h-8 px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-primary)] focus:outline-none cursor-pointer shrink-0 tabular-nums"
              >
                <option value="1:1">1:1</option>
                <option value="16:9">16:9</option>
                <option value="4:3">4:3</option>
                <option value="9:16">9:16</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => setCanvasMode(!canvasMode)}
              className={`flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                canvasMode
                  ? 'bg-black/10 dark:bg-white/15 text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title={ui.canvas}
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.canvas}</span>
            </button>

            {onOpenPromptLibrary && (
              <button
                type="button"
                onClick={onOpenPromptLibrary}
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                title={ui.prompts}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{ui.prompts}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowDirectivesModal(true)}
              className={`p-2 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                customDirectives.trim() || selectedAgent !== 'research'
                  ? 'text-[var(--text-primary)] bg-black/10 dark:bg-white/15'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title={ui.personaTitle}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className={`p-2 rounded-xl transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                isListening
                  ? 'bg-red-600 text-white'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
              title={isListening ? 'Stop voice input' : 'Voice input'}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {isStreaming && onStopGeneration ? (
              <button
                type="button"
                onClick={onStopGeneration}
                className="w-8 h-8 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center hover:opacity-85 transition-opacity shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                title="Stop generating"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && !attachedFile && imageAttachments.length === 0}
                className="w-8 h-8 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-opacity shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                title="Send message"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );

  return (
    <div
      className="flex-1 flex flex-col h-full ui-canvas-ambient text-[var(--text-primary)] overflow-hidden relative"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      {/* Animated Dimmed Background Design & Rotating UmidjonAi Watermark */}
      <BackgroundStage style={backdropStyle} />
      {/* Drag-and-Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--accent)] rounded-2xl px-8 py-6 text-center shadow-2xl">
            <ImageIcon className="w-8 h-8 mx-auto mb-2 text-[var(--accent)]" />
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {ui.dropTitle}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              PDF, PNG, JPG, WEBP, CSV, JSON, Code, Markdown
            </p>
          </div>
        </div>
      )}

      {/* Subtle Floating Top-Right Export Menu when conversation has messages */}
      {!isEmpty && conversation && conversation.messages.length > 0 && (
        <div className="absolute top-3 right-4 z-20" ref={exportMenuRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowExportMenu((prev) => !prev)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)]/90 backdrop-blur-xs border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
              title={ui.exportBtn}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{ui.exportBtn}</span>
            </button>

            {showExportMenu && (
              <div className="animate-umidjon-modal-enter absolute right-0 mt-1 w-40 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl py-1 z-40 text-xs">
                <button
                  type="button"
                  onClick={exportChatAsMarkdown}
                  className="w-full text-left px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-primary)]"
                >
                  Markdown (.md)
                </button>
                <button
                  type="button"
                  onClick={exportChatAsJson}
                  className="w-full text-left px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-primary)]"
                >
                  JSON (.json)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Temporary Chat Active Banner */}
      {isTemporaryChat && (
        <div className="relative z-10 px-4 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-center gap-2 text-xs text-[var(--text-muted)] shrink-0">
          <MessageSquareDashed className="w-3.5 h-3.5 shrink-0" />
          <span>{ui.tempBanner}</span>
        </div>
      )}

      {/* Empty Centered Professional Workspace Start Screen */}
      {isEmpty ? (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8 overflow-y-auto">
          <div className={`w-full ${containerMaxWidth} space-y-6 animate-umidjon-enter`}>
            <div className="text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-center mx-auto shadow-xs">
                <svg viewBox="0 0 32 32" className="w-6 h-6 text-[var(--accent)]" fill="none">
                  <circle cx="16" cy="16" r="11" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.55" />
                  <circle cx="16" cy="16" r="5" stroke="currentColor" strokeWidth="1.75" />
                  <circle cx="24" cy="9" r="2" fill="currentColor" />
                </svg>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="font-medium text-[var(--text-primary)]">UmidjonAi</span>
                <span aria-hidden="true">·</span>
                <span>
                  {uzL
                    ? 'Universal bilim va jonli qidiruv'
                    : uzC
                    ? 'Универсал билим ва жонли қидирув'
                    : ru
                    ? 'Универсальные знания и поиск'
                    : 'Universal Q&A & Live Web'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {uzL
                    ? 'Tasvir, Kod va Tahlil'
                    : uzC
                    ? 'Тасвир, Код ва Таҳлил'
                    : ru
                    ? 'Изображения, Код и Анализ'
                    : 'Vision, Code & Strategy'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)] text-balance max-w-2xl mx-auto">
                {ui.greeting}
              </h1>
            </div>

            {/* Interactive Quick Specialist Mode Selector */}
            <div
              role="radiogroup"
              aria-label={ui.agentMode}
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              {[
                {
                  id: 'research',
                  label: uzL ? 'Universal' : uzC ? 'Универсал' : ru ? 'Универсал' : 'Universal',
                },
                {
                  id: 'mentor',
                  label: uzL ? 'Ustoz (10 qadam)' : uzC ? 'Устоз (10 қадам)' : ru ? 'Наставник' : 'Tutor (10-Step)',
                },
                {
                  id: 'coding',
                  label: uzL ? 'Dasturlash' : uzC ? 'Дастурлаш' : ru ? 'Код и ИТ' : 'Coding & IT',
                },
                {
                  id: 'advisor',
                  label: uzL ? 'Biznes va Huquq' : uzC ? 'Бизнес ва Ҳуқуқ' : ru ? 'Бизнес и право' : 'Business & Law',
                },
                {
                  id: 'translation',
                  label: uzL ? 'Tarjimon' : uzC ? 'Таржимон' : ru ? 'Перевод' : 'Translate',
                },
                {
                  id: 'studio',
                  label: uzL ? 'Studiya KB' : uzC ? 'Студия КБ' : ru ? 'База студии' : 'Studio KB',
                },
              ].map((mode) => {
                const isSelected = selectedAgent === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedAgent(mode.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent shadow-xs'
                        : 'bg-[var(--bg-surface)]/80 text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/40'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {renderComposer(true)}

            {/* Quick Workflow Starters (Single-elevation crisp cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
              {[
                {
                  id: 'research',
                  icon: Globe,
                  title: uzL
                    ? 'Faktlar va Jonli Qidiruv'
                    : uzC
                    ? 'Фактлар ва Жонли Қидирув'
                    : ru
                    ? 'Факты и живой поиск'
                    : 'Live Facts & Global Web',
                  desc: uzL
                    ? 'Valyuta, ob-havo, fan, tibbiyot va tarix'
                    : uzC
                    ? 'Валюта, об-ҳаво, фан, тиббиёт ва тарих'
                    : ru
                    ? 'Курсы, погода, наука, медицина и история'
                    : 'Rates, weather, science, health & history',
                  onClick: () => {
                    const q = uzL
                      ? 'Bugungi AQSH dollari kursi va Toshkent ob-havosi hamda Oʻzbekiston iqtisodiyotining asosiy koʻrsatkichlari haqida aniq maʼlumot ber.'
                      : uzC
                      ? 'Бугунги АҚШ доллари курси ва Тошкент об-ҳавоси ҳамда Ўзбекистон иқтисодиётининг асосий кўрсаткичлари ҳақида аниқ маълумот бер.'
                      : ru
                      ? 'Дай актуальный курс доллара, погоду в Ташкенте и ключевые факты об экономике Узбекистана.'
                      : 'Give me the latest USD/UZS exchange rate, Tashkent weather, and key verified economic facts.';
                    setSelectedAgent('research');
                    onSendMessage(q, useRAG, true, 'research');
                  },
                },
                {
                  id: 'code',
                  icon: Code2,
                  title: uzL
                    ? 'Kod va Arxitektura'
                    : uzC
                    ? 'Код ва Архитектура'
                    : ru
                    ? 'Код и архитектура'
                    : 'Code & Systems',
                  desc: uzL
                    ? 'TypeScript, Python, API va optimizatsiya'
                    : uzC
                    ? 'TypeScript, Python, API ва оптимизация'
                    : ru
                    ? 'TypeScript, Python, API и оптимизация'
                    : 'Full-stack TypeScript, APIs & audits',
                  onClick: () => {
                    const q = uzL
                      ? 'Yuqori yuklamali REST API uchun xavfsiz rate-limiter va kesh arxitekturasini TypeScript’da yozib ber.'
                      : uzC
                      ? 'Юқори юкламали REST API учун хавфсиз rate-limiter ва кеш архитектурасини TypeScript’да ёзиб бер.'
                      : ru
                      ? 'Напиши надёжную архитектуру rate-limiter и кэша для высоконагруженного REST API на TypeScript.'
                      : 'Design a production-grade TypeScript rate-limiter and caching layer for a high-throughput API.';
                    setSelectedAgent('coding');
                    onSendMessage(q, useRAG, useWebSearch, 'coding');
                  },
                },
                {
                  id: 'image',
                  icon: ImageIcon,
                  title: uzL
                    ? 'Rasm Studiyasi'
                    : uzC
                    ? 'Расм Студияси'
                    : ru
                    ? 'Генерация фото'
                    : 'Image Studio',
                  desc: uzL
                    ? 'Istalgan tasvir va dizaynni yaratish'
                    : uzC
                    ? 'Исталган тасвир ва дизайнни яратиш'
                    : ru
                    ? 'Создать иллюстрацию или концепт-арт'
                    : 'Create bespoke visuals & artwork',
                  onClick: () => {
                    setImageMode(true);
                    setInput(
                      uzL
                        ? 'Kelajakdagi zamonaviy Toshkent arxitekturasi, quyosh botishi nuri, minimalist fotografiya'
                        : uzC
                        ? 'Келажакдаги замонавий Тошкент архитектураси, қуёш ботиши нури, минималист фотография'
                        : ru
                        ? 'Современная футуристичная архитектура Ташкента на закате, минималистичное фото'
                        : 'Minimalist futuristic Samarkand skyline at golden hour, architectural photography'
                    );
                    setTimeout(() => textareaRef.current?.focus(), 40);
                  },
                },
                {
                  id: 'strategy',
                  icon: Sparkles,
                  title: uzL
                    ? 'Tahlil va Reja'
                    : uzC
                    ? 'Таҳлил ва Режа'
                    : ru
                    ? 'Стратегия и разбор'
                    : 'Executive Brief',
                  desc: uzL
                    ? '10 bosqichli reja, qiyosiy jadval va xulosa'
                    : uzC
                    ? '10 босқичли режа, қиёсий жадвал ва хулоса'
                    : ru
                    ? 'Пошаговый план, таблицы и выводы'
                    : 'Structured roadmaps & decision matrices',
                  onClick: () => {
                    const q = uzL
                      ? 'Yangi IT startapni 90 kunda ishga tushirish va bozorga chiqarish boʻyicha aniq amaliy reja va jadval tuzib ber.'
                      : uzC
                      ? 'Янги IT стартапни 90 кунда ишга тушириш ва бозорга чиқариш бўйича аниқ амалий режа ва жадвал тузиб бер.'
                      : ru
                      ? 'Составь пошаговый 90-дневный план запуска и вывода нового технологического продукта на рынок.'
                      : 'Build a structured 90-day launch roadmap and risk matrix for a new software product.';
                    setSelectedAgent('advisor');
                    onSendMessage(q, useRAG, useWebSearch, 'advisor');
                  },
                },
              ].map((card, cardIdx) => {
                const CardIcon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={card.onClick}
                    style={{ animationDelay: `${cardIdx * 45}ms` }}
                    className="animate-umidjon-enter ui-card-shell ui-card-interactive text-left p-3.5 bg-[var(--bg-surface)]/85 border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 hover:-translate-y-0.5 transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                          <CardIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                        </div>
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {card.title}
                        </span>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] leading-snug line-clamp-2">
                      {card.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)] pt-1">
              <span>
                <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[10px]">
                  Enter
                </kbd>{' '}
                {uzL ? 'Yuborish' : uzC ? 'Юбориш' : ru ? 'Отправить' : 'Send'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[10px]">
                  /
                </kbd>{' '}
                {ui.shortcuts}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[10px]">
                  Ctrl+K
                </kbd>{' '}
                {uzL ? 'Tezkor oʻtish' : uzC ? 'Тезкор ўтиш' : ru ? 'Быстрый переход' : 'Quick jump'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[10px]">
                  Ctrl+B
                </kbd>{' '}
                {uzL ? 'Panel' : uzC ? 'Панел' : ru ? 'Панель' : 'Sidebar'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[10px]">
                  Ctrl+Shift+O
                </kbd>{' '}
                {uzL ? 'Yangi chat' : uzC ? 'Янги чат' : ru ? 'Новый чат' : 'New chat'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Active Messages Scroll Area */}
          <div
            ref={messagesContainerRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
              setShowScrollDown(distFromBottom > 140);
            }}
            className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6"
          >
            {conversation?.messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLastAssistant = !isUser && idx === conversation.messages.length - 1;
              const isReasoningOpen = !!expandedReasoningIds[msg.id];
              const isEditing = editingMsgId === msg.id;

              if (isUser) {
                return (
                  <div key={msg.id} className={`${containerMaxWidth} mx-auto flex flex-col items-end group animate-umidjon-enter`}>
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap justify-end gap-2 mb-2">
                        {msg.attachments.map((att, aIdx) =>
                          att.mimeType === 'application/pdf' || !att.previewUrl ? (
                            <div
                              key={aIdx}
                              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                            >
                              <FileText className="w-3.5 h-3.5 text-red-500 shrink-0" />
                              <span className="font-medium truncate max-w-[200px]">{att.name}</span>
                              {att.size && (
                                <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                                  PDF · {Math.max(1, Math.round(att.size / 1024))} KB
                                </span>
                              )}
                            </div>
                          ) : (
                            <button
                              key={aIdx}
                              type="button"
                              onClick={() => setLightboxImage(att.previewUrl!)}
                              className="rounded-xl overflow-hidden border border-[var(--border-subtle)] max-w-[200px] max-h-[200px]"
                            >
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          )
                        )}
                      </div>
                    )}

                    {isEditing ? (
                      <div className="w-full max-w-xl space-y-2 bg-[var(--bg-surface)] p-3 rounded-2xl border border-[var(--border-subtle)]">
                        <textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          rows={3}
                          className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl p-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMsgId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                          >
                            {ui.cancel}
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(msg.id)}
                            className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium whitespace-nowrap shrink-0"
                          >
                            {ui.saveSend}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="max-w-[82%] sm:max-w-[75%] rounded-3xl px-5 py-3 bg-[var(--bg-bubble)] text-[var(--text-primary)] text-[15px] leading-relaxed whitespace-pre-wrap select-text">
                          {msg.content}
                        </div>
                        <div className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 flex items-center gap-1 mt-1 pr-1 transition-opacity">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(msg.content, msg.id)}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                            title={ui.copy}
                          >
                            {copiedMsgId === msg.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {onEditMessage && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsgId(msg.id);
                                setEditContent(msg.content);
                              }}
                              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                              title={ui.edit}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              }

              const isCitationsOpen = !!expandedCitationsIds[msg.id];

              // Assistant Message (Clean Direct Answer)
              return (
                <div key={msg.id} className={`${containerMaxWidth} mx-auto w-full flex gap-3.5 items-start animate-umidjon-enter`}>
                  <div className="w-7 h-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-center shrink-0 mt-0.5 font-display text-[11px] font-bold text-[var(--text-primary)]">
                    U
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Main Response Markdown */}
                    <MarkdownRenderer
                      content={msg.content}
                      onOpenInCodeLab={onOpenInCodeLab}
                      onOpenArtifact={onOpenArtifact}
                    />

                    {/* Subtle Action Row */}
                    <div className="mt-2.5 pt-1 flex flex-wrap items-center justify-between gap-2 text-[var(--text-muted)]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => copyToClipboard(msg.content, msg.id)}
                          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] transition-colors"
                          title={ui.copy}
                        >
                          {copiedMsgId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSpeak(msg.content)}
                          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] transition-colors"
                          title={ui.speak}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>

                        {isLastAssistant && onRegenerate && (
                          <button
                            type="button"
                            onClick={onRegenerate}
                            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] transition-colors"
                            title={ui.regenerate}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {onOpenArtifact && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenArtifact({
                                title: 'Response Canvas',
                                content: msg.content,
                                language: 'markdown',
                              })
                            }
                            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] transition-colors"
                            title={ui.editCanvas}
                          >
                            <Columns className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {!isTemporaryChat && onForkMessage && (
                          <button
                            type="button"
                            onClick={() => onForkMessage(msg.id)}
                            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-[var(--text-primary)] transition-colors"
                            title={ui.branchChat}
                          >
                            <GitFork className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {msg.citations && msg.citations.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleCitations(msg.id)}
                            className="ml-1 inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 tabular-nums"
                          >
                            <Globe className="w-3 h-3" />
                            <span>
                              {ui.sources} ({msg.citations.length})
                            </span>
                          </button>
                        )}

                        {msg.reasoning && (
                          <button
                            type="button"
                            onClick={() => toggleReasoning(msg.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 tabular-nums"
                          >
                            <Brain className="w-3 h-3" />
                            <span>
                              {msg.thinkingTimeMs
                                ? `${(msg.thinkingTimeMs / 1000).toFixed(1)}s`
                                : ui.thinking}
                            </span>
                          </button>
                        )}
                      </div>

                      <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                        {new Date(msg.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    {/* Optional Expanded Sources */}
                    {isCitationsOpen && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3">
                        <CitationsStrip citations={msg.citations} sourcesLabel={ui.sources} />
                      </div>
                    )}

                    {/* Optional Expanded Reasoning */}
                    {isReasoningOpen && msg.reasoning && (
                      <div className="mt-2 p-3 ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-muted)] leading-relaxed whitespace-pre-line font-mono">
                        {msg.reasoning}
                      </div>
                    )}

                    {/* Follow-up Question Prompts */}
                    {isLastAssistant && !isStreaming && msg.followups && msg.followups.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)]/70 flex flex-wrap gap-1.5">
                        {msg.followups.slice(0, 3).map((q, qIdx) => (
                          <button
                            key={qIdx}
                            type="button"
                            onClick={() => onSendMessage(q, useRAG, useWebSearch, selectedAgent)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 hover:border-[var(--accent)]/60 text-xs text-[var(--text-primary)] transition-colors text-left"
                          >
                            <span className="line-clamp-1">{q}</span>
                            <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Live Streaming Assistant Response */}
            {isStreaming && (
              <div className={`${containerMaxWidth} mx-auto w-full flex gap-3.5 items-start animate-umidjon-enter`}>
                <div className="w-7 h-7 rounded-lg border border-[var(--accent)]/60 ring-2 ring-[var(--accent)]/20 bg-[var(--bg-surface)] flex items-center justify-center shrink-0 mt-0.5 font-display text-[11px] font-bold text-[var(--text-primary)]">
                  U
                </div>

                <div className="flex-1 min-w-0 space-y-2.5">
                  {streamingCitations.length > 0 && (
                    <CitationsStrip citations={streamingCitations} sourcesLabel={ui.sources} />
                  )}

                  {!streamingContent ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] py-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-[var(--accent)]" />
                        <span>{localizeStatus(streamingStatus)}</span>
                        {activeTools.length > 0 && (
                          <span className="text-[11px] font-mono opacity-80">
                            · {activeTools[activeTools.length - 1]}
                          </span>
                        )}
                      </div>
                      {streamingReasoning && (
                        <div className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] text-[var(--text-muted)] leading-relaxed whitespace-pre-line font-mono max-h-40 overflow-y-auto">
                          {streamingReasoning}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <MarkdownRenderer
                        content={streamingContent}
                        onOpenInCodeLab={onOpenInCodeLab}
                        onOpenArtifact={onOpenArtifact}
                      />
                      <div className="flex items-center gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
                        <Loader2 className="w-3 h-3 animate-spin text-[var(--accent)] shrink-0" />
                        <span>{localizeStatus(streamingStatus)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Inline Stream Error Banner */}
            {streamError && !isStreaming && (
              <div className={`${containerMaxWidth} mx-auto w-full p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 flex items-start justify-between gap-3 text-xs text-red-800 dark:text-red-200 animate-umidjon-enter`}>
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{ui.failedTitle}</p>
                    <p className="mt-0.5 opacity-90 leading-relaxed">{localizeStreamError(streamError)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onRegenerate && (
                    <button
                      type="button"
                      onClick={onRegenerate}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-medium hover:bg-red-500 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                    >
                      {ui.retry}
                    </button>
                  )}
                  {onDismissError && (
                    <button
                      type="button"
                      onClick={onDismissError}
                      className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Docked Composer + Floating Scroll-to-Bottom Button */}
          <div className="relative z-10 px-4 sm:px-6 pb-4 pt-2 bg-transparent shrink-0">
            {showScrollDown && (
              <button
                type="button"
                onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="absolute -top-10 left-1/2 -translate-x-1/2 w-8 h-8 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] shadow-lg flex items-center justify-center hover:border-[var(--accent)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                title={uzL ? 'Pastga tushish' : uzC ? 'Пастга тушиш' : ru ? 'Вниз' : 'Scroll to bottom'}
                aria-label="Scroll to bottom"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            )}
            {renderComposer(false)}
            <p className="text-center text-[11px] text-[var(--text-muted)] mt-2">
              {ui.disclaimer}
            </p>
          </div>
        </>
      )}

      {/* Specialist Persona & Custom Directives Modal */}
      {showDirectivesModal && (
        <div
          onClick={() => setShowDirectivesModal(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-umidjon-modal-enter w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 shadow-2xl space-y-4 text-[var(--text-primary)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4" />
                <h3 className="font-display text-sm font-semibold">
                  {ui.personaTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectivesModal(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">
                {ui.agentMode}
              </label>
              <select
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
                className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl p-2.5 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                {Object.entries(agentLabels).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">
                {ui.customLabel}
              </label>
              <textarea
                rows={4}
                value={customDirectives}
                onChange={(e) => setCustomDirectives(e.target.value)}
                placeholder={ui.customPlaceholder}
                className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setSelectedAgent('research');
                  setCustomDirectives('');
                }}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
              >
                {ui.reset}
              </button>
              <button
                type="button"
                onClick={() => setShowDirectivesModal(false)}
                className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium whitespace-nowrap shrink-0"
              >
                {ui.done}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Attachment preview"
            onClick={(e) => e.stopPropagation()}
            referrerPolicy="no-referrer"
            className="animate-umidjon-modal-enter max-w-full max-h-[90vh] rounded-xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
};
