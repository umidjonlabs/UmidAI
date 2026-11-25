import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  KeyRound,
  Link2,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Table,
  Terminal,
  X,
} from 'lucide-react';
import { DatabaseHealth, DatabaseStats, VectorSearchResult } from '../types';
import { api } from '../services/api';

interface DatabaseInspectorViewProps {
  language?: string;
}

type WorkspaceTab = 'data' | 'schema' | 'vector';

export const DatabaseInspectorView: React.FC<DatabaseInspectorViewProps> = ({ language = 'en' }) => {
  const [tableStats, setTableStats] = useState<DatabaseStats>({});
  const [selectedTable, setSelectedTable] = useState<string>('knowledge_sources');
  const [tableRows, setTableRows] = useState<any[]>([]);
  const [health, setHealth] = useState<DatabaseHealth | null>(null);
  const [sqlQuery, setSqlQuery] = useState<string>(
    'SELECT key, name, category, status FROM knowledge_sources ORDER BY category ASC LIMIT 12;'
  );
  const [queryResult, setQueryResult] = useState<any>(null);
  const [queryHistory, setQueryHistory] = useState<string[]>([]);
  const [isRunningQuery, setIsRunningQuery] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportingDb, setIsExportingDb] = useState(false);

  // Explorer controls
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('data');
  const [tableFilter, setTableFilter] = useState('');
  const [rowSearch, setRowSearch] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);

  // Row inspector modal
  const [inspectedRow, setInspectedRow] = useState<Record<string, any> | null>(null);
  const [copiedRowJson, setCopiedRowJson] = useState(false);

  // Vector Search Workbench
  const [vectorQuery, setVectorQuery] = useState('TypeScript vector memory');
  const [vectorTopK, setVectorTopK] = useState(8);
  const [vectorResults, setVectorResults] = useState<VectorSearchResult[]>([]);
  const [vectorDurationMs, setVectorDurationMs] = useState<number | null>(null);
  const [isSearchingVectors, setIsSearchingVectors] = useState(false);
  const [vectorError, setVectorError] = useState<string | null>(null);

  const isUzLat = language === 'uz_latn';
  const isUzCyr = language === 'uz_cyrl';
  const isRu = language === 'ru';

  const tablesList = Object.keys(tableStats);

  const filteredTables = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return tablesList;
    return tablesList.filter((name) => name.toLowerCase().includes(q));
  }, [tablesList, tableFilter]);

  const t = {
    title: isUzLat
      ? 'Maʼlumotlar bazasi studiyasi'
      : isUzCyr
      ? 'Маълумотлар базаси студияси'
      : isRu
      ? 'Студия базы данных'
      : 'Database Studio & Engine',
    subtitle: isUzLat
      ? `PostgreSQL mos · pgvector Kosinus indeksi · ${tablesList.length || 19} ta jadval · Atomik yozish`
      : isUzCyr
      ? `PostgreSQL мос · pgvector Косинус индекси · ${tablesList.length || 19} та жадвал · Атомик ёзиш`
      : isRu
      ? `PostgreSQL-совместимая · pgvector · ${tablesList.length || 19} таблиц · Атомарная запись`
      : `PostgreSQL-Compatible · pgvector Cosine Index · ${tablesList.length || 19} Normalized Tables · Atomic Storage`,
    statusLabel: isUzLat ? 'Holat:' : isUzCyr ? 'Ҳолат:' : isRu ? 'Статус:' : 'Status:',
    tablesLabel: isUzLat ? 'Jadvallar:' : isUzCyr ? 'Жадваллар:' : isRu ? 'Таблицы:' : 'Tables:',
    recordsLabel: isUzLat ? 'Yozuvlar:' : isUzCyr ? 'Ёзувлар:' : isRu ? 'Записи:' : 'Records:',
    vectorsLabel: isUzLat ? 'Vektorlar:' : isUzCyr ? 'Векторлар:' : isRu ? 'Векторы:' : 'Vectors:',
    sizeLabel: isUzLat ? 'Hajm:' : isUzCyr ? 'Ҳажм:' : isRu ? 'Размер:' : 'Size:',
    refresh: isUzLat ? 'Yangilash' : isUzCyr ? 'Янгилаш' : isRu ? 'Обновить' : 'Refresh',
    backupBtn: isUzLat ? 'Zaxira (.json)' : isUzCyr ? 'Захира (.json)' : isRu ? 'Бэкап (.json)' : 'Backup (.json)',
    searchTables: isUzLat ? 'Jadval qidirish...' : isUzCyr ? 'Жадвал қидириш...' : isRu ? 'Поиск таблиц...' : 'Filter tables...',
    schemaHeader: isUzLat ? 'Jadvallar sxemasi' : isUzCyr ? 'Жадваллар схемаси' : isRu ? 'Схема таблиц' : 'Tables Explorer',
    vectorOn: isUzLat ? 'pgvector FAOL' : isUzCyr ? 'pgvector ФАОЛ' : isRu ? 'pgvector ВКЛ' : 'pgvector ON',
    consoleTitle: isUzLat ? 'SQL Soʻrov Konsoli' : isUzCyr ? 'SQL Сўров Консоли' : isRu ? 'Консоль SQL-запросов' : 'SQL Query Console',
    consoleHint: isUzLat ? 'Ctrl+Enter — bajarish' : isUzCyr ? 'Ctrl+Enter — бажариш' : isRu ? 'Ctrl+Enter — выполнить' : 'Ctrl+Enter to run',
    presets: isUzLat ? 'Andozalar:' : isUzCyr ? 'Андозалар:' : isRu ? 'Шаблоны:' : 'Presets:',
    historyLabel: isUzLat ? 'Tarix:' : isUzCyr ? 'Тарих:' : isRu ? 'История:' : 'History:',
    execute: isUzLat ? 'Bajarish' : isUzCyr ? 'Бажариш' : isRu ? 'Выполнить' : 'Execute',
    rowsReturned: isUzLat ? 'Natija:' : isUzCyr ? 'Натижа:' : isRu ? 'Строк:' : 'Returned:',
    affectedLabel: isUzLat ? 'Oʻzgardi:' : isUzCyr ? 'Ўзгарди:' : isRu ? 'Изменено:' : 'Affected:',
    errorPrefix: isUzLat ? 'Xatolik:' : isUzCyr ? 'Хатолик:' : isRu ? 'Ошибка:' : 'Error:',
    tabData: isUzLat ? 'Maʼlumotlar' : isUzCyr ? 'Маълумотлар' : isRu ? 'Данные' : 'Data Explorer',
    tabSchema: isUzLat ? 'Sxema (DDL)' : isUzCyr ? 'Схема (DDL)' : isRu ? 'Схема (DDL)' : 'Schema Blueprint',
    tabVector: isUzLat ? 'Vektor qidiruvi' : isUzCyr ? 'Вектор қидируви' : isRu ? 'Векторный поиск' : 'Vector Index (pgvector)',
    searchRows: isUzLat ? 'Qatorlardan qidirish...' : isUzCyr ? 'Қаторлардан қидириш...' : isRu ? 'Фильтр строк...' : 'Filter rows...',
    exportCsv: 'CSV',
    exportJson: 'JSON',
    rowsUnit: isUzLat ? 'qator' : isUzCyr ? 'қатор' : isRu ? 'строк' : 'rows',
    emptyRows: isUzLat
      ? 'Ushbu jadvalda hozircha yozuvlar yoʻq.'
      : isUzCyr
      ? 'Ушбу жадвалда ҳозирча ёзувлар йўқ.'
      : isRu
      ? 'В этой таблице пока нет записей.'
      : 'No records stored in this table yet.',
    definedCols: isUzLat ? 'Belgilangan ustunlar:' : isUzCyr ? 'Белгиланган устунлар:' : isRu ? 'Столбцы схемы:' : 'Defined columns:',
    colOrdinal: '#',
    colName: isUzLat ? 'Ustun nomi' : isUzCyr ? 'Устун номи' : isRu ? 'Столбец' : 'Column',
    colType: isUzLat ? 'Maʼlumot turi' : isUzCyr ? 'Маълумот тури' : isRu ? 'Тип данных' : 'SQL Type',
    colConstraint: isUzLat ? 'Cheklovlar' : isUzCyr ? 'Чекловлар' : isRu ? 'Ограничения' : 'Constraint',
    runDescribe: isUzLat ? 'SQL DESCRIBE' : isUzCyr ? 'SQL DESCRIBE' : isRu ? 'SQL DESCRIBE' : 'Run DESCRIBE',
    rowInspectorTitle: isUzLat ? 'Qator tafsilotlari' : isUzCyr ? 'Қатор тафсилотлари' : isRu ? 'Инспектор записи' : 'Row Inspector',
    copyJson: isUzLat ? 'JSON nusxalash' : isUzCyr ? 'JSON нусхалаш' : isRu ? 'Копировать JSON' : 'Copy JSON',
    copied: isUzLat ? 'Nusxalandi' : isUzCyr ? 'Нусхаланди' : isRu ? 'Скопировано' : 'Copied',
    vectorPlaceholder: isUzLat
      ? 'Semantik qidiruv matnini kiriting (masalan: TypeScript, iqtisodiyot, API)...'
      : isUzCyr
      ? 'Семантик қидирув матнини киритинг (масалан: TypeScript, иқтисодиёт, API)...'
      : isRu
      ? 'Введите запрос для семантического поиска...'
      : 'Enter semantic query to rank memories & RAG chunks by cosine similarity...',
    vectorSearchBtn: isUzLat ? 'Vektor boʻyicha izlash' : isUzCyr ? 'Вектор бўйича излаш' : isRu ? 'Поиск по вектору' : 'Search Vectors',
    similarity: isUzLat ? 'Oʻxshashlik' : isUzCyr ? 'Ўхшашлик' : isRu ? 'Сходство' : 'Cosine Score',
    noVectorResults: isUzLat
      ? 'Vektorli yozuvlar topilmadi.'
      : isUzCyr
      ? 'Векторли ёзувлар топилмади.'
      : isRu
      ? 'Векторные записи не найдены.'
      : 'No indexed vector records found.',
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const loadDatabaseMetadata = async () => {
    setIsLoading(true);
    try {
      const [stats, healthData] = await Promise.all([api.getDatabaseTables(), api.getDatabaseHealth()]);
      setTableStats(stats);
      setHealth(healthData);
      const targetTable = stats[selectedTable] ? selectedTable : Object.keys(stats)[0];
      if (targetTable) {
        await inspectTable(targetTable, false);
      }
    } catch (e) {
      console.error('Failed to load DB stats', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDatabaseMetadata();
  }, []);

  useEffect(() => {
    if (!inspectedRow) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedRow(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedRow]);

  const inspectTable = async (tableName: string, updateSql = true) => {
    setSelectedTable(tableName);
    setRowSearch('');
    setSortConfig(null);
    const previewQuery = `SELECT * FROM ${tableName} LIMIT 50;`;
    if (updateSql) {
      setSqlQuery(previewQuery);
    }
    try {
      const res = await api.runDatabaseQuery(previewQuery);
      if (res.success && res.rows) {
        setTableRows(res.rows);
        if (updateSql) {
          setQueryResult(res);
        }
      }
    } catch (e) {
      console.error('Failed to load table rows', e);
    }
  };

  const executeQueryText = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setIsRunningQuery(true);
    setSqlQuery(trimmed);
    try {
      const res = await api.runDatabaseQuery(trimmed);
      setQueryResult(res);
      setQueryHistory((prev) => [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, 6));
      if (res.success && res.rows) {
        setTableRows(res.rows);
        setSortConfig(null);
        setRowSearch('');
        setActiveTab('data');
      }
      // Refresh counts if mutation succeeded
      if (res.success && typeof res.affected === 'number') {
        const [stats, healthData] = await Promise.all([api.getDatabaseTables(), api.getDatabaseHealth()]);
        setTableStats(stats);
        setHealth(healthData);
      }
    } catch (e: any) {
      setQueryResult({ success: false, error: e.message });
    } finally {
      setIsRunningQuery(false);
    }
  };

  const handleExecuteSql = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await executeQueryText(sqlQuery);
  };

  const handleVectorSearch = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const q = (customQuery ?? vectorQuery).trim();
    if (!q) return;
    if (customQuery !== undefined) setVectorQuery(customQuery);
    setIsSearchingVectors(true);
    setVectorError(null);
    try {
      const res = await api.searchDatabaseVectors(q, vectorTopK);
      setVectorResults(res.results || []);
      setVectorDurationMs(res.durationMs ?? null);
    } catch (err: any) {
      setVectorError(err.message || 'Vector search failed');
    } finally {
      setIsSearchingVectors(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'vector' && vectorResults.length === 0 && !isSearchingVectors) {
      handleVectorSearch();
    }
  }, [activeTab]);

  const handleExportFullBackup = async () => {
    setIsExportingDb(true);
    try {
      const snapshot = await api.exportDatabaseBackup();
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `umidjonai_database_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Database backup export failed', err);
    } finally {
      setIsExportingDb(false);
    }
  };

  const processedRows = useMemo(() => {
    let rows = [...tableRows];
    const q = rowSearch.trim().toLowerCase();
    if (q) {
      rows = rows.filter((row) =>
        Object.values(row).some((val) => {
          const text = typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val ?? '');
          return text.toLowerCase().includes(q);
        })
      );
    }
    if (sortConfig) {
      const { key, dir } = sortConfig;
      rows.sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        if (av === bv) return 0;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        if (typeof av === 'number' && typeof bv === 'number') {
          return dir === 'asc' ? av - bv : bv - av;
        }
        const sa = typeof av === 'object' ? JSON.stringify(av) : String(av);
        const sb = typeof bv === 'object' ? JSON.stringify(bv) : String(bv);
        return dir === 'asc' ? sa.localeCompare(sb) : sb.localeCompare(sa);
      });
    }
    return rows;
  }, [tableRows, rowSearch, sortConfig]);

  const toggleSort = (col: string) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== col) return { key: col, dir: 'asc' };
      if (prev.dir === 'asc') return { key: col, dir: 'desc' };
      return null;
    });
  };

  const exportRowsAsJson = () => {
    if (processedRows.length === 0) return;
    const blob = new Blob([JSON.stringify(processedRows, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTable || 'query'}_rows.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportRowsAsCsv = () => {
    if (processedRows.length === 0) return;
    const cols = Object.keys(processedRows[0]);
    const escapeCsv = (val: any) => {
      const str = typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const csvLines = [cols.map(escapeCsv).join(','), ...processedRows.map((r) => cols.map((c) => escapeCsv(r[c])).join(','))];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTable || 'query'}_rows.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyInspectedRow = async () => {
    if (!inspectedRow) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(inspectedRow, null, 2));
      setCopiedRowJson(true);
      setTimeout(() => setCopiedRowJson(false), 1800);
    } catch (e) {
      console.error('Copy failed', e);
    }
  };

  const selectedSchema = tableStats[selectedTable]?.schema || [];
  const columnKeys = tableRows.length > 0 ? Object.keys(tableRows[0]) : [];

  const sqlPresets = [
    { label: 'SHOW TABLES', sql: 'SHOW TABLES;' },
    {
      label: 'user_memories (ranked)',
      sql: 'SELECT category, content, importance, verified FROM user_memories ORDER BY importance DESC LIMIT 20;',
    },
    {
      label: 'economics sources',
      sql: "SELECT key, name, source_type, status FROM knowledge_sources WHERE category = 'economics' ORDER BY key ASC;",
    },
    {
      label: 'COUNT(sources)',
      sql: 'SELECT COUNT(*) AS total_sources FROM knowledge_sources;',
    },
    {
      label: `DESCRIBE ${selectedTable}`,
      sql: `DESCRIBE ${selectedTable};`,
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full ui-canvas-ambient text-[var(--text-primary)] overflow-hidden">
      {/* Top Health & Storage Telemetry Bar */}
      <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center space-x-3">
          <div className="p-2 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent)]">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight">
              {t.title}
            </h2>
            <p className="text-xs text-[var(--text-muted)] tabular-nums">{t.subtitle}</p>
          </div>
        </div>

        {/* Live Telemetry & Actions */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
          {health && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--text-muted)]">
              <span>
                {t.statusLabel} <strong className="text-emerald-600 dark:text-emerald-400">{health.status}</strong>
              </span>
              <span className="text-[var(--border-subtle)]" aria-hidden="true">·</span>
              <span>
                {t.tablesLabel} <strong className="text-[var(--text-primary)]">{tablesList.length}</strong>
              </span>
              {typeof health.total_records === 'number' && (
                <>
                  <span className="text-[var(--border-subtle)]" aria-hidden="true">·</span>
                  <span>
                    {t.recordsLabel} <strong className="text-[var(--text-primary)]">{health.total_records}</strong>
                  </span>
                </>
              )}
              {typeof health.vectors_indexed === 'number' && (
                <>
                  <span className="text-[var(--border-subtle)]" aria-hidden="true">·</span>
                  <span>
                    {t.vectorsLabel} <strong className="text-[var(--text-primary)]">{health.vectors_indexed}</strong>
                  </span>
                </>
              )}
              {typeof health.storage_bytes === 'number' && (
                <>
                  <span className="text-[var(--border-subtle)]" aria-hidden="true">·</span>
                  <span>
                    {t.sizeLabel} <strong className="text-[var(--text-primary)]">{formatBytes(health.storage_bytes)}</strong>
                  </span>
                </>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportFullBackup}
              disabled={isExportingDb}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-primary)] border border-[var(--border-subtle)] flex items-center gap-1.5 transition-colors disabled:opacity-50"
              title={t.backupBtn}
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="text-[11px] font-sans font-medium">{t.backupBtn}</span>
            </button>

            <button
              type="button"
              onClick={loadDatabaseMetadata}
              className="p-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-black/5 dark:hover:bg-white/10 text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
              title={t.refresh}
              aria-label={t.refresh}
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Sidebar: Tables Explorer */}
        <div className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3 sm:p-4 flex flex-col overflow-hidden shrink-0 max-h-60 lg:max-h-none">
          <div className="flex items-center justify-between mb-2.5 px-1 shrink-0">
            <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
              {t.schemaHeader} ({filteredTables.length}/{tablesList.length})
            </span>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">{t.vectorOn}</span>
          </div>

          <div className="relative mb-2.5 shrink-0">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              placeholder={t.searchTables}
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-7 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {tableFilter && (
              <button
                type="button"
                onClick={() => setTableFilter('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Clear table filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
            {filteredTables.map((tableName) => {
              const stat = tableStats[tableName];
              const isSelected = selectedTable === tableName;
              return (
                <button
                  key={tableName}
                  type="button"
                  onClick={() => inspectTable(tableName)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-mono transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center space-x-2 truncate">
                    <Table className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span className="truncate">{tableName}</span>
                  </div>
                  <span className="text-[11px] opacity-80 tabular-nums">{stat?.count ?? 0}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Workspace: SQL Console + Multi-Mode Inspector */}
        <div className="flex-1 flex flex-col p-4 sm:p-5 overflow-hidden space-y-4">
          {/* SQL Query Console */}
          <form
            onSubmit={handleExecuteSql}
            className="p-4 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3 shrink-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="text-xs font-mono font-semibold text-[var(--text-primary)]">{t.consoleTitle}</span>
                <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">· {t.consoleHint}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                <span>{t.presets}</span>
                {sqlPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => executeQueryText(preset.sql)}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 hover:text-[var(--text-primary)] transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                rows={2}
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleExecuteSql();
                  }
                }}
                placeholder="SELECT * FROM knowledge_sources WHERE category = 'economics' ORDER BY name ASC LIMIT 10;"
                className="flex-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-y min-h-[54px]"
              />
              <button
                type="submit"
                disabled={isRunningQuery}
                className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-50 sm:self-stretch"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.execute}</span>
              </button>
            </div>

            {queryHistory.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px] font-mono text-[var(--text-muted)]">
                <span className="shrink-0">{t.historyLabel}</span>
                {queryHistory.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSqlQuery(item)}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] truncate max-w-[220px] shrink-0 transition-colors"
                    title={item}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {queryResult && (
              <div
                className={`px-3 py-2 rounded-xl text-xs font-mono tabular-nums flex flex-wrap items-center justify-between gap-2 ${
                  queryResult.success
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25'
                    : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/25'
                }`}
              >
                <span>
                  {queryResult.success
                    ? queryResult.rows
                      ? `${queryResult.command || 'SQL'} · ${t.rowsReturned} ${queryResult.rows.length}`
                      : `${queryResult.command || 'SQL'} · ${t.affectedLabel} ${queryResult.affected ?? 0}`
                    : `${t.errorPrefix} ${queryResult.error}`}
                </span>
                {typeof queryResult.durationMs === 'number' && (
                  <span className="opacity-80">{queryResult.durationMs} ms</span>
                )}
              </div>
            )}
          </form>

          {/* Workspace Tabs & Body */}
          <div className="flex-1 flex flex-col ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 overflow-hidden">
            {/* Sub-header Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 shrink-0">
              {/* Mode Switcher */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setActiveTab('data')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'data'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.tabData}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('schema')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'schema'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.tabSchema}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('vector')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                    activeTab === 'vector'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.tabVector}</span>
                </button>
              </div>

              {/* Contextual Controls */}
              {activeTab === 'data' && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={rowSearch}
                      onChange={(e) => setRowSearch(e.target.value)}
                      placeholder={t.searchRows}
                      className="bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-7 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] w-44 sm:w-56"
                    />
                    {rowSearch && (
                      <button
                        type="button"
                        onClick={() => setRowSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        aria-label="Clear row filter"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={exportRowsAsCsv}
                    disabled={processedRows.length === 0}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 disabled:opacity-40 transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>{t.exportCsv}</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportRowsAsJson}
                    disabled={processedRows.length === 0}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 disabled:opacity-40 transition-colors"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>{t.exportJson}</span>
                  </button>
                  <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                    {processedRows.length} {t.rowsUnit}
                  </span>
                </div>
              )}

              {activeTab === 'schema' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    {selectedTable} ({selectedSchema.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => executeQueryText(`DESCRIBE ${selectedTable};`)}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {t.runDescribe}
                  </button>
                </div>
              )}
            </div>

            {/* Tab 1: Data Explorer */}
            {activeTab === 'data' && (
              <div className="flex-1 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                {processedRows.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <p className="text-xs font-mono text-[var(--text-muted)]">{t.emptyRows}</p>
                    {selectedSchema.length > 0 && (
                      <div className="max-w-xl mx-auto text-[11px] font-mono text-[var(--text-muted)]">
                        <span className="font-semibold text-[var(--text-primary)]">{t.definedCols} </span>
                        {selectedSchema.map((c) => `${c.name} (${c.type})`).join(' · ')}
                      </div>
                    )}
                  </div>
                ) : (
                  <table className="w-full text-left text-xs font-mono border-collapse tabular-nums">
                    <thead>
                      <tr className="bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] sticky top-0 z-10 text-[var(--text-muted)] text-[11px]">
                        {columnKeys.map((col) => {
                          const isSorted = sortConfig?.key === col;
                          return (
                            <th key={col} className="p-0 font-semibold whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => toggleSort(col)}
                                className="w-full flex items-center gap-1.5 p-2.5 hover:text-[var(--text-primary)] transition-colors text-left"
                              >
                                <span>{col}</span>
                                {isSorted ? (
                                  sortConfig.dir === 'asc' ? (
                                    <ArrowUp className="w-3 h-3 text-[var(--accent)]" />
                                  ) : (
                                    <ArrowDown className="w-3 h-3 text-[var(--accent)]" />
                                  )
                                ) : (
                                  <ArrowUpDown className="w-3 h-3 opacity-35" />
                                )}
                              </button>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
                      {processedRows.map((row, i) => (
                        <tr
                          key={i}
                          onClick={() => setInspectedRow(row)}
                          className="hover:bg-black/[0.04] dark:hover:bg-white/[0.04] cursor-pointer transition-colors"
                        >
                          {columnKeys.map((col, j) => {
                            const val = row[col];
                            const display =
                              val === null || val === undefined
                                ? 'NULL'
                                : typeof val === 'object'
                                ? Array.isArray(val) && val.length > 0 && typeof val[0] === 'number'
                                  ? `[vector dim=${val.length}]`
                                  : JSON.stringify(val)
                                : String(val);
                            return (
                              <td
                                key={j}
                                className={`p-2.5 whitespace-nowrap max-w-xs truncate ${
                                  val === null || val === undefined ? 'text-[var(--text-muted)] italic' : ''
                                }`}
                                title={display}
                              >
                                {display}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Tab 2: Schema Blueprint */}
            {activeTab === 'schema' && (
              <div className="flex-1 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                <table className="w-full text-left text-xs font-mono border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] sticky top-0 z-10 text-[var(--text-muted)] text-[11px]">
                      <th className="p-2.5 font-semibold w-12">{t.colOrdinal}</th>
                      <th className="p-2.5 font-semibold">{t.colName}</th>
                      <th className="p-2.5 font-semibold">{t.colType}</th>
                      <th className="p-2.5 font-semibold">{t.colConstraint}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
                    {selectedSchema.map((col, idx) => (
                      <tr key={col.name} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                        <td className="p-2.5 text-[var(--text-muted)]">{idx + 1}</td>
                        <td className="p-2.5 font-semibold">{col.name}</td>
                        <td className="p-2.5 text-[var(--accent)]">{col.type}</td>
                        <td className="p-2.5">
                          {col.pk ? (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <KeyRound className="w-3.5 h-3.5" />
                              PRIMARY KEY
                            </span>
                          ) : col.fk ? (
                            <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                              <Link2 className="w-3.5 h-3.5" />
                              FK -&gt; {col.fk}
                            </span>
                          ) : (
                            <span className="text-[var(--text-muted)]">NULLABLE</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 3: pgvector Semantic Index Workbench */}
            {activeTab === 'vector' && (
              <div className="flex-1 flex flex-col space-y-3 overflow-hidden">
                <form onSubmit={(e) => handleVectorSearch(e)} className="flex flex-col sm:flex-row gap-2 shrink-0">
                  <div className="relative flex-1">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={vectorQuery}
                      onChange={(e) => setVectorQuery(e.target.value)}
                      placeholder={t.vectorPlaceholder}
                      className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <select
                    value={vectorTopK}
                    onChange={(e) => setVectorTopK(Number(e.target.value))}
                    className="bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs font-mono text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                    aria-label="Top K results"
                  >
                    <option value={5}>TOP 5</option>
                    <option value={8}>TOP 8</option>
                    <option value={15}>TOP 15</option>
                  </select>
                  <button
                    type="submit"
                    disabled={isSearchingVectors}
                    className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{t.vectorSearchBtn}</span>
                  </button>
                </form>

                {vectorError && (
                  <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-mono text-rose-600 dark:text-rose-400">
                    {vectorError}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {vectorDurationMs !== null && (
                    <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] tabular-nums px-1">
                      <span>
                        {vectorResults.length} {t.rowsUnit} · {t.similarity}
                      </span>
                      <span>{vectorDurationMs} ms</span>
                    </div>
                  )}

                  {vectorResults.length === 0 && !isSearchingVectors ? (
                    <div className="p-8 text-center text-xs font-mono text-[var(--text-muted)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      {t.noVectorResults}
                    </div>
                  ) : (
                    vectorResults.map((item) => {
                      const pct = Math.max(0, Math.min(100, Math.round(item.score * 100)));
                      return (
                        <div
                          key={`${item.entity_type}_${item.id}`}
                          className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-mono">
                              <span className="font-semibold text-[var(--accent)]">{item.entity_type}</span>
                              <span className="text-[var(--text-muted)]">·</span>
                              <span className="font-sans font-semibold text-[var(--text-primary)]">{item.title}</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                              <span className="text-[var(--text-muted)]">dim={item.dimension}</span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {item.score.toFixed(4)}
                              </span>
                            </div>
                          </div>

                          <div className="w-full h-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full bg-[var(--accent)] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.content}</p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row Inspector Modal */}
      {inspectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setInspectedRow(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[82vh] flex flex-col ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden animate-umidjon-modal-enter"
          >
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-sidebar)]">
              <div className="flex items-center gap-2">
                <Table className="w-4 h-4 text-[var(--accent)]" />
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {t.rowInspectorTitle} · <span className="font-mono">{selectedTable}</span>
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyInspectedRow}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  {copiedRowJson ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRowJson ? t.copied : t.copyJson}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedRow(null)}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  aria-label="Close row inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 font-mono text-xs">
              {Object.entries(inspectedRow).map(([key, val]) => {
                const isVector = Array.isArray(val) && val.length > 0 && typeof val[0] === 'number';
                const formatted =
                  val === null || val === undefined
                    ? 'NULL'
                    : isVector
                    ? `[vector dim=${val.length}] (${val
                        .slice(0, 6)
                        .map((n: number) => n.toFixed(3))
                        .join(', ')}...)`
                    : typeof val === 'object'
                    ? JSON.stringify(val, null, 2)
                    : String(val);

                return (
                  <div
                    key={key}
                    className="p-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-1"
                  >
                    <div className="text-[11px] font-semibold text-[var(--accent)]">{key}</div>
                    <pre className="whitespace-pre-wrap break-words text-[var(--text-primary)] font-mono text-xs">
                      {formatted}
                    </pre>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
