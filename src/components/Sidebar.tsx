import React, { useState } from 'react';
import {
  MessageSquare,
  Bot,
  BookOpen,
  Brain,
  Code2,
  Database,
  Plus,
  Search,
  Pin,
  Trash2,
  Edit2,
  Check,
  X,
  Globe,
  SquarePen,
} from 'lucide-react';
import { Conversation } from '../types';

type ViewType = 'chat' | 'research' | 'agent' | 'knowledge' | 'memory' | 'code' | 'database';

interface SidebarProps {
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onGoHome?: () => void;
  onDeleteConversation: (id: string) => void;
  onUpdateConversation: (id: string, updates: Partial<Conversation>) => void;
  isOpen: boolean;
  isDesktopOpen?: boolean;
  onCloseMobile: () => void;
  language?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  setActiveView,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onGoHome,
  onDeleteConversation,
  onUpdateConversation,
  isOpen,
  isDesktopOpen = true,
  onCloseMobile,
  language = 'en',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isUzbekLotin = language === 'uz_latn';
  const isUzbekKirill = language === 'uz_cyrl';
  const isRussian = language === 'ru';

  const t = {
    brand: 'UmidjonAi',
    newChat: isUzbekLotin
      ? 'Yangi suhbat'
      : isUzbekKirill
      ? 'Янги суҳбат'
      : isRussian
      ? 'Новый чат'
      : 'New chat',
    searchPlaceholder: isUzbekLotin
      ? 'Suhbatlarni qidirish...'
      : isUzbekKirill
      ? 'Суҳбатларни қидириш...'
      : isRussian
      ? 'Поиск чатов...'
      : 'Search chats...',
    pinned: isUzbekLotin ? 'Biriktirilgan' : isUzbekKirill ? 'Бириктирилган' : isRussian ? 'Закреплённые' : 'Pinned',
    today: isUzbekLotin ? 'Bugun' : isUzbekKirill ? 'Бугун' : isRussian ? 'Сегодня' : 'Today',
    yesterday: isUzbekLotin ? 'Kecha' : isUzbekKirill ? 'Кеча' : isRussian ? 'Вчера' : 'Yesterday',
    earlier: isUzbekLotin ? 'Oldingi' : isUzbekKirill ? 'Олдинги' : isRussian ? 'Ранее' : 'Previous 7 days',
    workspace: isUzbekLotin ? 'Ish maydoni' : isUzbekKirill ? 'Иш майдони' : isRussian ? 'Инструменты' : 'Workspace',
    chat: isUzbekLotin ? 'AI Chat' : isUzbekKirill ? 'AI Чат' : isRussian ? 'AI Чат' : 'Chat',
    research: isUzbekLotin ? 'Jahon bazalari' : isUzbekKirill ? 'Жаҳон базалари' : isRussian ? 'Базы мира' : 'World DBs',
    agent: isUzbekLotin ? 'Agentlar' : isUzbekKirill ? 'Агентлар' : isRussian ? 'Агенты' : 'Agents',
    knowledge: isUzbekLotin ? 'Bilimlar (RAG)' : isUzbekKirill ? 'Билимлар (RAG)' : isRussian ? 'База знаний' : 'Knowledge',
    memory: isUzbekLotin ? 'Xotira' : isUzbekKirill ? 'Хотира' : isRussian ? 'Память' : 'Memory',
    code: isUzbekLotin ? 'Kod Lab' : isUzbekKirill ? 'Код Лаб' : isRussian ? 'Код Лаб' : 'Coding Lab',
    database: isUzbekLotin ? 'Maʼlumotlar bazasi' : isUzbekKirill ? 'База' : isRussian ? 'База данных' : 'Database',
  };

