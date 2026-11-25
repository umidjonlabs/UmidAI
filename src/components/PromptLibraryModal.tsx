import React, { useState } from 'react';
import {
  X,
  Search,
  Sparkles,
  ArrowRight,
  Code2,
  BookOpen,
  Briefcase,
  Languages,
  Calculator,
  Check,
  Copy,
} from 'lucide-react';
import { PROMPT_LIBRARY, PromptTemplate } from '../data/promptLibrary';

interface PromptLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (promptText: string, agentId: string) => void;
  language?: string;
}

export const PromptLibraryModal: React.FC<PromptLibraryModalProps> = ({
  isOpen,
  onClose,
  onSelectPrompt,
  language = 'en',
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const isUzLat = language === 'uz_latn';
  const isUzCyr = language === 'uz_cyrl';
  const isRu = language === 'ru';

  const t = {
    title: isUzLat
      ? 'Promptlar kutubxonasi'
      : isUzCyr
      ? 'Промптлар кутубхонаси'
      : isRu
      ? 'Библиотека промптов'
      : 'Prompt Library',
    subtitle: isUzLat
      ? 'Arxitektura, ilmiy tadqiqot, biznes va o‘zbek tilidagi tayyor professional shablonlar'
      : isUzCyr
      ? 'Архитектура, илмий тадқиқот, бизнес ва ўзбек тилидаги тайёр профессионал шаблонлар'
      : isRu
      ? 'Профессиональные шаблоны для архитектуры, науки, бизнеса и разработки'
      : 'Curated templates for engineering, scientific research, business, and multilingual workflows',
    searchPlaceholder: isUzLat
      ? 'Shablon yoki teg qidirish...'
      : isUzCyr
      ? 'Шаблон ёки тег қидириш...'
      : isRu
      ? 'Поиск шаблонов...'
      : 'Search templates & tags...',
    all: isUzLat ? 'Barchasi' : isUzCyr ? 'Барчаси' : isRu ? 'Все' : 'All Templates',
    uzbek: isUzLat ? "O'zbekcha" : isUzCyr ? 'Ўзбекча' : isRu ? 'Узбекский' : 'Uzbek Language',
    coding: isUzLat ? 'Kod va Arxitektura' : isUzCyr ? 'Код ва Архитектура' : isRu ? 'Код и Архитектура' : 'Coding & Architecture',
    research: isUzLat ? 'AI va Tadqiqot' : isUzCyr ? 'AI ва Тадқиқот' : isRu ? 'ИИ и Наука' : 'AI & Research',
    business: isUzLat ? 'Biznes va SaaS' : isUzCyr ? 'Бизнес ва SaaS' : isRu ? 'Бизнес и SaaS' : 'Business & SaaS',
    stem: isUzLat ? 'Matematika va Fan' : isUzCyr ? 'Математика ва Фан' : isRu ? 'STEM и Математика' : 'STEM & Math',
    copy: isUzLat ? 'Nusxalash' : isUzCyr ? 'Нусхалаш' : isRu ? 'Копировать' : 'Copy',
    copied: isUzLat ? 'Nusxalandi' : isUzCyr ? 'Нусхаланди' : isRu ? 'Скопировано' : 'Copied',
    useInChat: isUzLat ? 'Chatda qo‘llash' : isUzCyr ? 'Чатда қўллаш' : isRu ? 'Использовать в чате' : 'Use in Chat',
    empty: isUzLat
      ? 'So‘rov bo‘yicha shablon topilmadi.'
      : isUzCyr
      ? 'Сўров бўйича шаблон топилмади.'
      : isRu
      ? 'Шаблоны по вашему запросу не найдены.'
      : 'No prompt templates found matching your query.',
  };

  const categories = [
    { id: 'all', label: t.all, icon: Sparkles },
    { id: 'uzbek', label: t.uzbek, icon: Languages },
    { id: 'coding', label: t.coding, icon: Code2 },
    { id: 'research', label: t.research, icon: BookOpen },
    { id: 'business', label: t.business, icon: Briefcase },
    { id: 'stem', label: t.stem, icon: Calculator },
  ];

  const filteredPrompts = PROMPT_LIBRARY.filter((p) => {
    const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      q === '' ||
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.prompt.toLowerCase().includes(q) ||
      p.tags.some((tag) => tag.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  const handleUse = (p: PromptTemplate) => {
    onSelectPrompt(p.prompt, p.agentId);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-umidjon-modal-enter bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl w-full max-w-4xl h-[82vh] flex flex-col overflow-hidden text-[var(--text-primary)]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)] tracking-tight">
              {t.title}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Categories Toolbar */}
        <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((c) => {
              const Icon = c.icon;
              const isSelected = activeCategory === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCategory(c.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/5 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-7 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Prompt Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 bg-[var(--bg-canvas)]">
          {filteredPrompts.map((p) => (
            <div
              key={p.id}
              className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] transition-colors flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] mb-1.5">
                  <span className="font-mono font-medium text-[var(--text-primary)] capitalize">
                    {p.agentId}
                  </span>
                  <span className="truncate font-mono">
                    {p.tags.slice(0, 3).map((tag) => `#${tag}`).join(' · ')}
                  </span>
                </div>

                <h3 className="font-display font-semibold text-sm text-[var(--text-primary)] leading-snug">
                  {p.title}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2 leading-relaxed">
                  {p.description}
                </p>

                <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] text-xs font-mono text-[var(--text-muted)] line-clamp-3 leading-relaxed">
                  {p.prompt}
                </div>
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(p.prompt);
                    setCopiedId(p.id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copiedId === p.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500 font-medium">{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t.copy}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleUse(p)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-medium transition-opacity whitespace-nowrap shrink-0"
                >
                  <span>{t.useInChat}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          {filteredPrompts.length === 0 && (
            <div className="col-span-full py-12 text-center text-[var(--text-muted)] text-xs">{t.empty}</div>
          )}
        </div>
      </div>
    </div>
  );
};
