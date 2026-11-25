import React, { useState, useEffect } from 'react';
import {
  Brain,
  Plus,
  Search,
  Trash2,
  Star,
  Sparkles,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import { Memory, UserSettings } from '../types';
import { api } from '../services/api';

interface MemoryDashboardViewProps {
  language?: string;
}

export const MemoryDashboardView: React.FC<MemoryDashboardViewProps> = ({ language = 'en' }) => {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);

  // New Memory Form
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<'preference' | 'fact' | 'project' | 'rule'>('preference');
  const [newImportance, setNewImportance] = useState(4);

  // Inline Editing & Confirmation
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editImportance, setEditImportance] = useState(3);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isUzLat = language === 'uz_latn';
  const isUzCyr = language === 'uz_cyrl';
  const isRu = language === 'ru';

  const t = {
    title: isUzLat
      ? 'Uzoq muddatli xotira ombori'
      : isUzCyr
      ? 'Узоқ муддатли хотира омбори'
      : isRu
      ? 'Долгосрочная память'
      : 'Long-Term Memory Vault',
    subtitle: isUzLat
      ? 'Foydalanuvchi odatlari, faktlar va loyiha kontekstini saqlash va tahrirlash'
      : isUzCyr
      ? 'Фойдаланувчи одатлари, фактлар ва лойиҳа контекстини сақлаш ва таҳрирлаш'
      : isRu
      ? 'Персональные предпочтения, факты и контекст проектов с векторным поиском'
      : 'Verified user preferences, facts, and project context indexed for every session',
    autoOn: isUzLat ? 'Avto-eslab qolish: Yoqilgan' : isUzCyr ? 'Авто-эслаш: Ёқилган' : isRu ? 'Авто-память: Вкл' : 'Auto-Learn: On',
    autoOff: isUzLat ? 'Avto-eslab qolish: O‘chiq' : isUzCyr ? 'Авто-эслаш: Ўчиқ' : isRu ? 'Авто-память: Выкл' : 'Auto-Learn: Off',
    addBtn: isUzLat ? 'Xotira qo‘shish' : isUzCyr ? 'Хотира қўшиш' : isRu ? 'Добавить память' : 'Add Memory',
    searchPh: isUzLat
      ? 'Xotiralarni qidirish...'
      : isUzCyr
      ? 'Хотираларни қидириш...'
      : isRu
      ? 'Поиск по памяти...'
      : 'Search memories...',
    empty: isUzLat
      ? 'Mos keluvchi xotira yozuvlari topilmadi.'
      : isUzCyr
      ? 'Мос келувчи хотира ёзувлари топилмади.'
      : isRu
      ? 'Записи памяти не найдены.'
      : 'No long-term memories found matching criteria.',
    verified: isUzLat ? 'Tasdiqlangan' : isUzCyr ? 'Тасдиқланган' : isRu ? 'Проверено' : 'Verified',
    edit: isUzLat ? 'Tahrirlash' : isUzCyr ? 'Таҳрирлаш' : isRu ? 'Изменить' : 'Edit',
    save: isUzLat ? 'Saqlash' : isUzCyr ? 'Сақлаш' : isRu ? 'Сохранить' : 'Save',
    confirm: isUzLat ? 'O‘chirish' : isUzCyr ? 'Ўчириш' : isRu ? 'Удалить' : 'Delete',
    cancel: isUzLat ? 'Bekor' : isUzCyr ? 'Бекор' : isRu ? 'Отмена' : 'Cancel',
    modalTitle: isUzLat ? 'Yangi xotira qo‘shish' : isUzCyr ? 'Янги хотира қўшиш' : isRu ? 'Новая запись памяти' : 'Add Long-Term Memory',
    modalHint: isUzLat
      ? 'UmidjonAi barcha keyingi suhbatlarda eslab turishi kerak bo‘lgan fakt yoki qoidani kiriting.'
      : isUzCyr
      ? 'UmidjonAi барча кейинги суҳбатларда эслаб туриши керак бўлган факт ёки қоидани киритинг.'
      : isRu
      ? 'Сохраните факт, предпочтение или правило для будущих диалогов.'
      : 'Commit enduring facts or preferences to UmidjonAi long-term context.',
    category: isUzLat ? 'Toifa' : isUzCyr ? 'Тоифа' : isRu ? 'Категория' : 'Category',
    content: isUzLat ? 'Mazmun' : isUzCyr ? 'Мазмун' : isRu ? 'Содержание' : 'Content',
    importance: isUzLat ? 'Muhimlik darajasi' : isUzCyr ? 'Муҳимлик даражаси' : isRu ? 'Важность' : 'Importance',
    saveBtn: isUzLat ? 'Xotiraga saqlash' : isUzCyr ? 'Хотирага сақлаш' : isRu ? 'Сохранить' : 'Save Memory',
  };

  const loadData = async () => {
    try {
      const [mems, sets] = await Promise.all([api.getMemories(), api.getSettings()]);
      setMemories(mems);
      setSettings(sets);
    } catch (e) {
      console.error('Failed to load memories', e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!showAddModal) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [showAddModal]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    setSaveError(null);
    try {
      await api.createMemory(newCategory, newContent.trim(), newImportance);
      setNewContent('');
      setShowAddModal(false);
      await loadData();
    } catch (e: any) {
      setSaveError(e.message || 'Failed to save memory');
    }
  };

  const startEdit = (mem: Memory) => {
    setConfirmDeleteId(null);
    setEditingId(mem.id);
    setEditContent(mem.content);
    setEditImportance(mem.importance || 3);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editContent.trim()) return;
    try {
      await api.updateMemory(id, { content: editContent.trim(), importance: editImportance });
      setEditingId(null);
      await loadData();
    } catch (e) {
      console.error('Failed to update memory', e);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteMemory(id);
    setConfirmDeleteId(null);
    await loadData();
  };

  const handleToggleAutoMemory = async () => {
    if (!settings) return;
    const updated = await api.updateSettings({ auto_memory: !settings.auto_memory });
    setSettings(updated);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      await loadData();
      return;
    }
    const results = await api.searchMemories(searchQuery.trim());
    setMemories(results);
  };

  const filteredMemories = memories.filter((m) => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
    return true;
  });

  const categoryLabels: Record<string, string> = {
    all: isUzLat ? 'Barchasi' : isUzCyr ? 'Барчаси' : isRu ? 'Все' : 'All',
    preference: isUzLat ? 'Afzallik' : isUzCyr ? 'Афзаллик' : isRu ? 'Предпочтения' : 'Preference',
    project: isUzLat ? 'Loyiha' : isUzCyr ? 'Лойиҳа' : isRu ? 'Проект' : 'Project',
    fact: isUzLat ? 'Fakt' : isUzCyr ? 'Факт' : isRu ? 'Факт' : 'Fact',
    rule: isUzLat ? 'Qoida' : isUzCyr ? 'Қоида' : isRu ? 'Правило' : 'Rule',
  };

  return (
    <div className="flex-1 flex flex-col h-full ui-canvas-ambient text-[var(--text-primary)] overflow-y-auto p-4 sm:p-6">
      <div className="max-w-6xl w-full mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
          <div className="flex items-start gap-3">
            <div className="p-2.5 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent)] shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] tracking-tight">
                {t.title}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleAutoMemory}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                settings?.auto_memory
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{settings?.auto_memory ? t.autoOn : t.autoOff}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-semibold whitespace-nowrap transition-opacity"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{t.addBtn}</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] w-fit">
            {['all', 'preference', 'project', 'fact', 'rule'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {categoryLabels[cat]}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPh}
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl pl-8 pr-8 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  loadData();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        </div>

        {/* Memory Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMemories.length === 0 ? (
            <div className="col-span-full py-12 text-center text-[var(--text-muted)] text-xs">{t.empty}</div>
          ) : (
            filteredMemories.map((mem) => {
              const isEditing = editingId === mem.id;
              return (
                <div
                  key={mem.id}
                  className="ui-card-shell p-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] mb-2 tabular-nums">
                      <span className="font-medium text-[var(--text-primary)]">
                        {categoryLabels[mem.category] || mem.category} · {mem.importance}/5
                      </span>

                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: isEditing ? editImportance : mem.importance }).map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-500" />
                        ))}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          rows={3}
                          className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg p-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none"
                        />
                        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                          <span>{t.importance}:</span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => setEditImportance(lvl)}
                                className={`w-5 h-5 rounded text-[11px] font-mono tabular-nums ${
                                  editImportance === lvl
                                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-bold'
                                    : 'bg-black/5 dark:bg-white/10 text-[var(--text-muted)]'
                                }`}
                              >
                                {lvl}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                        {mem.content}
                      </p>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span className="tabular-nums">
                      {t.verified} · {new Date(mem.created_at).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-1">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(mem.id)}
                            className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded"
                            title={t.save}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                            title={t.cancel}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : confirmDeleteId === mem.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDelete(mem.id)}
                            className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-medium"
                          >
                            {t.confirm}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] text-[10px]"
                          >
                            {t.cancel}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(mem)}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                            title={t.edit}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(mem.id)}
                            className="p-1 text-[var(--text-muted)] hover:text-red-500 transition-colors"
                            title={t.confirm}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add Memory Modal */}
      {showAddModal && (
        <div
          onClick={() => setShowAddModal(false)}
          className="fixed inset-0 bg-black/55 dark:bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-umidjon-modal-enter w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 shadow-2xl text-[var(--text-primary)]"
          >
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] mb-1">{t.modalTitle}</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">{t.modalHint}</p>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  {t.category}
                </label>
                <select
                  value={newCategory}
                  onChange={(e: any) => setNewCategory(e.target.value)}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="preference">{categoryLabels.preference}</option>
                  <option value="project">{categoryLabels.project}</option>
                  <option value="fact">{categoryLabels.fact}</option>
                  <option value="rule">{categoryLabels.rule}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  {t.content}
                </label>
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  rows={4}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none"
                  required
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[var(--text-primary)] mb-1">
                  <span>{t.importance}</span>
                  <span className="font-mono tabular-nums">{newImportance}/5</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={newImportance}
                  onChange={(e) => setNewImportance(parseInt(e.target.value, 10))}
                  className="w-full accent-[var(--accent)]"
                />
              </div>

              {saveError && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
                  {saveError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-semibold transition-opacity"
                >
                  {t.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