  const navItems: Array<{ id: ViewType; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'chat', label: t.chat, icon: MessageSquare },
    { id: 'research', label: t.research, icon: Globe },
    { id: 'agent', label: t.agent, icon: Bot },
    { id: 'knowledge', label: t.knowledge, icon: BookOpen },
    { id: 'memory', label: t.memory, icon: Brain },
    { id: 'code', label: t.code, icon: Code2 },
    { id: 'database', label: t.database, icon: Database },
  ];

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group conversations like ChatGPT (Pinned, Today, Yesterday, Earlier)
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;

  const groups: Array<{ label: string; items: Conversation[] }> = [
    { label: t.pinned, items: filteredConversations.filter((c) => c.pinned) },
    {
      label: t.today,
      items: filteredConversations.filter(
        (c) => !c.pinned && new Date(c.updated_at).getTime() >= startOfToday
      ),
    },
    {
      label: t.yesterday,
      items: filteredConversations.filter((c) => {
        const ts = new Date(c.updated_at).getTime();
        return !c.pinned && ts < startOfToday && ts >= startOfYesterday;
      }),
    },
    {
      label: t.earlier,
      items: filteredConversations.filter(
        (c) => !c.pinned && new Date(c.updated_at).getTime() < startOfYesterday
      ),
    },
  ].filter((g) => g.items.length > 0);

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const saveRename = (id: string, e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      onUpdateConversation(id, { title: editTitle.trim() });
    }
    setEditingId(null);
  };

  const cancelRename = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const togglePin = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateConversation(conv.id, { pinned: !conv.pinned });
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static top-14 lg:top-0 bottom-0 left-0 bg-[var(--bg-sidebar)] border-[var(--border-subtle)] flex flex-col z-40 transition-all duration-200 shrink-0 overflow-hidden ${
          isOpen ? 'translate-x-0 w-64 border-r' : '-translate-x-full w-64 border-r lg:translate-x-0'
        } ${
          isDesktopOpen
            ? 'lg:w-64 lg:border-r lg:opacity-100'
            : 'lg:w-0 lg:border-r-0 lg:opacity-0 lg:pointer-events-none'
        }`}
      >
        {/* Top New Chat Action + Search */}
        <div className="p-3 space-y-2 shrink-0">
          <div className="flex items-center justify-between px-1 mb-1">
            <button
              type="button"
              onClick={() => {
                setActiveView('chat');
                onGoHome?.();
                onCloseMobile();
              }}
              className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 rounded"
              title="UmidjonAi"
            >
              {t.brand}
            </button>
            <button
              type="button"
              onClick={() => {
                onNewConversation();
                setActiveView('chat');
                onCloseMobile();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-medium transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
              title={t.newChat}
            >
              <SquarePen className="w-3.5 h-3.5" />
              <span>{t.newChat}</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-7 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Grouped Conversation History */}
        <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-4">
          {groups.length === 0 ? (
            <div className="text-center py-8 px-3 text-[var(--text-muted)] text-xs">
              {searchQuery.trim()
                ? isUzbekLotin
                  ? `"${searchQuery.trim()}" boʻyicha suhbat topilmadi.`
                  : isUzbekKirill
                  ? `"${searchQuery.trim()}" бўйича суҳбат топилмади.`
                  : isRussian
                  ? `Чаты по запросу «${searchQuery.trim()}» не найдены.`
                  : `No chats matching "${searchQuery.trim()}".`
                : isUzbekLotin
                ? 'Hozircha suhbatlar yoʻq.'
                : isUzbekKirill
                ? 'Ҳозирча суҳбатлар йўқ.'
                : isRussian
                ? 'Пока нет чатов.'
                : 'No conversations yet.'}
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.label} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                  {group.label}
                </div>
                {group.items.map((conv) => {
                  const isSelected = activeConversationId === conv.id && activeView === 'chat';
                  const isEditing = editingId === conv.id;
                  const isConfirmingDelete = confirmDeleteId === conv.id;

                  return (
                    <div
                      key={conv.id}
                      onClick={() => {
                        onSelectConversation(conv.id);
                        setActiveView('chat');
                        onCloseMobile();
                      }}
                      className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-black/[0.07] dark:bg-white/10 text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/[0.04] dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {conv.pinned && (
                          <Pin className="w-3 h-3 text-[var(--accent)] shrink-0" />
                        )}
                        {isEditing ? (
                          <div
                            className="flex items-center gap-1 flex-1 min-w-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--accent)]"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveRename(conv.id, e);
                                if (e.key === 'Escape') cancelRename(e);
                              }}
                            />
                            <button
                              type="button"
                              onClick={(e) => saveRename(conv.id, e)}
                              className="text-emerald-600 dark:text-emerald-400 p-0.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelRename}
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="truncate flex-1">{conv.title}</span>
                        )}
                      </div>

                      {!isEditing && isConfirmingDelete && (
                        <div
                          className="flex items-center gap-1 shrink-0 ml-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteConversation(conv.id);
                              setConfirmDeleteId(null);
                            }}
                            className="p-1 text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded"
                            title="Confirm delete"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                            title="Cancel"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {!isEditing && !isConfirmingDelete && (
                        <div
                          className={`${
                            isSelected ? 'opacity-100 lg:opacity-0' : 'opacity-0'
                          } group-hover:opacity-100 group-focus-within:opacity-100 flex items-center gap-0.5 shrink-0 ml-1 transition-opacity`}
                        >
                          <button
                            type="button"
                            onClick={(e) => togglePin(conv, e)}
                            className={`p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 ${
                              conv.pinned ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                            title={
                              conv.pinned
                                ? isUzbekLotin
                                  ? 'Qadashni olib tashlash'
                                  : isUzbekKirill
                                  ? 'Бириктиришдан олиш'
                                  : isRussian
                                  ? 'Открепить'
                                  : 'Unpin'
                                : isUzbekLotin
                                ? 'Yuqoriga qadash'
                                : isUzbekKirill
                                ? 'Юқорига бириктириш'
                                : isRussian
                                ? 'Закрепить'
                                : 'Pin'
                            }
                          >
                            <Pin className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => startRename(conv, e)}
                            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10"
                            title={
                              isUzbekLotin
                                ? 'Nomini oʻzgartirish'
                                : isUzbekKirill
                                ? 'Номини ўзгартириш'
                                : isRussian
                                ? 'Переименовать'
                                : 'Rename'
                            }
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(conv.id);
                            }}
                            className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 hover:bg-black/5 dark:hover:bg-white/10"
                            title={
                              isUzbekLotin
                                ? 'Oʻchirish'
                                : isUzbekKirill
                                ? 'Ўчириш'
                                : isRussian
                                ? 'Удалить'
                                : 'Delete'
                            }
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Workspace Modules Footer */}
        <div className="p-2.5 border-t border-[var(--border-subtle)] shrink-0 space-y-1">
          <div className="px-2 pb-0.5 text-[11px] font-medium text-[var(--text-muted)]">
            {t.workspace}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              const isPrimaryChat = item.id === 'chat';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    onCloseMobile();
                  }}
                  className={`${
                    isPrimaryChat ? 'col-span-2' : ''
                  } flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </>
  );
};
