import React, { useState, useEffect } from 'react';
import {
  Bot,
  Play,
  CheckCircle2,
  Clock,
  RotateCcw,
  Terminal,
  Layers,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Code2,
  Calculator,
  PenTool,
  Languages,
  FileSearch,
  Database,
  BarChart,
  MessageSquare,
} from 'lucide-react';
import { AgentTask, AgentExecutionLog, AgentDefinition } from '../types';
import { api } from '../services/api';
import { MarkdownRenderer } from './MarkdownRenderer';

interface AgentStudioViewProps {
  language?: string;
  onSendToChat?: (prompt: string) => void;
}

export const AgentStudioView: React.FC<AgentStudioViewProps> = ({
  language = 'en',
  onSendToChat,
}) => {
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [activeTask, setActiveTask] = useState<AgentTask | null>(null);
  const [logs, setLogs] = useState<AgentExecutionLog[]>([]);
  const [goal, setGoal] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentDefinition[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('research');
  const [agentError, setAgentError] = useState<string | null>(null);

  const isUzLat = language === 'uz_latn';
  const isUzCyr = language === 'uz_cyrl';
  const isRu = language === 'ru';

  const t = {
    title: isUzLat
      ? 'Avtonom Agentlar Studiyasi'
      : isUzCyr
      ? 'Автоном Агентлар Студияси'
      : isRu
      ? 'Студия автономных агентов'
      : 'Autonomous Agent Studio',
    subtitle: isUzLat
      ? '8 ta ixtisoslashgan AI agentlar bilan ko‘p bosqichli vazifalarni bajarish'
      : isUzCyr
      ? '8 та ихтисослашган AI агентлар билан кўп босқичли вазифаларни бажариш'
      : isRu
      ? '8 специализированных агентов для многошаговых задач и инструментов'
      : '8 specialized autonomous intelligences with real tool orchestration',
    pickAgent: isUzLat
      ? 'Mutaxassis agentni tanlang'
      : isUzCyr
      ? 'Мутахассис агентни танланг'
      : isRu
      ? 'Выберите специалиста'
      : 'Select Specialist Persona',
    toolsLabel: isUzLat ? 'Vositalar' : isUzCyr ? 'Воситалар' : isRu ? 'Инструменты' : 'Tools',
    goalLabel: isUzLat ? 'Vazifa maqsadi' : isUzCyr ? 'Вазифа мақсади' : isRu ? 'Цель задачи' : 'Autonomous Goal',
    runningBtn: isUzLat
      ? 'Rejalashtirilmoqda va bajarilmoqda...'
      : isUzCyr
      ? 'Режалаштирилмоқда ва бажарилмоқда...'
      : isRu
      ? 'Декомпозиция и выполнение...'
      : 'Decomposing & Executing Tools...',
    launchBtn: isUzLat
      ? 'Agentni ishga tushirish'
      : isUzCyr
      ? 'Агентни ишга тушириш'
      : isRu
      ? 'Запустить агента'
      : 'Launch Agent',
    samples: isUzLat
      ? 'Tavsiya etilgan vazifalar'
      : isUzCyr
      ? 'Тавсия этилган вазифалар'
      : isRu
      ? 'Примеры задач'
      : 'Suggested Workflows',
    history: isUzLat ? 'Bajarilgan vazifalar' : isUzCyr ? 'Бажарилган вазифалар' : isRu ? 'История задач' : 'Execution History',
    subtasks: isUzLat
      ? 'Bosqichma-bosqich bajarish rejasi'
      : isUzCyr
      ? 'Босқичма-босқич бажариш режаси'
      : isRu
      ? 'План выполнения подзадач'
      : 'Decomposed Subtask Workflow',
    logsTitle: isUzLat
      ? 'Vosita natijalari va loglar'
      : isUzCyr
      ? 'Восита натижалари ва логлар'
      : isRu
      ? 'Журнал выполнения и ответы инструментов'
      : 'Execution Logs & Tool Outputs',
    noLogs: isUzLat ? 'Hozircha loglar yo‘q.' : isUzCyr ? 'Ҳозирча логлар йўқ.' : isRu ? 'Записей пока нет.' : 'No execution logs recorded yet.',
    reportTitle: isUzLat
      ? 'Yakuniy tahliliy hisobot'
      : isUzCyr
      ? 'Якуний таҳлилий ҳисобот'
      : isRu
      ? 'Итоговый аналитический отчёт'
      : 'Executive Verification & Summary',
    discussChat: isUzLat
      ? 'Chatda davom ettirish'
      : isUzCyr
      ? 'Чатда давом эттириш'
      : isRu
      ? 'Обсудить в чате'
      : 'Continue in Chat',
    emptyState: isUzLat
      ? 'Jarayonni ko‘rish uchun chap tomondan agent vazifasini tanlang yoki yangi maqsad kiriting.'
      : isUzCyr
      ? 'Жараённи кўриш учун чап томондан агент вазифасини танланг ёки янги мақсад киритинг.'
      : isRu
      ? 'Выберите выполненную задачу слева или запустите новую цель.'
      : 'Select a completed task or launch a new autonomous workflow.',
    verifiedPipeline: isUzLat
      ? 'Tasdiqlangan vositalar zanjiri'
      : isUzCyr
      ? 'Тасдиқланган воситалар занжири'
      : isRu
      ? 'Проверенный конвейер'
      : 'Verified Tool Pipeline',
    inputLabel: isUzLat ? 'Kirish:' : isUzCyr ? 'Кириш:' : isRu ? 'Входные данные:' : 'Input:',
    outputLabel: isUzLat ? 'Natija:' : isUzCyr ? 'Натижа:' : isRu ? 'Результат:' : 'Output:',
  };

  useEffect(() => {
    loadAgents();
    loadTasks();
  }, []);

  const loadAgents = async () => {
    try {
      const data = await api.getAgents();
      setAgents(data);
    } catch (e) {
      console.error('Failed to load agents', e);
    }
  };

  const loadTasks = async () => {
    try {
      const data = await api.getTasks();
      setTasks(data);
      if (data.length > 0 && !activeTask) {
        selectTask(data[0].id);
      }
    } catch (e) {
      console.error('Failed to load tasks', e);
    }
  };

  const selectTask = async (id: string) => {
    try {
      const { task, logs } = await api.getTask(id);
      setActiveTask(task);
      setLogs(logs);
    } catch (e) {
      console.error('Failed to select task', e);
    }
  };

  const handleLaunchAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || isRunning) return;

    setIsRunning(true);
    setAgentError(null);
    try {
      const { task, logs } = await api.createAndRunTask(goal.trim(), selectedAgentId);
      setGoal('');
      setActiveTask(task);
      setLogs(logs);
      await loadTasks();
    } catch (e: any) {
      setAgentError(e.message || 'Agent execution failed');
    } finally {
      setIsRunning(false);
    }
  };

  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || agents[0];

  const getAgentIcon = (id: string) => {
    switch (id) {
      case 'research':
        return BookOpen;
      case 'coding':
        return Code2;
      case 'mathematics':
        return Calculator;
      case 'writing':
        return PenTool;
      case 'translation':
        return Languages;
      case 'document_analysis':
        return FileSearch;
      case 'knowledge_search':
        return Database;
      case 'studio':
        return Bot;
      case 'data_analysis':
      default:
        return BarChart;
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full ui-canvas-ambient text-[var(--text-primary)] overflow-hidden">
      {/* Left Column: Specialist Picker, Goal Form & History */}
      <div className="w-full lg:w-[410px] border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] flex flex-col bg-[var(--bg-sidebar)] p-4 sm:p-5 shrink-0 overflow-y-auto">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight">
              {t.title}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">{t.subtitle}</p>
          </div>
        </div>

        {/* 8 Specialized Agents Grid */}
        <div className="mb-4">
          <span className="text-[11px] font-medium text-[var(--text-muted)] block mb-2">
            {t.pickAgent}
          </span>
          <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
            {agents.map((ag) => {
              const Icon = getAgentIcon(ag.id);
              const isSelected = selectedAgentId === ag.id;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => setSelectedAgentId(ag.id)}
                  className={`p-2 rounded-xl text-left transition-colors border flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)]/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold truncate leading-tight">
                      {ag.name.replace(' Agent', '')}
                    </p>
                    <p
                      className={`text-[10px] truncate ${
                        isSelected ? 'opacity-80' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {ag.category}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Agent Summary */}
        {selectedAgent && (
          <div className="p-3 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] mb-4 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[var(--text-primary)]">{selectedAgent.name}</span>
              <span className="text-[var(--text-muted)] font-mono">{selectedAgent.category}</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              {selectedAgent.description}
            </p>
            <div className="pt-1 text-[11px] font-mono text-[var(--text-muted)] truncate">
              {t.toolsLabel}: {selectedAgent.recommendedTools.join(' · ')}
            </div>
          </div>
        )}

        {/* Goal Input Form */}
        <form onSubmit={handleLaunchAgent} className="space-y-2.5 mb-5">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
              {t.goalLabel}
            </label>
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder={selectedAgent?.sampleGoals?.[0]?.uz || selectedAgent?.sampleGoals?.[0]?.en || ''}
              rows={3}
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={!goal.trim() || isRunning}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-opacity bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-40"
          >
            {isRunning ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                <span>{t.runningBtn}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>{t.launchBtn}</span>
              </>
            )}
          </button>

          {agentError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
              {agentError}
            </div>
          )}
        </form>

        {/* Suggested Goals */}
        {selectedAgent?.sampleGoals && (
          <div className="mb-5">
            <span className="text-[11px] font-medium text-[var(--text-muted)] block mb-1.5">
              {t.samples}
            </span>
            <div className="space-y-1.5">
              {selectedAgent.sampleGoals.map((sample, idx) => (
                <div key={idx} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setGoal(sample.uz || sample.en)}
                    className="w-full text-left p-2.5 rounded-xl bg-[var(--bg-surface)] hover:border-[var(--accent)]/40 border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)] transition-colors"
                  >
                    {isUzLat || isUzCyr ? sample.uz || sample.en : sample.en}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Execution History */}
        <div className="flex-1">
          <span className="text-[11px] font-medium text-[var(--text-muted)] block mb-2 tabular-nums">
            {t.history} ({tasks.length})
          </span>
          <div className="space-y-1.5">
            {tasks.map((taskItem) => {
              const isSelected = activeTask?.id === taskItem.id;
              return (
                <button
                  key={taskItem.id}
                  type="button"
                  onClick={() => selectTask(taskItem.id)}
                  className={`w-full text-left p-3 ui-card-shell border text-xs transition-colors ${
                    isSelected
                      ? 'bg-[var(--bg-surface)] border-[var(--accent)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-surface)]/60 border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1 font-mono tabular-nums">
                    <span
                      className={
                        taskItem.status === 'completed'
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : 'text-amber-600 dark:text-amber-400 font-medium'
                      }
                    >
                      {taskItem.status}
                    </span>
                    <span>
                      {new Date(taskItem.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="font-medium text-[var(--text-primary)] line-clamp-2">
                    {taskItem.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Plan, Live Logs & Executive Synthesis */}
      <div className="flex-1 flex flex-col p-4 sm:p-6 overflow-y-auto">
        {activeTask ? (
          <div className="max-w-4xl w-full mx-auto space-y-6">
            {/* Header Task Summary */}
            <div className="pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)] mb-1.5 font-mono tabular-nums">
                <span>
                  {activeTask.id} ·{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400 uppercase font-semibold">
                    {activeTask.status}
                  </strong>
                </span>
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-sans">
                  <ShieldCheck className="w-3.5 h-3.5" /> {t.verifiedPipeline}
                </span>
              </div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] tracking-tight">
                {activeTask.title}
              </h2>
            </div>

            {/* Subtask Workflow */}
            <div className="ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-4 h-4 text-[var(--accent)]" />
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">{t.subtasks}</h3>
              </div>

              <div className="divide-y divide-[var(--border-subtle)]">
                {activeTask.plan.map((step) => (
                  <div key={step.step} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-xs font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                      {step.step}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[var(--text-primary)]">
                          {step.action}
                        </p>
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          {step.tool}
                        </span>
                      </div>
                      {step.detail && (
                        <p className="text-[11px] text-[var(--text-muted)] font-mono mt-1 break-all">
                          {step.detail}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 mt-0.5">
                      {step.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : step.status === 'running' ? (
                        <RotateCcw className="w-4 h-4 text-[var(--accent)] animate-spin" />
                      ) : (
                        <Clock className="w-4 h-4 text-[var(--text-muted)]" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Execution Logs */}
            <div className="ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <Terminal className="w-4 h-4 text-[var(--accent)]" />
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">{t.logsTitle}</h3>
              </div>

              {logs.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] font-mono">{t.noLogs}</p>
              ) : (
                <div className="space-y-2">
                  {logs.map((l) => {
                    const isExpanded = expandedLogId === l.id;
                    return (
                      <div
                        key={l.id}
                        className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] overflow-hidden text-xs font-mono"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedLogId(isExpanded ? null : l.id)}
                          className="w-full flex items-center justify-between p-3 text-left hover:bg-black/[0.03] dark:hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                              [{l.step_number}]
                            </span>
                            <span className="text-[var(--text-primary)] font-semibold truncate">
                              {l.action}
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                              {new Date(l.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="p-3 bg-[var(--bg-sidebar)] border-t border-[var(--border-subtle)] space-y-2 text-[11px]">
                            <div>
                              <span className="text-[var(--text-muted)] block mb-1 font-sans font-medium">
                                {t.inputLabel}
                              </span>
                              <pre className="p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] overflow-x-auto">
                                {JSON.stringify(l.input_data, null, 2)}
                              </pre>
                            </div>
                            <div>
                              <span className="text-emerald-600 dark:text-emerald-400 block mb-1 font-sans font-medium">
                                {t.outputLabel}
                              </span>
                              <pre className="p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] overflow-x-auto max-h-64">
                                {JSON.stringify(l.output_data, null, 2)}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Synthesized Executive Result */}
            {activeTask.result && (
              <div className="p-5 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <h4 className="font-display text-xs font-semibold uppercase tracking-wider">{t.reportTitle}</h4>
                  </div>

                  {onSendToChat && (
                    <button
                      type="button"
                      onClick={() =>
                        onSendToChat(
                          `Continue exploring this autonomous agent report (${activeTask.title}):\n\n${activeTask.result?.slice(0, 1500)}`
                        )
                      }
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{t.discussChat}</span>
                    </button>
                  )}
                </div>

                <div className="text-sm">
                  <MarkdownRenderer content={activeTask.result} />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[var(--text-muted)] text-xs">{t.emptyState}</div>
        )}
      </div>
    </div>
  );
};
