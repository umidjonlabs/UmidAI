import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  MessageSquare,
  Globe,
  Bot,
  BookOpen,
  Brain,
  Code2,
  Database,
  SquarePen,
  Sun,
  Moon,
  Palette,
  Settings,
  Zap,
  Sparkles,
  Gauge,
  X,
  CornerDownLeft,
  PanelLeft,
} from 'lucide-react';
import { Conversation } from '../types';
import { ReasoningMode } from './Header';

type ViewType = 'chat' | 'research' | 'agent' | 'knowledge' | 'memory' | 'code' | 'database';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: string;
  theme: 'dark' | 'light';
  conversations: Conversation[];
  onSelectView: (view: ViewType) => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onToggleTheme: () => void;
  onOpenSettings: (tab: 'model' | 'language') => void;
  onChangeReasoningMode: (mode: ReasoningMode) => void;
  onOpenPromptLibrary: () => void;
  onToggleSidebar?: () => void;
}

interface PaletteItem {
  id: string;
  section: string;
  label: string;
  hint?: string;
  icon: React.FC<{ className?: string }>;
  action: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  language = 'en',
  theme,
  conversations,
  onSelectView,
  onSelectConversation,
  onNewChat,
  onToggleTheme,
  onOpenSettings,
  onChangeReasoningMode,
  onOpenPromptLibrary,
  onToggleSidebar,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const uzL = language === 'uz_latn';
  const uzC = language === 'uz_cyrl';
  const ru = language === 'ru';

