import React, { useState, useRef, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Volume2,
  Globe,
  Sun,
  Moon,
  ChevronDown,
  Zap,
  Brain,
  Sparkles,
  Gauge,
  Check,
  PanelLeft,
  Download,
  MessageSquareDashed,
  Palette,
  Search,
} from 'lucide-react';
import { User, UserProfile, UserSettings } from '../types';
import { BACKDROP_STYLES, BackdropStyle, DESIGN_PRESETS, DesignPresetId } from '../types/design';

export type ReasoningMode = 'fast' | 'balanced' | 'deep' | 'lite';

interface HeaderProps {
  user: User | null;
  profile: UserProfile | null;
  settings: UserSettings | null;
  activeView: string;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  isSpeaking: boolean;
  stopSpeaking: () => void;
  onLanguageChange?: (lang: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  reasoningMode: ReasoningMode;
  onChangeReasoningMode: (mode: ReasoningMode) => void;
  onExportChat?: () => void;
  canExportChat?: boolean;
  isTemporaryChat?: boolean;
  onToggleTemporaryChat?: () => void;
  designPreset?: DesignPresetId;
  onChangeDesignPreset?: (preset: DesignPresetId) => void;
  backdropStyle?: BackdropStyle;
  onChangeBackdropStyle?: (style: BackdropStyle) => void;
  onOpenDesignGallery?: () => void;
  onOpenCommandPalette?: () => void;
}

const getModelModes = (lang: string): Array<{
  id: ReasoningMode;
  title: string;
  subtitle: string;
  tier: string;
  icon: React.FC<{ className?: string }>;
}> => {
  const uzL = lang === 'uz_latn';
  const uzC = lang === 'uz_cyrl';
  const ru = lang === 'ru';

  return [
    {
      id: 'fast',
      title: 'UmidjonAi 4 Fast',
      subtitle: uzL
        ? 'Bir zumda tezkor va aniq javoblar uchun'
        : uzC
        ? 'Бир зумда тезкор ва аниқ жавоблар учун'
        : ru
        ? 'Мгновенные быстрые и точные ответы'
        : 'Instant ultra-fast crisp responses',
      tier: uzL ? 'Eng tezkor' : uzC ? 'Энг тезкор' : ru ? 'Быстрый' : 'Fastest',
      icon: Zap,
    },
    {
      id: 'balanced',
      title: 'UmidjonAi 4',
      subtitle: uzL
        ? 'Kundalik savollar, tahlil va dasturlash uchun optimal'
        : uzC
        ? 'Кундалик саволлар, таҳлил ва дастурлаш учун оптимал'
        : ru
        ? 'Оптимально для ежедневных задач, анализа и кода'
        : 'Balanced everyday intelligence & coding',
      tier: uzL ? 'Muvozanatli' : uzC ? 'Мувозанатли' : ru ? 'Стандарт' : 'Standard',
      icon: Sparkles,
    },
    {
      id: 'deep',
      title: 'UmidjonAi 4 Thinking',
      subtitle: uzL
        ? 'Chuqur mantiq, matematika, fan va arxitektura'
        : uzC
        ? 'Чуқур мантиқ, математика, фан ва архитектура'
        : ru
        ? 'Глубокий анализ, математика и архитектура'
        : 'Deep step-by-step STEM, math & architecture',
      tier: uzL ? 'Chuqur tahlil' : uzC ? 'Чуқур таҳлил' : ru ? 'Мышление' : 'Deep Reasoning',
      icon: Brain,
    },
    {
      id: 'lite',
      title: 'UmidjonAi Lite',
      subtitle: uzL
        ? 'Bir zumda qisqa javob va xulosalar'
        : uzC
        ? 'Бир зумда қисқа жавоб ва хулосалар'
        : ru
        ? 'Мгновенные краткие ответы и сводки'
        : 'Instant answers & quick summaries',
      tier: uzL ? 'Yengil' : uzC ? 'Енгил' : ru ? 'Лёгкий' : 'Instant',
      icon: Gauge,
    },
  ];
};

export const Header: React.FC<HeaderProps> = ({
  user,
  profile,
  settings,
  activeView,
  onOpenSettings,
  onToggleSidebar,
  isSpeaking,
  stopSpeaking,
  onLanguageChange,
  theme,
  onToggleTheme,
  reasoningMode,
  onChangeReasoningMode,
  onExportChat,
  canExportChat = false,
  isTemporaryChat = false,
  onToggleTemporaryChat,
  designPreset = 'obsidian',
  onChangeDesignPreset,
  backdropStyle = 'orbital_brand',
  onChangeBackdropStyle,
  onOpenDesignGallery,
  onOpenCommandPalette,
}) => {
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [designMenuOpen, setDesignMenuOpen] = useState(false);
  const [designFilter, setDesignFilter] = useState<'all' | 'dark' | 'light'>('all');
  const menuRef = useRef<HTMLDivElement>(null);
  const designRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
      if (designRef.current && !designRef.current.contains(e.target as Node)) {
        setDesignMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModelMenuOpen(false);
        setDesignMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const lang = settings?.language || 'en';
  const modelModes = getModelModes(lang);
  const activeMode = modelModes.find((m) => m.id === reasoningMode) || modelModes[0];
  const displayName = profile?.display_name || user?.username || 'Architect';
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const stopVoiceLabel =
    lang === 'uz_latn'
      ? 'Ovozni toʻxtatish'
      : lang === 'uz_cyrl'
      ? 'Овозни тўхтатиш'
      : lang === 'ru'
      ? 'Стоп голос'
      : 'Stop voice';

  const exportTitle =
    lang === 'uz_latn'
      ? 'Suhbatni yuklab olish (.md)'
      : lang === 'uz_cyrl'
      ? 'Суҳбатни юклаб олиш (.md)'
      : lang === 'ru'
      ? 'Экспорт чата (.md)'
      : 'Export chat (.md)';

  const settingsTitle =
    lang === 'uz_latn'
      ? 'Sozlamalar'
      : lang === 'uz_cyrl'
      ? 'Созламалар'
      : lang === 'ru'
      ? 'Настройки'
      : 'Settings';

  const tempChatTitle =
    lang === 'uz_latn'
      ? 'Vaqtinchalik chat (tarixda saqlanmaydi)'
      : lang === 'uz_cyrl'
      ? 'Вақтинчалик чат (тарихда сақланмайди)'
      : lang === 'ru'
      ? 'Временный чат (не сохраняется)'
      : 'Temporary chat (not saved)';

  const designTitle =
    lang === 'uz_latn'
      ? 'Dizayn va uslublar'
      : lang === 'uz_cyrl'
      ? 'Дизайн ва услублар'
      : lang === 'ru'
      ? 'Дизайн и стили'
      : 'Design studio';

  const filterLabels = {
    all: lang === 'uz_latn' ? 'Barchasi' : lang === 'uz_cyrl' ? 'Барчаси' : lang === 'ru' ? 'Все' : 'All',
    dark: lang === 'uz_latn' ? 'Qorongʻi' : lang === 'uz_cyrl' ? 'Қоронғи' : lang === 'ru' ? 'Тёмные' : 'Dark',
    light: lang === 'uz_latn' ? 'Yorugʻ' : lang === 'uz_cyrl' ? 'Ёруғ' : lang === 'ru' ? 'Светлые' : 'Light',
    gallery:
      lang === 'uz_latn'
        ? 'Kengaytirilgan galereya'
        : lang === 'uz_cyrl'
        ? 'Кенгайтирилган галерея'
        : lang === 'ru'
        ? 'Открыть студию дизайна'
        : 'Open full Design Studio',
    backdropLabel:
      lang === 'uz_latn'
        ? 'Orqa fon va animatsiya'
        : lang === 'uz_cyrl'
        ? 'Орқа фон ва анимация'
        : lang === 'ru'
        ? 'Фон и анимация'
        : 'Backdrop & Motion',
  };

  const filteredPresets = DESIGN_PRESETS.filter((p) => designFilter === 'all' || p.mode === designFilter);

  return (
    <header className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md px-2.5 sm:px-5 flex items-center justify-between gap-2 sm:gap-4 z-30 shrink-0 sticky top-0">
      {/* Left Zone: Sidebar Toggle + Clean Model Picker */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
          title={
            lang === 'uz_latn'
              ? 'Yon panelni ochish/yopish (Ctrl+B)'
              : lang === 'uz_cyrl'
              ? 'Ён панелни очиш/ёпиш (Ctrl+B)'
              : lang === 'ru'
              ? 'Скрыть/показать панель (Ctrl+B)'
              : 'Toggle sidebar (Ctrl+B)'
          }
          aria-label="Toggle sidebar"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="relative flex items-center gap-2 min-w-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setModelMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
          >
            <span className="font-display font-semibold text-sm tracking-tight">{activeMode.title}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          </button>

          {activeView !== 'chat' && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-muted)] whitespace-nowrap shrink-0">
              <span aria-hidden="true">/</span>
              <span className="font-medium text-[var(--text-primary)]">
                {activeView === 'research'
                  ? lang === 'uz_latn'
                    ? 'Jahon bazalari'
                    : lang === 'uz_cyrl'
                    ? 'Жаҳон базалари'
                    : lang === 'ru'
                    ? 'Базы мира'
                    : 'World DBs'
                  : activeView === 'agent'
                  ? lang === 'uz_latn'
                    ? 'Agentlar studiyasi'
                    : lang === 'uz_cyrl'
                    ? 'Агентлар студияси'
                    : lang === 'ru'
                    ? 'Студия агентов'
                    : 'Agents Studio'
                  : activeView === 'knowledge'
                  ? lang === 'uz_latn'
                    ? 'Bilimlar bazasi'
                    : lang === 'uz_cyrl'
                    ? 'Билимлар базаси'
                    : lang === 'ru'
                    ? 'База знаний'
                    : 'Knowledge Base'
                  : activeView === 'memory'
                  ? lang === 'uz_latn'
                    ? 'Semantik xotira'
                    : lang === 'uz_cyrl'
                    ? 'Семантик хотира'
                    : lang === 'ru'
                    ? 'Семантическая память'
                    : 'Semantic Memory'
                  : activeView === 'code'
                  ? lang === 'uz_latn'
                    ? 'Kod Laboratoriyasi'
                    : lang === 'uz_cyrl'
                    ? 'Код Лабораторияси'
                    : lang === 'ru'
                    ? 'Код Лаб'
                    : 'Coding Lab'
                  : lang === 'uz_latn'
                  ? 'Maʼlumotlar bazasi'
                  : lang === 'uz_cyrl'
                  ? 'Маълумотлар базаси'
                  : lang === 'ru'
                  ? 'База данных'
                  : 'Database'}
              </span>
            </div>
          )}

          {modelMenuOpen && (
            <div className="animate-umidjon-modal-enter absolute left-0 mt-1.5 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl p-1.5 z-50">
              {modelModes.map((mode) => {
                const Icon = mode.icon;
                const isSelected = mode.id === reasoningMode;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      onChangeReasoningMode(mode.id);
                      setModelMenuOpen(false);
                    }}
                    className={`w-full text-left flex items-start gap-3 p-2.5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                      isSelected
                        ? 'bg-black/5 dark:bg-white/10'
                        : 'hover:bg-black/[0.03] dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-black/5 dark:bg-white/5 text-[var(--text-primary)] mt-0.5 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {mode.title}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {mode.tier}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                        </div>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug mt-0.5">
                        {mode.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Zone: Command Jump, Audio Stop, Language, Export, Design Studio, Theme, Settings, Avatar */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden sm:flex items-center gap-2 h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
            title={
              lang === 'uz_latn'
                ? 'Tezkor qidiruv (Ctrl+K)'
                : lang === 'uz_cyrl'
                ? 'Тезкор қидирув (Ctrl+K)'
                : lang === 'ru'
                ? 'Быстрый переход (Ctrl+K)'
                : 'Quick jump (Ctrl+K)'
            }
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <kbd className="text-[10px] font-mono opacity-80">Ctrl+K</kbd>
          </button>
        )}

        {isSpeaking && (
          <button
            type="button"
            onClick={stopSpeaking}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium whitespace-nowrap shrink-0"
            title={stopVoiceLabel}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{stopVoiceLabel}</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shrink-0">
          <Globe className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => onLanguageChange && onLanguageChange(e.target.value)}
            className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
          >
            <option value="uz_latn" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
              O&apos;zbek
            </option>
            <option value="uz_cyrl" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
              Ўзбек
            </option>
            <option value="en" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
              English
            </option>
            <option value="ru" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
              Русский
            </option>
          </select>
        </div>

        {activeView === 'chat' && onToggleTemporaryChat && (
          <button
            type="button"
            onClick={onToggleTemporaryChat}
            className={`p-2 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
              isTemporaryChat
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
            }`}
            title={tempChatTitle}
            aria-label={tempChatTitle}
          >
            <MessageSquareDashed className="w-4 h-4" />
          </button>
        )}

        {canExportChat && onExportChat && (
          <button
            type="button"
            onClick={onExportChat}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
            title={exportTitle}
            aria-label={exportTitle}
          >
            <Download className="w-4 h-4" />
          </button>
        )}

        {onChangeDesignPreset && (
          <div className="relative" ref={designRef}>
            <button
              type="button"
              onClick={() => setDesignMenuOpen((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:opacity-90 transition-opacity shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
              title={designTitle}
              aria-label={designTitle}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/25 shrink-0"
                style={{ backgroundColor: DESIGN_PRESETS.find((p) => p.id === designPreset)?.swatches[2] || 'var(--accent)' }}
              />
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
                {(DESIGN_PRESETS.find((p) => p.id === designPreset)?.names[
                  (lang as 'uz_latn' | 'uz_cyrl' | 'ru' | 'en') || 'en'
                ]) || designTitle}
              </span>
            </button>

            {designMenuOpen && (
              <div className="animate-umidjon-modal-enter absolute right-0 mt-1.5 w-84 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-2.5 z-50 flex flex-col gap-2">
                {onChangeBackdropStyle && (
                  <div className="pb-2 border-b border-[var(--border-subtle)] space-y-1.5">
                    <div className="px-1 flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
                      <span>{filterLabels.backdropLabel}</span>
                      <span className="tabular-nums opacity-75">{BACKDROP_STYLES.length}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto pr-0.5">
                      {BACKDROP_STYLES.map((b) => {
                        const active = backdropStyle === b.id;
                        const bName = b.names[(lang as 'uz_latn' | 'uz_cyrl' | 'ru' | 'en') || 'en'];
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => onChangeBackdropStyle(b.id)}
                            className={`px-2 py-1.5 rounded-lg text-[11px] font-medium text-left truncate transition-colors ${
                              active
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-black/5 dark:bg-white/5 text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {bName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    {designTitle} ({DESIGN_PRESETS.length})
                  </span>
                  <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-0.5 rounded-lg">
                    {(['all', 'dark', 'light'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setDesignFilter(f)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium transition-colors ${
                          designFilter === f
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {filterLabels[f]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
                  {filteredPresets.map((preset) => {
                    const isActive = designPreset === preset.id;
                    const label = preset.names[(lang as 'uz_latn' | 'uz_cyrl' | 'ru' | 'en') || 'en'];
                    const desc = preset.descriptions[(lang as 'uz_latn' | 'uz_cyrl' | 'ru' | 'en') || 'en'];
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onChangeDesignPreset(preset.id);
                          setDesignMenuOpen(false);
                        }}
                        className={`w-full text-left flex items-center gap-3 p-2 rounded-xl transition-colors ${
                          isActive
                            ? 'bg-black/10 dark:bg-white/10 ring-1 ring-[var(--accent)]/40'
                            : 'hover:bg-black/[0.04] dark:hover:bg-white/5'
                        }`}
                      >
                        <div
                          className="w-10 h-7 rounded-lg border border-black/15 dark:border-white/15 shrink-0 flex items-center justify-end p-1 gap-0.5"
                          style={{ backgroundColor: preset.swatches[0] }}
                        >
                          <span
                            className="w-2.5 h-4 rounded-sm"
                            style={{ backgroundColor: preset.swatches[1] }}
                          />
                          <span
                            className="w-2.5 h-4 rounded-sm"
                            style={{ backgroundColor: preset.swatches[2] }}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {label}
                            </span>
                            {isActive && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] truncate">{desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {onOpenDesignGallery && (
                  <button
                    type="button"
                    onClick={() => {
                      setDesignMenuOpen(false);
                      onOpenDesignGallery();
                    }}
                    className="w-full py-1.5 px-2.5 rounded-xl border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Palette className="w-3 h-3" />
                    <span>{filterLabels.gallery}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
          title={settingsTitle}
          aria-label={settingsTitle}
        >
          <SettingsIcon className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="hidden sm:flex w-8 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] items-center justify-center text-xs font-semibold tracking-tight shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
          title={displayName}
        >
          {initials || 'UA'}
        </button>
      </div>
    </header>
  );
};
