import React, { useState, useEffect, useMemo } from 'react';
import {
  Globe,
  Search,
  BookOpen,
  ExternalLink,
  Sparkles,
  RotateCcw,
  Library,
  Check,
  Database,
  Clock,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { SearchCitation, KnowledgeSource } from '../types';
import { api } from '../services/api';

interface GlobalResearchViewProps {
  onSendToChat?: (prompt: string) => void;
  language?: string;
}

type DomainBundle = 'all' | 'academic' | 'medical' | 'world' | 'books' | 'tech' | 'space';

export const GlobalResearchView: React.FC<GlobalResearchViewProps> = ({
  onSendToChat,
  language = 'en',
}) => {
  const [query, setQuery] = useState('');
  const [searchLang, setSearchLang] = useState<'en' | 'uz_latn' | 'ru'>('en');
  const [isSearching, setIsSearching] = useState(false);
  const [citations, setCitations] = useState<SearchCitation[]>([]);
  const [sourcesQueried, setSourcesQueried] = useState<string[]>([]);
  const [perSourceCounts, setPerSourceCounts] = useState<Record<string, number>>({});
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([]);
  const [selectedSources, setSelectedSources] = useState<string[]>([
    'wikipedia',
    'wikidata',
    'openalex',
    'arxiv',
    'crossref',
    'pubmed',
    'clinicaltrials',
    'doaj',
    'worldbank',
    'countries',
    'geography',
    'osm',
    'openlibrary',
    'archive',
    'github',
    'stackoverflow',
    'npm',
    'pypi',
    'nasa',
    'technews',
    'biodiversity',
    'cbu',
    'finance',
    'dictionary',
    'alquran',
  ]);
  const [activeBundle, setActiveBundle] = useState<DomainBundle>('all');
  const [activeResultFilter, setActiveResultFilter] = useState<string>('all');
  const [searchHistory, setSearchHistory] = useState<any[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const isUzLat = language === 'uz_latn';
  const isUzCyr = language === 'uz_cyrl';
  const isRu = language === 'ru';

  const domainBundles: Array<{
    id: DomainBundle;
    label: string;
    categories: string[];
  }> = [
    {
      id: 'all',
      label: isUzLat ? 'Barchasi' : isUzCyr ? 'Барчаси' : isRu ? 'Все источники' : 'All Sources',
      categories: ['encyclopedia', 'academic', 'medical', 'economics', 'geography', 'books', 'code', 'space', 'tech', 'biodiversity'],
    },
    {
      id: 'academic',
      label: isUzLat ? 'Ilm-fan' : isUzCyr ? 'Илм-фан' : isRu ? 'Наука' : 'Science',
      categories: ['encyclopedia', 'academic'],
    },
    {
      id: 'medical',
      label: isUzLat ? 'Tibbiyot' : isUzCyr ? 'Тиббиёт' : isRu ? 'Медицина' : 'Medicine & Trials',
      categories: ['medical', 'biodiversity'],
    },
    {
      id: 'world',
      label: isUzLat ? 'Valyuta & Ob-havo' : isUzCyr ? 'Валюта & Об-ҳаво' : isRu ? 'Курсы и погода' : 'CBU, FX & Weather',
      categories: ['economics', 'geography'],
    },
    {
      id: 'books',
      label: isUzLat ? 'Kitoblar & Arxiv' : isUzCyr ? 'Китоблар & Архив' : isRu ? 'Книги и Архивы' : 'Books & Archives',
      categories: ['books', 'encyclopedia'],
    },
    {
      id: 'tech',
      label: isUzLat ? 'Kod & Paketlar' : isUzCyr ? 'Код & Пакетлар' : isRu ? 'Код и пакеты' : 'Code & Packages',
      categories: ['code', 'tech'],
    },
    {
      id: 'space',
      label: isUzLat ? 'Kosmos' : isUzCyr ? 'Космос' : isRu ? 'Космос' : 'Space',
      categories: ['space'],
    },
  ];

  const t = {
    title: isUzLat
      ? 'Jahon Maʼlumotlar Bazalari'
      : isUzCyr
      ? 'Жаҳон Маълумотлар Базалари'
      : isRu
      ? 'Мировые базы знаний'
      : 'World Knowledge Databases',
    subtitle: isUzLat
      ? 'Xalqaro ilmiy, moliyaviy, tibbiyot, xarita va dasturlash maʼlumotlar bazalari'
      : isUzCyr
      ? 'Халқаро илмий, молиявий, тиббиёт, харита ва дастурлаш маълумотлар базалари'
      : isRu
      ? 'Международные базы науки, финансов, медицины, карт и разработки'
      : 'Global archives across science, currency rates, medicine, maps & engineering',
    placeholder: isUzLat
      ? 'Mavzu, dollar kursi, ob-havo, kitob, dori yoki kod nomini kiriting...'
      : isUzCyr
      ? 'Мавзу, доллар курси, об-ҳаво, китоб, дори ёки код номини киритинг...'
      : isRu
      ? 'Введите тему, курс валют, погоду, книгу или пакет...'
      : 'Search global archives (FX rates, weather, research, books, code)...',
    searchBtn: isUzLat ? 'Qidirish' : isUzCyr ? 'Қидириш' : isRu ? 'Поиск' : 'Search',
    searchingBtn: isUzLat ? 'Qidirilmoqda...' : isUzCyr ? 'Қидирилмоқда...' : isRu ? 'Поиск...' : 'Searching...',
    synthesize: isUzLat
      ? 'AI bilan tahlil qilish'
      : isUzCyr
      ? 'AI билан таҳлил қилиш'
      : isRu
      ? 'Анализ в чате'
      : 'Synthesize in Chat',
    recent: isUzLat ? 'Soʻnggi qidiruvlar' : isUzCyr ? 'Сўнгги қидирувлар' : isRu ? 'Недавние запросы' : 'Recent Searches',
    connectedSources: isUzLat ? 'Ulangan manbalar' : isUzCyr ? 'Уланган манбалар' : isRu ? 'Подключённые источники' : 'Connected Sources',
    selectAll: isUzLat ? 'Barchasini tanlash' : isUzCyr ? 'Барчасини танлаш' : isRu ? 'Выбрать все' : 'Select all',
    unselectAll: isUzLat ? 'Bekor qilish' : isUzCyr ? 'Бекор қилиш' : isRu ? 'Снять всё' : 'Unselect all',
    pickOneError: isUzLat
      ? 'Kamida bitta maʼlumotlar bazasini tanlang.'
      : isUzCyr
      ? 'Камида битта маълумотлар базасини танланг.'
      : isRu
      ? 'Выберите хотя бы один источник.'
      : 'Select at least one database to query.',
    verifiedHeader: isUzLat
      ? 'Tasdiqlangan natijalar:'
      : isUzCyr
      ? 'Тасдиқланган натижалар:'
      : isRu
      ? 'Проверенные результаты:'
      : 'Verified Results for',
    directoryHeader: isUzLat
      ? 'Jonli Xalqaro Maʼlumotlar Katalogi'
      : isUzCyr
      ? 'Жонли Халқаро Маълумотлар Каталоги'
      : isRu
      ? 'Каталог открытых мировых баз'
      : 'Live Global Knowledge Directory',
    directorySub: isUzLat
      ? 'Parallel qidiruv uchun tayyor xalqaro ochiq manbalar'
      : isUzCyr
      ? 'Параллел қидирув учун тайёр халқаро очиқ манбалар'
      : isRu
      ? 'Международные открытые API готовы к параллельному поиску'
      : 'International live APIs ready for parallel search',
    recordsFound: isUzLat ? 'yozuv topildi' : isUzCyr ? 'ёзув топилди' : isRu ? 'записей найдено' : 'records retrieved',
    allFilter: isUzLat ? 'Barchasi' : isUzCyr ? 'Барчаси' : isRu ? 'Все' : 'All',
    relevance: isUzLat ? 'moslik' : isUzCyr ? 'мослик' : isRu ? 'релевантность' : 'relevance',
    askAi: isUzLat ? 'UmidjonAi dan soʻrash' : isUzCyr ? 'UmidjonAi дан сўраш' : isRu ? 'Спросить UmidjonAi' : 'Ask UmidjonAi',
    openSource: isUzLat ? 'Manbani ochish' : isUzCyr ? 'Манбани очиш' : isRu ? 'Открыть источник' : 'Open source',
    trySample: isUzLat ? 'Namuna qidiruvlar' : isUzCyr ? 'Намуна қидирувлар' : isRu ? 'Примеры запросов' : 'Suggested Research Queries',
    allCatalog: isUzLat ? 'Faol manbalar roʻyxati' : isUzCyr ? 'Фаол манбалар рўйхати' : isRu ? 'Реестр активных источников' : 'Active Global Directory',
    liveProtocol: 'REST / XML / JSON API',
    dismiss: isUzLat ? 'Yopish' : isUzCyr ? 'Ёпиш' : isRu ? 'Закрыть' : 'Dismiss',
    emptyResults: isUzLat
      ? 'Mos natijalar topilmadi. Kalit soʻzlarni kengaytiring yoki tilni Global EN ga oʻzgartiring.'
      : isUzCyr
      ? 'Мос натижалар топилмади. Калит сўзларни кенгайтиринг ёки тилни Global EN га ўзгартиринг.'
      : isRu
      ? 'Совпадения не найдены. Уточните запрос или переключите язык поиска на Global EN.'
      : 'No matching records returned. Try broadening your keywords or switching query language to Global EN.',
  };

  useEffect(() => {
    loadSourcesAndHistory();
  }, []);

  const loadSourcesAndHistory = async () => {
    try {
      const [sources, history] = await Promise.all([api.getKnowledgeSources(), api.getSearchHistory()]);
      setKnowledgeSources(sources);
      if (Array.isArray(sources) && sources.length > 0 && selectedSources.length === 0) {
        setSelectedSources(sources.map((s) => s.key));
      }
      setSearchHistory(history || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSearch = async (e?: React.FormEvent, customQuery?: string, overrideSources?: string[]) => {
    if (e) e.preventDefault();
    const q = (customQuery ?? query).trim();
    if (!q) return;

    const targetSources = overrideSources || selectedSources;
    if (targetSources.length === 0) {
      setSearchError(t.pickOneError);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setActiveResultFilter('all');

    try {
      const res = await api.searchGlobalKnowledge(q, searchLang, targetSources);
      setCitations(res.citations || []);
      setSourcesQueried(res.sourcesQueried || []);
      setPerSourceCounts(res.perSourceCounts || {});
      setDurationMs(res.durationMs ?? null);
      await loadSourcesAndHistory();
    } catch (err: any) {
      setSearchError(err.message || 'Global search failed');
    } finally {
      setIsSearching(false);
    }
  };

  const applyDomainBundle = (bundleId: DomainBundle) => {
    setActiveBundle(bundleId);
    const bundle = domainBundles.find((b) => b.id === bundleId);
    if (!bundle) return;
    const keys = knowledgeSources
      .filter((ks) => bundle.categories.includes(ks.category))
      .map((ks) => ks.key);
    if (keys.length > 0) setSelectedSources(keys);
  };

  const toggleSource = (key: string) => {
    setSelectedSources((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  const filteredCitations = useMemo(() => {
    if (activeResultFilter === 'all') return citations;
    return citations.filter((c) => c.source === activeResultFilter);
  }, [citations, activeResultFilter]);

  const resultSourceNames = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of citations) {
      counts[c.source] = (counts[c.source] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [citations]);

  const sampleSearches = [
    {
      label: isUzLat ? 'Oʻzbekiston Iqtisodiyoti' : isUzCyr ? 'Ўзбекистон Иқтисодиёти' : isRu ? 'Экономика Узбекистана' : 'Uzbekistan Economy & Profile',
      query: 'Uzbekistan population economy GDP Tashkent',
      domain: 'World Bank · REST Countries · Open-Meteo · Wikipedia',
    },
    {
      label: isUzLat ? 'LLM va AI Tadqiqotlari' : isUzCyr ? 'LLM ва AI Тадқиқотлари' : isRu ? 'Исследования LLM и ИИ' : 'Transformer & LLM Research',
      query: 'transformer attention architecture large language models',
      domain: 'OpenAlex · arXiv · Crossref · GitHub',
    },
    {
      label: isUzLat ? 'CRISPR Tibbiy Tadqiqotlar' : isUzCyr ? 'CRISPR Тиббий Тадқиқотлар' : isRu ? 'Клинические исследования CRISPR' : 'CRISPR Gene Therapy Trials',
      query: 'CRISPR Cas9 clinical gene therapy',
      domain: 'PubMed · DOAJ · OpenAlex',
    },
    {
      label: isUzLat ? 'Al-Xorazmiy Merosi' : isUzCyr ? 'Ал-Хоразмий Мероси' : isRu ? 'Наследие Аль-Хорезми' : 'Al-Khwarizmi Books & Heritage',
      query: 'Al-Khwarizmi algebra astronomy',
      domain: 'Open Library · Wikidata · Wikipedia',
    },
    {
      label: isUzLat ? 'James Webb Teleskopi' : isUzCyr ? 'James Webb Телескопи' : isRu ? 'Телескоп Джеймса Уэбба' : 'James Webb Space Telescope',
      query: 'James Webb Space Telescope exoplanet',
      domain: 'NASA · OpenAlex · Wikipedia',
    },
    {
      label: isUzLat ? 'Qor Qoploni (Biologiya)' : isUzCyr ? 'Қор Қоплони (Биология)' : isRu ? 'Снежный барс (Таксономия)' : 'Snow Leopard Taxonomy',
      query: 'Panthera uncia',
      domain: 'GBIF · Wikipedia · Wikidata',
    },
  ];

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full ui-canvas-ambient text-[var(--text-primary)] overflow-hidden">
      {/* Left Sidebar: Controller & Database Selection */}
      <div className="w-full lg:w-[370px] border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col shrink-0 overflow-y-auto">
        <div className="p-4 sm:p-5 space-y-4">
          {/* Title */}
          <div>
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <Globe className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <h2 className="font-display text-sm sm:text-base font-bold tracking-tight">{t.title}</h2>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              {t.subtitle}
            </p>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.placeholder}
                className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-9 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={searchLang}
                onChange={(e) => setSearchLang(e.target.value as any)}
                className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-2.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                title="Query Language"
              >
                <option value="en">Global EN</option>
                <option value="uz_latn">O&apos;zbek UZ</option>
                <option value="ru">Русский RU</option>
              </select>

              <button
                type="submit"
                disabled={isSearching || !query.trim()}
                className="flex-1 py-2 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {isSearching ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.searchingBtn}</span>
                  </>
                ) : (
                  <>
                    <Search className="w-3.5 h-3.5" />
                    <span>{t.searchBtn}</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Domain Bundles (Segmented Filter Controls) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-primary)] tabular-nums">
                {t.connectedSources} ({selectedSources.length}/{knowledgeSources.length || selectedSources.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedSources(
                    selectedSources.length === knowledgeSources.length
                      ? []
                      : knowledgeSources.map((s) => s.key)
                  )
                }
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] underline-offset-2 hover:underline"
              >
                {selectedSources.length === knowledgeSources.length ? t.unselectAll : t.selectAll}
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {domainBundles.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => applyDomainBundle(b.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeBundle === b.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Source Registry */}
          <div className="space-y-1.5">
            {knowledgeSources.map((ks) => {
              const isSelected = selectedSources.includes(ks.key);
              return (
                <button
                  key={ks.id}
                  type="button"
                  onClick={() => toggleSource(ks.key)}
                  className={`w-full text-left px-3 py-2 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[var(--bg-surface)] border-[var(--accent)]/40 text-[var(--text-primary)]'
                      : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate">{ks.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5 tabular-nums">
                      {ks.source_type} · {ks.coverage}
                    </div>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[var(--accent)] border-transparent text-[var(--accent-fg)]'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Recent Search History */}
          {searchHistory.length > 0 && (
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Clock className="w-3.5 h-3.5" />
                <span>{t.recent}</span>
              </div>
              {searchHistory.slice(0, 4).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setQuery(h.query);
                    handleSearch(undefined, h.query);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-xs text-[var(--text-primary)] flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="truncate">{h.query}</span>
                  <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
                    {h.results_count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Workspace: Results Grid & Multi-Database Directory */}
      <div className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl w-full mx-auto space-y-5">
          {/* Top Bar Summary */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                  {citations.length > 0
                    ? `${t.verifiedHeader} "${query}"`
                    : t.directoryHeader}
                </h3>
                <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                  {citations.length > 0
                    ? `${citations.length} ${t.recordsFound}${
                        durationMs ? ` · ${durationMs} ms` : ''
                      }`
                    : t.directorySub}
                </p>
              </div>
            </div>

            {citations.length > 0 && onSendToChat && (
              <button
                type="button"
                onClick={() => {
                  const synthesisPrompt = `Synthesize and cross-verify these live records retrieved from global databases (${sourcesQueried.join(
                    ', '
                  )}) regarding "${query}":\n\n${citations
                    .slice(0, 14)
                    .map(
                      (c, i) =>
                        `[${i + 1}] [${c.source}] ${c.title}: ${c.snippet} (URL: ${c.url})`
                    )
                    .join('\n')}`;
                  onSendToChat(synthesisPrompt);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.synthesize}</span>
              </button>
            )}
          </div>

          {/* Inline Error State */}
          {searchError && (
            <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300 flex items-center justify-between gap-3">
              <span>{searchError}</span>
              <button
                type="button"
                onClick={() => setSearchError(null)}
                className="font-medium underline shrink-0"
              >
                {t.dismiss}
              </button>
            </div>
          )}

          {/* Per-Source Interactive Result Filter Tabs */}
          {citations.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveResultFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                  activeResultFilter === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.allFilter} ({citations.length})
              </button>
              {resultSourceNames.map(([srcName, count]) => (
                <button
                  key={srcName}
                  type="button"
                  onClick={() => setActiveResultFilter(srcName)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                    activeResultFilter === srcName
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {srcName} ({count})
                </button>
              ))}
            </div>
          )}

          {/* Loading Placeholders */}
          {isSearching && (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="p-4 ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5 opacity-70"
                >
                  <div className="h-3 w-48 bg-black/10 dark:bg-white/10 rounded" />
                  <div className="h-4 w-3/4 bg-black/10 dark:bg-white/10 rounded" />
                  <div className="h-3 w-full bg-black/10 dark:bg-white/10 rounded" />
                </div>
              ))}
            </div>
          )}

          {/* Populated Results List */}
          {!isSearching && filteredCitations.length > 0 && (
            <div className="space-y-3">
              {filteredCitations.map((c, idx) => (
                <article
                  key={`${c.url}-${idx}`}
                  style={{ animationDelay: `${Math.min(idx, 6) * 35}ms` }}
                  className="animate-umidjon-enter p-4 ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]/40 transition-colors space-y-2"
                >
                  {/* Unboxed Metadata Line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] tabular-nums">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {c.source}
                      </span>
                      {c.category && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{c.category}</span>
                        </>
                      )}
                      {c.authorOrJournal && c.authorOrJournal !== c.source && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-xs">{c.authorOrJournal}</span>
                        </>
                      )}
                      {c.publishedDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{c.publishedDate}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      {c.metric && (
                        <>
                          <span className="text-[var(--text-primary)] font-medium">
                            {c.metric}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{Math.round(c.score * 100)}% {t.relevance}</span>
                    </div>
                  </div>

                  {/* Primary Title */}
                  <h4 className="font-display text-sm font-semibold text-[var(--text-primary)] leading-snug">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline underline-offset-2 inline-flex items-center gap-1"
                    >
                      <span>{c.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    </a>
                  </h4>

                  {/* Snippet */}
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {c.snippet}
                  </p>

                  {/* Footer Actions */}
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] font-mono text-[var(--text-muted)] truncate max-w-md">
                      {c.doi ? `DOI: ${c.doi}` : c.url}
                    </span>

                    <div className="flex items-center gap-3 shrink-0">
                      {onSendToChat && (
                        <button
                          type="button"
                          onClick={() =>
                            onSendToChat(
                              `Explain and analyze this verified ${c.source} record in detail:\n\nTitle: ${c.title}\nSource: ${c.source}\nSummary: ${c.snippet}\nURL: ${c.url}`
                            )
                          }
                          className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          {t.askAi}
                        </button>
                      )}
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:underline"
                      >
                        <span>{t.openSource}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Empty / Launchpad State */}
          {!isSearching && citations.length === 0 && (
            <div className="space-y-6">
              {/* Sample Multi-Database Queries */}
              <div>
                <h4 className="font-display text-xs font-semibold text-[var(--text-muted)] mb-2.5">
                  {t.trySample}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {sampleSearches.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        setQuery(s.query);
                        handleSearch(undefined, s.query);
                      }}
                      className="text-left p-3.5 ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]/50 transition-colors space-y-1"
                    >
                      <div className="font-display text-xs font-semibold text-[var(--text-primary)]">
                        {s.label}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                        {s.domain}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Complete Connected Global Databases Directory */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="font-display text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5" />
                    <span>{t.allCatalog}</span>
                  </h4>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">{t.liveProtocol}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {knowledgeSources.map((ks) => (
                    <div
                      key={ks.id}
                      className="p-3.5 ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {ks.name}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                          {ks.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {ks.source_type}
                      </p>
                      <p className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums pt-0.5 opacity-80">
                        {ks.coverage} · {ks.rate_limit}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {sourcesQueried.length > 0 && (
                <div className="p-6 text-center ui-card-shell border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-muted)]">
                  <Library className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  {t.emptyResults}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