  const t = {
    placeholder: uzL
      ? 'Boʻlim, suhbat yoki buyruq qidiring...'
      : uzC
      ? 'Бўлим, суҳбат ёки буйруқ қидиринг...'
      : ru
      ? 'Поиск разделов, чатов или команд...'
      : 'Jump to workspace, chat, or command...',
    actionsSec: uzL ? 'Tezkor amallar' : uzC ? 'Тезкор амаллар' : ru ? 'Быстрые действия' : 'Quick Actions',
    viewsSec: uzL ? 'Ish maydonlari' : uzC ? 'Иш майдонлари' : ru ? 'Рабочие разделы' : 'Workspace Studios',
    modesSec: uzL ? 'AI tezlik rejimi' : uzC ? 'AI тезлик режими' : ru ? 'Режим скорости ИИ' : 'Model Speed Mode',
    chatsSec: uzL ? 'Soʻnggi suhbatlar' : uzC ? 'Сўнгги суҳбатлар' : ru ? 'Недавние чаты' : 'Recent Conversations',
    empty: uzL ? 'Hech narsa topilmadi' : uzC ? 'Ҳеч нарса топилмади' : ru ? 'Ничего не найдено' : 'No matching commands',
    navHint: uzL ? 'Tanlash' : uzC ? 'Танлаш' : ru ? 'Выбрать' : 'Navigate',
    runHint: uzL ? 'Bajarish' : uzC ? 'Бажариш' : ru ? 'Открыть' : 'Select',
    escHint: uzL ? 'Yopish' : uzC ? 'Ёпиш' : ru ? 'Закрыть' : 'Close',
  };

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const all: PaletteItem[] = [
      {
        id: 'act-new-chat',
        section: t.actionsSec,
        label: uzL ? 'Yangi suhbat boshlash' : uzC ? 'Янги суҳбат бошлаш' : ru ? 'Начать новый чат' : 'Start New Chat',
        hint: 'Ctrl+Shift+O',
        icon: SquarePen,
        action: () => {
          onSelectView('chat');
          onNewChat();
          onClose();
        },
      },
      {
        id: 'act-prompts',
        section: t.actionsSec,
        label: uzL ? 'Prompt shablonlari kutubxonasi' : uzC ? 'Промпт шаблони кутубхонаси' : ru ? 'Библиотека промптов' : 'Open Prompt Library',
        icon: Sparkles,
        action: () => {
          onClose();
          onOpenPromptLibrary();
        },
      },
      {
        id: 'act-design',
        section: t.actionsSec,
        label: uzL ? 'Dizayn studiyasi va mavzular' : uzC ? 'Дизайн студияси ва мавзулар' : ru ? 'Студия дизайна и темы' : 'Open Design Studio',
        icon: Palette,
        action: () => {
          onClose();
          onOpenSettings('language');
        },
      },
      {
        id: 'act-theme',
        section: t.actionsSec,
        label:
          theme === 'dark'
            ? uzL
              ? 'Yorugʻ rejimga oʻtish'
              : uzC
              ? 'Ёруғ режимга ўтиш'
              : ru
              ? 'Включить светлую тему'
              : 'Switch to Light Mode'
            : uzL
            ? 'Qorongʻi rejimga oʻtish'
            : uzC
            ? 'Қоронғи режимга ўтиш'
            : ru
            ? 'Включить тёмную тему'
            : 'Switch to Dark Mode',
        icon: theme === 'dark' ? Sun : Moon,
        action: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-settings',
        section: t.actionsSec,
        label: uzL ? 'Model va tizim sozlamalari' : uzC ? 'Модел ва тизим созламалари' : ru ? 'Настройки модели и системы' : 'Model & System Settings',
        icon: Settings,
        action: () => {
          onClose();
          onOpenSettings('model');
        },
      },
      ...(onToggleSidebar
        ? [
            {
              id: 'act-sidebar',
              section: t.actionsSec,
              label: uzL
                ? 'Yon panelni ochish / yopish'
                : uzC
                ? 'Ён панелни очиш / ёпиш'
                : ru
                ? 'Скрыть / показать боковую панель'
                : 'Toggle Sidebar Panel',
              hint: 'Ctrl+B',
              icon: PanelLeft,
              action: () => {
                onToggleSidebar();
                onClose();
              },
            },
          ]
        : []),
      // Workspace studios
      {
        id: 'view-chat',
        section: t.viewsSec,
        label: uzL ? 'AI Chat' : uzC ? 'AI Чат' : ru ? 'AI Чат' : 'AI Chat',
        icon: MessageSquare,
        action: () => {
          onSelectView('chat');
          onClose();
        },
      },
      {
        id: 'view-research',
        section: t.viewsSec,
        label: uzL ? 'Jahon maʼlumotlar bazalari (25 API)' : uzC ? 'Жаҳон маълумотлар базалари (25 API)' : ru ? 'Мировые базы знаний (25 API)' : 'World Knowledge Databases',
        icon: Globe,
        action: () => {
          onSelectView('research');
          onClose();
        },
      },
      {
        id: 'view-agent',
        section: t.viewsSec,
        label: uzL ? 'Avtonom agentlar studiyasi' : uzC ? 'Автоном агентлар студияси' : ru ? 'Студия автономных агентов' : 'Autonomous Agent Studio',
        icon: Bot,
        action: () => {
          onSelectView('agent');
          onClose();
        },
      },
      {
        id: 'view-knowledge',
        section: t.viewsSec,
        label: uzL ? 'Bilimlar bazasi (RAG)' : uzC ? 'Билимлар базаси (RAG)' : ru ? 'База знаний (RAG)' : 'Knowledge Base (RAG)',
        icon: BookOpen,
        action: () => {
          onSelectView('knowledge');
          onClose();
        },
      },
      {
        id: 'view-memory',
        section: t.viewsSec,
        label: uzL ? 'Semantik xotira ombori' : uzC ? 'Семантик хотира омбори' : ru ? 'Семантическая память' : 'Long-Term Memory Vault',
        icon: Brain,
        action: () => {
          onSelectView('memory');
          onClose();
        },
      },
      {
        id: 'view-code',
        section: t.viewsSec,
        label: uzL ? 'Kod Laboratoriyasi' : uzC ? 'Код Лабораторияси' : ru ? 'Код-лаборатория' : 'Coding Lab & Security Audit',
        icon: Code2,
        action: () => {
          onSelectView('code');
          onClose();
        },
      },
      {
        id: 'view-database',
        section: t.viewsSec,
        label: uzL ? 'Maʼlumotlar bazasi va SQL' : uzC ? 'Маълумотлар базаси ва SQL' : ru ? 'База данных и SQL' : 'Database Inspector & SQL',
        icon: Database,
        action: () => {
          onSelectView('database');
          onClose();
        },
      },
      // Speed modes
      {
        id: 'mode-fast',
        section: t.modesSec,
        label: 'UmidjonAi 4 Fast',
        hint: uzL ? 'Eng tezkor' : uzC ? 'Энг тезкор' : ru ? 'Быстрый' : 'Fastest',
        icon: Zap,
        action: () => {
          onChangeReasoningMode('fast');
          onClose();
        },
      },
      {
        id: 'mode-balanced',
        section: t.modesSec,
        label: 'UmidjonAi 4',
        hint: uzL ? 'Muvozanatli' : uzC ? 'Мувозанатли' : ru ? 'Стандарт' : 'Balanced',
        icon: Sparkles,
        action: () => {
          onChangeReasoningMode('balanced');
          onClose();
        },
      },
      {
        id: 'mode-deep',
        section: t.modesSec,
        label: 'UmidjonAi 4 Thinking',
        hint: uzL ? 'Chuqur tahlil' : uzC ? 'Чуқур таҳлил' : ru ? 'Мышление' : 'Deep Reasoning',
        icon: Brain,
        action: () => {
          onChangeReasoningMode('deep');
          onClose();
        },
      },
      {
        id: 'mode-lite',
        section: t.modesSec,
        label: 'UmidjonAi Lite',
        hint: uzL ? 'Yengil' : uzC ? 'Енгил' : ru ? 'Лёгкий' : 'Instant',
        icon: Gauge,
        action: () => {
          onChangeReasoningMode('lite');
          onClose();
        },
      },
    ];

