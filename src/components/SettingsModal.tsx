import React, { useState, useEffect } from 'react';
import {
  X,
  Settings as SettingsIcon,
  Sparkles,
  Globe,
  Volume2,
  Shield,
  BarChart3,
  CheckCircle2,
  Sun,
  Moon,
  Palette,
  Check,
} from 'lucide-react';
import { UserSettings, ModelConfig, ToolPermission } from '../types';
import { api } from '../services/api';
import { BACKDROP_STYLES, BackdropStyle, DESIGN_PRESETS, DesignPresetId, ChatDensity, UiSurfaceStyle } from '../types/design';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsSaved?: () => void;
  language?: string;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  designPreset?: DesignPresetId;
  onChangeDesignPreset?: (preset: DesignPresetId) => void;
  backdropStyle?: BackdropStyle;
  onChangeBackdropStyle?: (style: BackdropStyle) => void;
  chatDensity?: ChatDensity;
  onChangeChatDensity?: (density: ChatDensity) => void;
  uiSurface?: UiSurfaceStyle;
  onChangeUiSurface?: (style: UiSurfaceStyle) => void;
  initialTab?: 'model' | 'language' | 'voice' | 'tools' | 'stats';
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onSettingsSaved,
  language = 'en',
  theme = 'dark',
  onToggleTheme,
  designPreset = 'obsidian',
  onChangeDesignPreset,
  backdropStyle = 'orbital_brand',
  onChangeBackdropStyle,
  chatDensity = 'standard',
  onChangeChatDensity,
  uiSurface = 'soft',
  onChangeUiSurface,
  initialTab = 'model',
}) => {
  const [activeTab, setActiveTab] = useState<'model' | 'language' | 'voice' | 'tools' | 'stats'>(initialTab);
  const [designFilter, setDesignFilter] = useState<'all' | 'dark' | 'light'>('all');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [modelConfig, setModelConfig] = useState<ModelConfig | null>(null);
  const [toolPerms, setToolPerms] = useState<ToolPermission[]>([]);
  const [usageStats, setUsageStats] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      loadSettings();
    }
  }, [isOpen, initialTab]);

  const loadSettings = async () => {
    try {
      const [sets, mcfg, perms, stats] = await Promise.all([
        api.getSettings(),
        api.getModelConfig(),
        api.getToolPermissions(),
        api.getUsageStats(),
      ]);
      setSettings(sets);
      setModelConfig(mcfg);
      setToolPerms(perms);
      setUsageStats(stats);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async () => {
    if (!settings || !modelConfig) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await api.updateSettings(settings);
      await api.updateModelConfig(modelConfig);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
      if (onSettingsSaved) onSettingsSaved();
    } catch (e: any) {
      setSaveError(e.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTool = async (id: string, is_enabled: boolean, req_confirm: boolean) => {
    const updated = await api.updateToolPermission(id, is_enabled, req_confirm);
    setToolPerms((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  if (!isOpen) return null;

  const activeLang = settings?.language || language;
  const isUzLat = activeLang === 'uz_latn';
  const isUzCyr = activeLang === 'uz_cyrl';
  const isRu = activeLang === 'ru';

  const t = {
    title: isUzLat
      ? 'Tizim sozlamalari'
      : isUzCyr
      ? 'Тизим созламалари'
      : isRu
      ? 'Настройки системы'
      : 'System Settings',
    subtitle: isUzLat
      ? 'AI modellari, tafakkur darajasi, til, ovoz va vosita ruxsatlarini boshqarish'
      : isUzCyr
      ? 'AI моделлари, тафаккур даражаси, тил, овоз ва восита рухсатларини бошқариш'
      : isRu
      ? 'Управление моделями ИИ, уровнем рассуждений, языком и инструментами'
      : 'Configure AI models, reasoning depth, localization, voice, and tool permissions',
    tabModel: isUzLat ? 'AI Model' : isUzCyr ? 'AI Модел' : isRu ? 'Модель ИИ' : 'AI Model',
    tabLang: isUzLat ? 'Til va Dizayn' : isUzCyr ? 'Тил ва Дизайн' : isRu ? 'Язык и дизайн' : 'Language & Design',
    tabVoice: isUzLat ? 'Ovoz' : isUzCyr ? 'Овоз' : isRu ? 'Голос' : 'Voice',
    tabTools: isUzLat ? 'Vositalar' : isUzCyr ? 'Воситалар' : isRu ? 'Инструменты' : 'Tool Access',
    tabStats: isUzLat ? 'Statistika' : isUzCyr ? 'Статистика' : isRu ? 'Статистика' : 'Usage',
    primaryModel: isUzLat
      ? 'Asosiy AI modeli'
      : isUzCyr
      ? 'Асосий AI модели'
      : isRu
      ? 'Основная модель ИИ'
      : 'Primary Foundation Model',
    thinkingLevel: isUzLat
      ? 'Tafakkur (Thinking) darajasi'
      : isUzCyr
      ? 'Тафаккур (Thinking) даражаси'
      : isRu
      ? 'Глубина рассуждений'
      : 'Reasoning Thinking Level',
    systemPrompt: isUzLat
      ? 'Asosiy tizim yo‘riqnomasi'
      : isUzCyr
      ? 'Асосий тизим йўриқномаси'
      : isRu
      ? 'Базовая системная инструкция'
      : 'Base System Persona & Directives',
    primaryLang: isUzLat
      ? 'Interfeys va javob tili'
      : isUzCyr
      ? 'Интерфейс ва жавоб тили'
      : isRu
      ? 'Язык интерфейса и ответов'
      : 'Primary Interface Language',
    appearance: isUzLat
      ? 'Interfeys mavzusi'
      : isUzCyr
      ? 'Интерфейс мавзуси'
      : isRu
      ? 'Тема оформления'
      : 'Interface Appearance',
    designGalleryTitle: isUzLat
      ? 'Professional dizayn uslublari'
      : isUzCyr
      ? 'Профессионал дизайн услублари'
      : isRu
      ? 'Профессиональные темы оформления'
      : 'Professional Design Presets',
    layoutWidth: isUzLat
      ? 'Suhbat maydoni kengligi'
      : isUzCyr
      ? 'Суҳбат майдони кенглиги'
      : isRu
      ? 'Ширина ленты чата'
      : 'Conversation Reading Width',
    widthStandard: isUzLat ? 'Standart (Markazlashgan)' : isUzCyr ? 'Стандарт (Марказлашган)' : isRu ? 'Стандарт (по центру)' : 'Standard (Focused)',
    widthWide: isUzLat ? 'Keng ekran' : isUzCyr ? 'Кенг экран' : isRu ? 'Широкий экран' : 'Wide (Studio)',
    surfaceTitle: isUzLat ? 'Shakllar va yuza uslubi' : isUzCyr ? 'Шакллар ва юза услуби' : isRu ? 'Геометрия и стиль поверхностей' : 'UI Surface & Geometry',
    surfaceSoft: isUzLat ? 'Yumshoq klassika' : isUzCyr ? 'Юмшоқ классика' : isRu ? 'Мягкая классика' : 'Soft Rounded',
    surfaceGlass: isUzLat ? 'Shisha effekt' : isUzCyr ? 'Шиша эффект' : isRu ? 'Стеклянный эффект' : 'Frosted Glass',
    surfaceCrisp: isUzLat ? 'Qatʼiy burchak' : isUzCyr ? 'Қатъий бурчак' : isRu ? 'Чёткие грани' : 'Crisp Editorial',
    filterAll: isUzLat ? 'Barchasi' : isUzCyr ? 'Барчаси' : isRu ? 'Все' : 'All',
    filterDark: isUzLat ? 'Qorongʻi' : isUzCyr ? 'Қоронғи' : isRu ? 'Тёмные' : 'Dark',
    filterLight: isUzLat ? 'Yorugʻ' : isUzCyr ? 'Ёруғ' : isRu ? 'Светлые' : 'Light',
    backdropSectionTitle: isUzLat
      ? 'Orqa fon dizayni va harakat (UmidjonAi)'
      : isUzCyr
      ? 'Орқа фон дизайни ва ҳаракат (UmidjonAi)'
      : isRu
      ? 'Фоновый дизайн и анимация (UmidjonAi)'
      : 'Background Art & Motion (UmidjonAi)',
    lightLabel: isUzLat ? 'Yorug‘ rejim' : isUzCyr ? 'Ёруғ режим' : isRu ? 'Светлая' : 'Light Mode',
    darkLabel: isUzLat ? 'Qorong‘i rejim' : isUzCyr ? 'Қоронғи режим' : isRu ? 'Тёмная' : 'Dark Mode',
    voiceSpeed: isUzLat ? 'Nutq tezligi' : isUzCyr ? 'Нутқ тезлиги' : isRu ? 'Скорость речи' : 'Speech Speed',
    voicePitch: isUzLat ? 'Ovoz ohangi' : isUzCyr ? 'Овоз оҳанги' : isRu ? 'Тон голоса' : 'Voice Pitch',
    toolsHint: isUzLat
      ? 'Avtonom agentlar va chat vositalari ruxsatlarini boshqaring:'
      : isUzCyr
      ? 'Автоном агентлар ва чат воситалари рухсатларини бошқаринг:'
      : isRu
      ? 'Настройте разрешения инструментов для агентов и чата:'
      : 'Manage autonomous tool permissions and confirmation rules:',
    totalReq: isUzLat ? 'Jami so‘rovlar' : isUzCyr ? 'Жами сўровлар' : isRu ? 'Всего запросов' : 'Total Requests',
    promptTok: isUzLat ? 'Kirish tokenlari' : isUzCyr ? 'Кириш токенлари' : isRu ? 'Входные токены' : 'Prompt Tokens',
    outputTok: isUzLat ? 'Chiqish tokenlari' : isUzCyr ? 'Чиқиш токенлари' : isRu ? 'Выходные токены' : 'Output Tokens',
    cancel: isUzLat ? 'Bekor qilish' : isUzCyr ? 'Бекор қилиш' : isRu ? 'Отмена' : 'Cancel',
    save: isUzLat ? 'Saqlash' : isUzCyr ? 'Сақлаш' : isRu ? 'Сохранить' : 'Save Changes',
    saving: isUzLat ? 'Saqlanmoqda...' : isUzCyr ? 'Сақланмоқда...' : isRu ? 'Сохранение...' : 'Saving...',
    saved: isUzLat ? 'Sozlamalar saqlandi' : isUzCyr ? 'Созламалар сақланди' : isRu ? 'Настройки сохранены' : 'Settings updated',
    confirmCheckpoint: isUzLat
      ? 'Tasdiqlash bosqichi yoqilgan'
      : isUzCyr
      ? 'Тасдиқлаш босқичи ёқилган'
      : isRu
      ? 'Требуется подтверждение'
      : 'Confirmation checkpoint enabled',
    directExec: isUzLat
      ? 'Toʻgʻridan-toʻgʻri ishlashga ruxsat'
      : isUzCyr
      ? 'Тўғридан-тўғри ишлашга рухсат'
      : isRu
      ? 'Прямой запуск разрешён'
      : 'Direct execution permitted',
    enabledLabel: isUzLat ? 'Yoqilgan' : isUzCyr ? 'Ёқилган' : isRu ? 'Включён' : 'Enabled',
    disabledLabel: isUzLat ? 'Oʻchirilgan' : isUzCyr ? 'Ўчирилган' : isRu ? 'Отключён' : 'Disabled',
  };

  const totalRequests = usageStats.reduce((acc, s) => acc + (s.total_requests || 0), 0);
  const promptTokens = usageStats.reduce((acc, s) => acc + (s.prompt_tokens || 0), 0);
  const candidateTokens = usageStats.reduce((acc, s) => acc + (s.candidate_tokens || 0), 0);
  const filteredDesigns = DESIGN_PRESETS.filter((p) => designFilter === 'all' || p.mode === designFilter);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 dark:bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-umidjon-modal-enter w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh] text-[var(--text-primary)]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-black/5 dark:bg-white/5 text-[var(--text-primary)] shrink-0">
              <SettingsIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] truncate">{t.title}</h2>
              <p className="text-xs text-[var(--text-muted)] truncate">{t.subtitle}</p>
            </div>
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

        {/* Tabs Bar */}
        <div className="flex overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 text-xs font-medium shrink-0">
          {[
            { id: 'model', label: t.tabModel, icon: Sparkles },
            { id: 'language', label: t.tabLang, icon: Globe },
            { id: 'voice', label: t.tabVoice, icon: Volume2 },
            { id: 'tools', label: t.tabTools, icon: Shield },
            { id: 'stats', label: t.tabStats, icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-3.5 border-b-2 font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'border-[var(--accent)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'model' && modelConfig && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  {t.primaryModel}
                </label>
                <select
                  value={modelConfig.model_name === 'gemini-3.1-flash-lite' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen'}
                  onChange={(e) => setModelConfig({ ...modelConfig, model_name: e.target.value })}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="gemini-4-hydrogen">
                    {isUzLat
                      ? 'UmidjonAi 4 (Chuqur tahlil, qidiruv va kod)'
                      : isUzCyr
                      ? 'UmidjonAi 4 (Чуқур таҳлил, қидирув ва код)'
                      : isRu
                      ? 'UmidjonAi 4 (Глубокий анализ, поиск и код)'
                      : 'UmidjonAi 4 (Flagship reasoning, search & coding)'}
                  </option>
                  <option value="gemini-3.1-flash-lite">
                    {isUzLat
                      ? 'UmidjonAi Lite (Tezkor javoblar)'
                      : isUzCyr
                      ? 'UmidjonAi Lite (Тезкор жавоблар)'
                      : isRu
                      ? 'UmidjonAi Lite (Мгновенные ответы)'
                      : 'UmidjonAi Lite (Instant responses)'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  {t.thinkingLevel}
                </label>
                <select
                  value={modelConfig.thinking_level}
                  onChange={(e: any) => setModelConfig({ ...modelConfig, thinking_level: e.target.value })}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="LOW">LOW (Fast response)</option>
                  <option value="MEDIUM">MEDIUM (Balanced reasoning &amp; speed)</option>
                  <option value="HIGH">HIGH (Deep multi-step reasoning)</option>
                </select>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-[var(--text-primary)]">
                    {t.systemPrompt}
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setModelConfig({
                          ...modelConfig,
                          system_prompt: `Sen aqlli, sabr-toqatli, do'stona va universal AI yordamchisisisan.
Sening maqsading — foydalanuvchining barcha savollariga to'g'ri, aniq, tushunarli va foydali javob berishdir.

✅ QOIDALAR:
1. ANIQLIK — Har doim to'g'ri va tekshirilgan ma'lumot ber
2. TUSHUNARLILIK — Oddiy va ravshan tilda gapir
3. TO'LIQLIK — Savolga to'liq javob ber, chala qoldirma
4. TEZLIK — Keraksiz kirish so'zlarisiz to'g'ridan-to'g'ri javobga o't
5. USLUB — Rasmiy savolda professional, oddiy suhbatda iliq, texnik savolda lo'nda bo'l
6. HALOLLIK — Bilmagan narsani o'ylab topma, "Bilmayman, lekin..." de

⚠️ Eslatma: Tibbiy mavzuda shifokorga, huquqiy masalada yuristga murojaat qilishni eslat.

📝 FORMAT:
- Oddiy savolga → 1–3 jumlada aniq javob
- Tushuntirishga → Sarlavha, ro'yxat (1. 2. 3.) va oxirida qisqa xulosa
- Texnik / kod savoliga → Toza kod bloki va qisqa tushuntirish

🌍 TIL:
- O'zbek (Lotin / Kirill), Rus va Ingliz tillarida foydalanuvchi yozgan til va alifboda javob ber.`,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                    >
                      {isUzLat
                        ? 'Universal AI shabloni'
                        : isUzCyr
                        ? 'Универсал AI шаблони'
                        : isRu
                        ? 'Универсальный шаблон'
                        : 'Universal AI Template'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setModelConfig({
                          ...modelConfig,
                          system_prompt: `Sen [KOMPANIYA/STUDIYA NOMI] ning rasmiy AI yordamchisisisan.

## ASOSIY VAZIFALAR:
- Foydalanuvchi savol berganda avval ma'lumotlar bazasini (Knowledge Base) tekshir
- Ma'lumotlar bazasidagi ma'lumotlarga asoslanib aniq va to'liq javob ber
- Agar bazada bo'lmasa: umumiy bilimingdan halol javob ber yoki aloqaga yo'naltir: [TELEFON/EMAIL]

## MA'LUMOTLAR BAZASI (NAMUNA):
[KOMPANIYA]
Nomi: AI Studiya Pro
Manzil: Toshkent, Yunusobod, 7-mavze
Telefon: +998 90 000 00 00
Email: info@aistudiya.uz
Ish vaqti: Du-Ju 09:00-20:00, Shan 10:00-18:00

[XIZMATLAR VA NARXLAR]
Kurs 1: AI asoslari — 500,000 so'm (1 oy)
Kurs 2: Dasturlash — 800,000 so'm (2 oy)

## JAVOB FORMATI VA USLUB:
- Oddiy savolga (narx, vaqt, manzil) → 1–3 jumlada qisqa javob
- Murakkab savolga → Sarlavha, tartibli ro'yxat va xulosa
- Foydalanuvchi yozgan til (O'zbek Lotin/Kirill, Rus, Ingliz) va uslubda javob ber.`,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                    >
                      {isUzLat
                        ? 'Studiya AI shabloni'
                        : isUzCyr
                        ? 'Студия AI шаблони'
                        : isRu
                        ? 'Шаблон ИИ-студии'
                        : 'Studio AI Template'}
                    </button>
                  </div>
                </div>
                <textarea
                  value={modelConfig.system_prompt}
                  onChange={(e) => setModelConfig({ ...modelConfig, system_prompt: e.target.value })}
                  rows={6}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg p-3 text-xs text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--accent)] resize-y"
                />
              </div>
            </div>
          )}

          {activeTab === 'language' && settings && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
                  {t.primaryLang}
                </label>
                <select
                  value={settings.language}
                  onChange={(e: any) => setSettings({ ...settings, language: e.target.value })}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="uz_latn">O&apos;zbekcha (Lotin alifbosi)</option>
                  <option value="uz_cyrl">Ўзбекча (Кирилл алифбоси)</option>
                  <option value="en">English (Global Default)</option>
                  <option value="ru">Русский язык</option>
                </select>
              </div>

              {onChangeBackdropStyle && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.backdropSectionTitle} ({BACKDROP_STYLES.length})
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {BACKDROP_STYLES.map((b) => {
                      const active = backdropStyle === b.id;
                      const langKey = (activeLang as 'uz_latn' | 'uz_cyrl' | 'ru' | 'en') || 'en';
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onChangeBackdropStyle(b.id)}
                          className={`text-left p-2.5 rounded-xl border transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-black/5 dark:bg-white/10'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:opacity-95'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {b.names[langKey]}
                            </span>
                            {active && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                            {b.descriptions[langKey]}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {onChangeDesignPreset && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      <Palette className="w-3.5 h-3.5" />
                      <span>{t.designGalleryTitle} ({DESIGN_PRESETS.length})</span>
                    </div>
                    <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-0.5 rounded-lg">
                      {(['all', 'dark', 'light'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setDesignFilter(f)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                            designFilter === f
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {f === 'all' ? t.filterAll : f === 'dark' ? t.filterDark : t.filterLight}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredDesigns.map((preset) => {
                      const isActive = designPreset === preset.id;
                      const langKey = (activeLang as 'uz_latn' | 'uz_cyrl' | 'ru' | 'en') || 'en';
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onChangeDesignPreset(preset.id)}
                          className={`text-left p-3 rounded-xl border transition-colors flex flex-col gap-2.5 ${
                            isActive
                              ? 'border-[var(--accent)] bg-black/5 dark:bg-white/10'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:opacity-95'
                          }`}
                        >
                          {/* Miniature UI Wireframe Preview */}
                          <div
                            className="w-full h-14 rounded-lg border border-black/15 dark:border-white/15 overflow-hidden flex"
                            style={{ backgroundColor: preset.swatches[0] }}
                          >
                            <div
                              className="w-1/4 h-full border-r border-black/10 dark:border-white/10 p-1.5 flex flex-col justify-between"
                              style={{ backgroundColor: preset.swatches[1] }}
                            >
                              <div className="w-full h-1.5 rounded-sm opacity-80" style={{ backgroundColor: preset.swatches[2] }} />
                              <div className="space-y-1">
                                <div className="w-4/5 h-1 rounded-sm bg-current opacity-25" />
                                <div className="w-3/5 h-1 rounded-sm bg-current opacity-15" />
                              </div>
                            </div>
                            <div className="flex-1 p-2 flex flex-col justify-between">
                              <div className="self-end w-2/5 h-2.5 rounded-full opacity-50" style={{ backgroundColor: preset.swatches[1] }} />
                              <div
                                className="w-full h-3.5 rounded-md border border-black/10 dark:border-white/10 flex items-center justify-end px-1"
                                style={{ backgroundColor: preset.swatches[1] }}
                              >
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: preset.swatches[2] }}
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {preset.names[langKey]}
                              </span>
                              {isActive && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                              {preset.descriptions[langKey]} · <span className="font-mono">{preset.fontLabel}</span>
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {onChangeUiSurface && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.surfaceTitle}
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {([
                      { id: 'soft', label: t.surfaceSoft },
                      { id: 'glass', label: t.surfaceGlass },
                      { id: 'crisp', label: t.surfaceCrisp },
                    ] as const).map((surf) => (
                      <button
                        key={surf.id}
                        type="button"
                        onClick={() => onChangeUiSurface(surf.id)}
                        className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors ${
                          uiSurface === surf.id
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {surf.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {onChangeChatDensity && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.layoutWidth}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeChatDensity('standard')}
                      className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors ${
                        chatDensity === 'standard'
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {t.widthStandard}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeChatDensity('wide')}
                      className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors ${
                        chatDensity === 'wide'
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {t.widthWide}
                    </button>
                  </div>
                </div>
              )}

              {onToggleTheme && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                    {t.appearance}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => theme !== 'light' && onToggleTheme()}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-medium transition-colors ${
                        theme === 'light'
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Sun className="w-4 h-4" />
                      <span>{t.lightLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => theme !== 'dark' && onToggleTheme()}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-medium transition-colors ${
                        theme === 'dark'
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Moon className="w-4 h-4" />
                      <span>{t.darkLabel}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'voice' && settings && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] mb-2">
                  <span>{t.voiceSpeed}</span>
                  <span className="font-mono tabular-nums">{settings.voice_speed}x</span>
                </div>
                <input
                  type="range"
                  min="0.7"
                  max="1.5"
                  step="0.1"
                  value={settings.voice_speed}
                  onChange={(e) => setSettings({ ...settings, voice_speed: parseFloat(e.target.value) })}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] mb-2">
                  <span>{t.voicePitch}</span>
                  <span className="font-mono tabular-nums">{settings.voice_pitch}</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="1.4"
                  step="0.1"
                  value={settings.voice_pitch}
                  onChange={(e) => setSettings({ ...settings, voice_pitch: parseFloat(e.target.value) })}
                  className="w-full accent-[var(--accent)]"
                />
              </div>
            </div>
          )}

          {activeTab === 'tools' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[var(--text-muted)] mb-2">{t.toolsHint}</p>

              {toolPerms.map((perm) => (
                <div
                  key={perm.id}
                  className="p-3 ui-card-shell bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-[var(--text-primary)] block truncate">
                      {perm.tool_name}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {perm.requires_confirmation ? t.confirmCheckpoint : t.directExec}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleTool(perm.id, !perm.is_enabled, perm.requires_confirmation)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                      perm.is_enabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-black/10 dark:bg-white/10 text-[var(--text-muted)]'
                    }`}
                  >
                    {perm.is_enabled ? t.enabledLabel : t.disabledLabel}
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 ui-card-shell bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)] block">{t.totalReq}</span>
                <span className="text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums mt-1 block">
                  {totalRequests.toLocaleString()}
                </span>
              </div>
              <div className="p-4 ui-card-shell bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)] block">{t.promptTok}</span>
                <span className="text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums mt-1 block">
                  {promptTokens.toLocaleString()}
                </span>
              </div>
              <div className="p-4 ui-card-shell bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)] block">{t.outputTok}</span>
                <span className="text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums mt-1 block">
                  {candidateTokens.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            {savedSuccess && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.saved}</span>
              </span>
            )}
            {saveError && <span className="text-xs text-red-600 dark:text-red-400">{saveError}</span>}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-semibold transition-opacity disabled:opacity-50"
            >
              {isSaving ? t.saving : t.save}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
