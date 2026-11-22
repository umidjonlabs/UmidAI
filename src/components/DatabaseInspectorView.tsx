import React, { useState, useEffect } from 'react';
import {
  Database,
  Play,
  RotateCcw,
  Table,
  Terminal,
} from 'lucide-react';
import { DatabaseStats } from '../types';
import { api } from '../services/api';

interface DatabaseInspectorViewProps {
  language?: string;
}

export const DatabaseInspectorView: React.FC<DatabaseInspectorViewProps> = ({ language = 'en' }) => {
  const [tableStats, setTableStats] = useState<DatabaseStats>({});
  const [selectedTable, setSelectedTable] = useState<string>('users');
  const [tableRows, setTableRows] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [sqlQuery, setSqlQuery] = useState<string>('SELECT * FROM user_memories LIMIT 10;');
  const [queryResult, setQueryResult] = useState<any>(null);
  const [isRunningQuery, setIsRunningQuery] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const isUzLat = language === 'uz_latn';
  const isUzCyr = language === 'uz_cyrl';
  const isRu = language === 'ru';

  const tablesList = Object.keys(tableStats);

  const t = {
    title: isUzLat
      ? 'Maʼlumotlar bazasi va Sxema'
      : isUzCyr
      ? 'Маълумотлар базаси ва Схема'
      : isRu
      ? 'База данных и архитектура схемы'
      : 'Database Engine & Schema Architecture',
    subtitle: isUzLat
      ? `PostgreSQL moslashuvchan · pgvector Kosinus indeksi · ${tablesList.length || 19} ta jadval · ACID`
      : isUzCyr
      ? `PostgreSQL мослашувчан · pgvector Косинус индекси · ${tablesList.length || 19} та жадвал · ACID`
      : isRu
      ? `Совместимость с PostgreSQL · Косинусный индекс pgvector · ${tablesList.length || 19} таблиц · ACID`
      : `PostgreSQL Compatible · pgvector Cosine Index · ${tablesList.length || 19} Normalized Tables · ACID Compliant`,
    statusLabel: isUzLat ? 'Holat:' : isUzCyr ? 'Ҳолат:' : isRu ? 'Статус:' : 'Status:',
    tablesActive: isUzLat ? 'Faol jadvallar:' : isUzCyr ? 'Фаол жадваллар:' : isRu ? 'Таблиц:' : 'Tables:',
    activeWord: isUzLat ? 'faol' : isUzCyr ? 'фаол' : isRu ? 'активно' : 'Active',
    refresh: isUzLat ? 'Sxemani yangilash' : isUzCyr ? 'Схемани янгилаш' : isRu ? 'Обновить схему' : 'Refresh Schema',
    schemaHeader: isUzLat ? 'Jadvallar sxemasi' : isUzCyr ? 'Жадваллар схемаси' : isRu ? 'Схема таблиц' : 'Tables Schema',
    vectorOn: isUzLat ? 'pgvector YOQILGAN' : isUzCyr ? 'pgvector ЁҚИЛГАН' : isRu ? 'pgvector ВКЛ' : 'pgvector ON',
    consoleTitle: isUzLat ? 'SQL Soʻrov Konsoli' : isUzCyr ? 'SQL Сўров Консоли' : isRu ? 'Консоль SQL-запросов' : 'SQL Query Console',
    presets: isUzLat ? 'Andozalar:' : isUzCyr ? 'Андозалар:' : isRu ? 'Шаблоны:' : 'Presets:',
    execute: isUzLat ? 'Bajarish' : isUzCyr ? 'Бажариш' : isRu ? 'Выполнить' : 'Execute',
    rowsReturned: isUzLat ? 'Natija qatorlari:' : isUzCyr ? 'Натижа қаторлари:' : isRu ? 'Найдено строк:' : 'Query returned rows:',
    errorPrefix: isUzLat ? 'Xatolik:' : isUzCyr ? 'Хатолик:' : isRu ? 'Ошибка:' : 'Error:',
    tableLabel: isUzLat ? 'Jadval:' : isUzCyr ? 'Жадвал:' : isRu ? 'Таблица:' : 'Table:',
    rowsUnit: isUzLat ? 'qator' : isUzCyr ? 'қатор' : isRu ? 'строк' : 'rows',
    emptyRows: isUzLat
      ? 'Ushbu jadvalda hozircha yozuvlar yoʻq.'
      : isUzCyr
      ? 'Ушбу жадвалда ҳозирча ёзувлар йўқ.'
      : isRu
      ? 'В этой таблице пока нет записей.'
      : 'No records stored in this table yet.',
  };

  const loadDatabaseMetadata = async () => {
    setIsLoading(true);
    try {
      const stats = await api.getDatabaseTables();
      const healthData = await api.getDatabaseHealth();
      setTableStats(stats);
      setHealth(healthData);
      if (stats[selectedTable]) {
        await inspectTable(selectedTable);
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

  const inspectTable = async (tableName: string) => {
    setSelectedTable(tableName);
    try {
      const res = await api.runDatabaseQuery(`SELECT * FROM ${tableName} LIMIT 20;`);
      if (res.success && res.rows) {
        setTableRows(res.rows);
      }
    } catch (e) {
      console.error('Failed to load table rows', e);
    }
  };

  const handleExecuteSql = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!sqlQuery.trim()) return;

    setIsRunningQuery(true);
    try {
      const res = await api.runDatabaseQuery(sqlQuery.trim());
      setQueryResult(res);
      if (res.success && res.rows) {
        setTableRows(res.rows);
      }
    } catch (e: any) {
      setQueryResult({ success: false, error: e.message });
    } finally {
      setIsRunningQuery(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full ui-canvas-ambient text-[var(--text-primary)] overflow-hidden">
      {/* Top Health & Engine Status Bar */}
      <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center space-x-3">
          <div className="p-2 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent)]">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight">
              {t.title}
            </h2>
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              {t.subtitle}
            </p>
          </div>
        </div>

        {/* Health Metrics */}
        {health && (
          <div className="flex items-center space-x-3 text-xs font-mono tabular-nums">
            <span className="text-[var(--text-muted)]">
              {t.statusLabel} <strong className="text-emerald-600 dark:text-emerald-400">{health.status}</strong>
            </span>
            <span className="text-[var(--border-subtle)]" aria-hidden="true">·</span>
            <span className="text-[var(--text-muted)]">
              {t.tablesActive} <strong className="text-[var(--text-primary)]">{tablesList.length} {t.activeWord}</strong>
            </span>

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
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Tables Explorer */}
        <div className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3 sm:p-4 overflow-y-auto shrink-0">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
              {t.schemaHeader} ({tablesList.length})
            </span>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">{t.vectorOn}</span>
          </div>

          <div className="space-y-1">
            {tablesList.map((tableName) => {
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
                  <span className="text-[11px] opacity-80 tabular-nums">
                    {stat?.count ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: SQL Console & Table Row Inspector */}
        <div className="flex-1 flex flex-col p-4 sm:p-6 overflow-hidden space-y-4">
          {/* SQL Console */}
          <form onSubmit={handleExecuteSql} className="p-4 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" />
                {t.consoleTitle}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                <span>{t.presets}</span>
                <button
                  type="button"
                  onClick={() => setSqlQuery('SELECT * FROM knowledge_sources;')}
                  className="px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] transition-colors"
                >
                  knowledge_sources
                </button>
                <button
                  type="button"
                  onClick={() => setSqlQuery('SELECT * FROM user_memories;')}
                  className="px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] transition-colors"
                >
                  user_memories
                </button>
                <button
                  type="button"
                  onClick={() => setSqlQuery('SELECT * FROM conversations;')}
                  className="px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] transition-colors"
                >
                  conversations
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                placeholder="SELECT * FROM table_name LIMIT 10;"
                className="flex-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                disabled={isRunningQuery}
                className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.execute}</span>
              </button>
            </div>

            {queryResult && (
              <div
                className={`p-2.5 rounded-xl text-xs font-mono tabular-nums ${
                  queryResult.success
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25'
                }`}
              >
                {queryResult.success
                  ? `${t.rowsReturned} ${queryResult.rows?.length || 0}`
                  : `${t.errorPrefix} ${queryResult.error}`}
              </div>
            )}
          </form>

          {/* Active Table Viewer */}
          <div className="flex-1 flex flex-col ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 overflow-hidden">
            <div className="flex items-center justify-between mb-3 shrink-0">
              <div className="flex items-center space-x-2">
                <Table className="w-4 h-4 text-[var(--accent)]" />
                <h3 className="font-display text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                  {t.tableLabel} <span className="font-mono">{selectedTable}</span>
                </h3>
                <span className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums">
                  ({tableRows.length} {t.rowsUnit})
                </span>
              </div>
            </div>

            {/* Tabular Grid */}
            <div className="flex-1 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              {tableRows.length === 0 ? (
                <div className="p-8 text-center text-[var(--text-muted)] text-xs font-mono">
                  {t.emptyRows}
                </div>
              ) : (
                <table className="w-full text-left text-xs font-mono border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] sticky top-0 z-10 text-[var(--text-muted)] text-[11px]">
                      {Object.keys(tableRows[0]).map((col) => (
                        <th key={col} className="p-2.5 font-semibold whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
                    {tableRows.map((row, i) => (
                      <tr key={i} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors">
                        {Object.values(row).map((val: any, j) => (
                          <td
                            key={j}
                            className="p-2.5 whitespace-nowrap max-w-xs truncate"
                            title={typeof val === 'object' ? JSON.stringify(val) : String(val)}
                          >
                            {typeof val === 'object'
                              ? Array.isArray(val) && val.length > 0 && typeof val[0] === 'number'
                                ? `[vector dim=${val.length}]`
                                : JSON.stringify(val)
                              : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