    conversations.slice(0, 10).forEach((conv) => {
      all.push({
        id: `conv-${conv.id}`,
        section: t.chatsSec,
        label: conv.title,
        hint: new Date(conv.updated_at).toLocaleDateString(),
        icon: MessageSquare,
        action: () => {
          onSelectConversation(conv.id);
          onSelectView('chat');
          onClose();
        },
      });
    });

    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        (item.hint && item.hint.toLowerCase().includes(q))
    );
  }, [query, conversations, theme, language]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  // Group filtered items preserving order
  const sections: Array<{ name: string; entries: Array<{ item: PaletteItem; index: number }> }> = [];
  items.forEach((item, index) => {
    let sec = sections.find((s) => s.name === item.section);
    if (!sec) {
      sec = { name: item.section, entries: [] };
      sections.push(sec);
    }
    sec.entries.push({ item, index });
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="animate-umidjon-modal-enter w-full max-w-xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden flex flex-col max-h-[70vh] text-[var(--text-primary)]"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.placeholder}
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-1.5 py-0.5 rounded border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            ESC
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              {t.empty}
            </div>
          ) : (
            sections.map((sec) => (
              <div key={sec.name} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                  {sec.name}
                </div>
                {sec.entries.map(({ item, index }) => {
                  const Icon = item.icon;
                  const active = index === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(index)}
                      onClick={item.action}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left text-xs transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                        <span className="font-medium truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.hint && (
                          <span
                            className={`text-[10px] font-mono tabular-nums ${
                              active ? 'opacity-80' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {item.hint}
                          </span>
                        )}
                        {active && <CornerDownLeft className="w-3 h-3 opacity-80" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/60 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ {t.navHint}</span>
            <span>↵ {t.runHint}</span>
          </div>
          <span>Esc · {t.escHint}</span>
        </div>
      </div>
    </div>
  );
};
