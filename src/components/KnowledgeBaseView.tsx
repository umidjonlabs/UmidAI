import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  UploadCloud,
  FileText,
  Search,
  Trash2,
  CheckCircle,
  FileCode,
  Table,
  Eye,
  MessageSquare,
  X,
} from 'lucide-react';
import { Document, DocumentChunk } from '../types';
import { api } from '../services/api';

interface KnowledgeBaseViewProps {
  language?: string;
  onSendToChat?: (prompt: string) => void;
}

export const KnowledgeBaseView: React.FC<KnowledgeBaseViewProps> = ({
  language = 'en',
  onSendToChat,
}) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeDoc, setActiveDoc] = useState<Document | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<DocumentChunk[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [previewTab, setPreviewTab] = useState<'preview' | 'raw'>('preview');

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [fileType, setFileType] = useState('text/markdown');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isUzLat = language === 'uz_latn';
  const isUzCyr = language === 'uz_cyrl';
  const isRu = language === 'ru';

  const t = {
    title: isUzLat ? 'Bilimlar bazasi (RAG)' : isUzCyr ? 'Билимлар базаси (RAG)' : isRu ? 'База знаний (RAG)' : 'Knowledge Base & RAG',
    upload: isUzLat ? 'Yuklash' : isUzCyr ? 'Юклаш' : isRu ? 'Загрузить' : 'Upload',
    searchPh: isUzLat
      ? 'Hujjatlar ichidan semantik qidiruv...'
      : isUzCyr
      ? 'Ҳужжатлар ичидан семантик қидирув...'
      : isRu
      ? 'Семантический поиск по документам...'
      : 'Search indexed vector chunks...',
    searchBtn: isUzLat ? 'Qidirish' : isUzCyr ? 'Қидириш' : isRu ? 'Поиск' : 'Search',
    matches: isUzLat ? 'Mos bo‘laklar' : isUzCyr ? 'Мос бўлаклар' : isRu ? 'Совпадения' : 'Vector Matches',
    indexedDocs: isUzLat ? 'Indekslangan hujjatlar' : isUzCyr ? 'Индексланган ҳужжатлар' : isRu ? 'Документы' : 'Indexed Documents',
    emptyDocs: isUzLat
      ? 'Hozircha hujjatlar yo‘q. Fayl yuklang yoki pastdagi shablondan foydalaning.'
      : isUzCyr
      ? 'Ҳозирча ҳужжатлар йўқ. Файл юкланг ёки пастдаги шаблондан фойдаланинг.'
      : isRu
      ? 'Нет документов. Загрузите файл или используйте шаблон ниже.'
      : 'No documents indexed yet. Upload a file or use a quick preset below.',
    presets: isUzLat ? 'Tezkor namuna fayllar' : isUzCyr ? 'Тезкор намуна файллар' : isRu ? 'Быстрые шаблоны' : 'Quick Presets',
    analyzeChat: isUzLat ? 'Chatda tahlil qilish' : isUzCyr ? 'Чатда таҳлил қилиш' : isRu ? 'Анализ в чате' : 'Analyze in Chat',
    chars: isUzLat ? 'Belgilar' : isUzCyr ? 'Белгилар' : isRu ? 'Символов' : 'Characters',
    chunks: isUzLat ? 'Bo‘laklar' : isUzCyr ? 'Бўлаклар' : isRu ? 'Чанки' : 'Vector Chunks',
    dim: isUzLat ? 'Vektor o‘lchami' : isUzCyr ? 'Вектор ўлчами' : isRu ? 'Размерность' : 'Embedding Dim',
    status: isUzLat ? 'Holat' : isUzCyr ? 'Ҳолат' : isRu ? 'Статус' : 'Index Status',
    ready: isUzLat ? 'RAG uchun tayyor' : isUzCyr ? 'RAG учун тайёр' : isRu ? 'Готов к RAG' : 'Ready for RAG',
    preview: isUzLat ? 'Tuzilgan ko‘rinish' : isUzCyr ? 'Тузилган кўриниш' : isRu ? 'Просмотр' : 'Structured Preview',
    raw: isUzLat ? 'Asl matn' : isUzCyr ? 'Асл матн' : isRu ? 'Исходный текст' : 'Raw Text',
    selectEmpty: isUzLat
      ? 'Tarkibini ko‘rish uchun chap tomondan hujjatni tanlang yoki yangi fayl yuklang.'
      : isUzCyr
      ? 'Таркибини кўриш учун чап томондан ҳужжатни танланг ёки янги файл юкланг.'
      : isRu
      ? 'Выберите документ слева или загрузите новый файл.'
      : 'Select or upload a document to inspect indexed text and chunks.',
    modalTitle: isUzLat ? 'Bilimlar bazasiga hujjat qo‘shish' : isUzCyr ? 'Билимлар базасига ҳужжат қўшиш' : isRu ? 'Добавить документ в базу' : 'Index Document into Knowledge Base',
    modalHint: isUzLat
      ? 'TXT, CSV, JSON yoki Markdown matnni yuklang va vektor bo‘laklarga ajrating.'
      : isUzCyr
      ? 'TXT, CSV, JSON ёки Markdown матнни юкланг ва вектор бўлакларга ажратинг.'
      : isRu
      ? 'Загрузите TXT, CSV, JSON или Markdown для индексации в RAG.'
      : 'Upload TXT, CSV, JSON, or Markdown text to generate semantic vector chunks.',
    chooseFile: isUzLat ? 'Fayl tanlash' : isUzCyr ? 'Файл танлаш' : isRu ? 'Выбрать файл' : 'Choose File',
    docTitle: isUzLat ? 'Hujjat nomi' : isUzCyr ? 'Ҳужжат номи' : isRu ? 'Название' : 'Document Title',
    docContent: isUzLat ? 'Hujjat matni' : isUzCyr ? 'Ҳужжат матни' : isRu ? 'Содержимое' : 'Document Content',
    cancel: isUzLat ? 'Bekor qilish' : isUzCyr ? 'Бекор қилиш' : isRu ? 'Отмена' : 'Cancel',
    submitIndex: isUzLat ? 'Indekslash va saqlash' : isUzCyr ? 'Индекслаш ва сақлаш' : isRu ? 'Индексировать' : 'Index Document',
  };

  const loadDocuments = async () => {
    try {
      const docs = await api.getDocuments();
      setDocuments(docs);
      if (docs.length > 0 && !activeDoc) {
        setActiveDoc(docs[0]);
      }
    } catch (e) {
      console.error('Failed to load documents', e);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    if (!showUploadModal) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowUploadModal(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [showUploadModal]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setUploadError(null);

    try {
      const doc = await api.uploadDocument(newTitle.trim(), newContent.trim(), {
        type: fileType,
        uploaded_at: new Date().toISOString(),
      });
      setNewTitle('');
      setNewContent('');
      setShowUploadModal(false);
      await loadDocuments();
      setActiveDoc(doc);
    } catch (e: any) {
      setUploadError(e.message || 'Upload failed');
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteDocument(id);
    setConfirmDeleteId(null);
    await loadDocuments();
    if (activeDoc?.id === id) {
      setActiveDoc(null);
    }
  };

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const results = await api.searchDocumentChunks(searchQuery.trim());
      setSearchResults(results);
    } catch (e) {
      console.error('Search failed', e);
    } finally {
      setIsSearching(false);
    }
  };

  const handleFileDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setNewTitle(file.name);
    setFileType(file.type || 'text/plain');

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setNewContent(text || '');
    };
    reader.readAsText(file);
  };

  const loadPreset = (type: 'csv' | 'json' | 'paper' | 'studio') => {
    if (type === 'studio') {
      setNewTitle('studio_knowledge_base.md');
      setFileType('text/markdown');
      setNewContent(`[KOMPANIYA]
Nomi: AI Studiya Pro
Manzil: Toshkent, Yunusobod, 7-mavze
Telefon: +998 90 000 00 00
Email: info@aistudiya.uz
Ish vaqti: Du-Ju 09:00-20:00, Shan 10:00-18:00

[XIZMATLAR VA NARXLAR]
Kurs 1: AI asoslari — 500,000 so'm (1 oy)
Kurs 2: Dasturlash — 800,000 so'm (2 oy)
Kurs 3: Premium to'plam — 1,500,000 so'm (3 oy)

[KO'P SO'RALADIGAN SAVOLLAR]
S: Darslar qachon boshlanadi?
J: Har oyning 1 va 15-sanasida yangi guruhlar ochiladi.

S: Onlayn o'qish mumkinmi?
J: Ha, barcha kurslar onlayn va oflayn formatda mavjud.`);
    } else if (type === 'csv') {
      setNewTitle('q3_financial_metrics.csv');
      setFileType('text/csv');
      setNewContent(`Quarter,Region,Revenue_USD,Operating_Cost_USD,Active_Users,Growth_Rate
Q1-2024,North America,14500000,8200000,420000,18.4%
Q1-2024,Europe,9800000,6100000,285000,14.2%
Q1-2024,Asia Pacific,12200000,7500000,510000,24.8%
Q2-2024,North America,16200000,8900000,465000,21.1%
Q2-2024,Europe,10900000,6400000,310000,16.5%
Q2-2024,Asia Pacific,14100000,8100000,590000,29.3%`);
    } else if (type === 'json') {
      setNewTitle('cloud_cluster_telemetry.json');
      setFileType('application/json');
      setNewContent(
        JSON.stringify(
          {
            cluster_name: 'umidjonai-production-node',
            status: 'HEALTHY',
            vector_db: {
              engine: 'pgvector-compatible',
              index_type: 'HNSW',
              dimensions: 1536,
            },
          },
          null,
          2
        )
      );
    } else {
      setNewTitle('Self_Reflective_Agentic_Reasoning.md');
      setFileType('text/markdown');
      setNewContent(`# Self-Reflective Agentic Reasoning Architecture

## Abstract
Modern AI platforms require verifiable retrieval, structured reasoning, and persistent context to eliminate fabricated answers.

## 1. Vector Indexing & Chunking
Document chunks use cosine similarity ranking: Similarity(A, B) = (A · B) / (||A|| * ||B||).`);
    }
  };

  const docParsed = useMemo(() => {
    if (!activeDoc) return null;
    const content = activeDoc.content.trim();
    const isCsv =
      activeDoc.title.endsWith('.csv') ||
      (content.includes(',') && content.split('\n').length > 1 && content.split('\n')[0].includes(','));
    const isJson =
      activeDoc.title.endsWith('.json') ||
      (content.startsWith('{') && content.endsWith('}')) ||
      (content.startsWith('[') && content.endsWith(']'));

    if (isCsv) {
      const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length > 0) {
        const headers = lines[0].split(',').map((h) => h.trim());
        const rows = lines.slice(1).map((l) => l.split(',').map((c) => c.trim()));
        return { type: 'csv' as const, headers, rows };
      }
    }

    if (isJson) {
      try {
        const parsed = JSON.parse(content);
        return { type: 'json' as const, parsed };
      } catch {
        // Fallback to text
      }
    }

    return { type: 'text' as const };
  }, [activeDoc]);

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full ui-canvas-ambient text-[var(--text-primary)] overflow-hidden">
      {/* Left: Document List & Semantic Search */}
      <div className="w-full lg:w-96 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] flex flex-col bg-[var(--bg-sidebar)] shrink-0">
        <div className="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <h1 className="font-display font-bold text-[var(--text-primary)] text-sm sm:text-base truncate">
              {t.title}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-semibold transition-opacity whitespace-nowrap shrink-0"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>{t.upload}</span>
          </button>
        </div>

        {/* Semantic Search */}
        <div className="p-3 border-b border-[var(--border-subtle)]">
          <form onSubmit={handleSemanticSearch} className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPh}
              className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-20 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            {searchQuery && (
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-2.5 py-1 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-[10px] font-semibold"
                >
                  {isSearching ? '...' : t.searchBtn}
                </button>
              </div>
            )}
          </form>

          {searchResults.length > 0 && (
            <div className="mt-3 p-2.5 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2 max-h-52 overflow-y-auto">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-primary)] tabular-nums">
                <span>
                  {t.matches} ({searchResults.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSearchResults([])}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Clear matches"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {searchResults.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    const matchedDoc = documents.find((d) => d.id === r.document_id || d.title === r.doc_title);
                    if (matchedDoc) setActiveDoc(matchedDoc);
                  }}
                  className="w-full text-left p-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 text-[11px] text-[var(--text-muted)] leading-relaxed transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-muted)] mb-0.5">
                    <span className="font-semibold text-[var(--text-primary)] truncate">{r.doc_title}</span>
                    {typeof r.score === 'number' && (
                      <span className="tabular-nums shrink-0">{(r.score * 100).toFixed(0)}%</span>
                    )}
                  </div>
                  <p className="line-clamp-2 font-mono">{r.content}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Document List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          <p className="text-[11px] font-medium text-[var(--text-muted)] px-1 tabular-nums mb-1.5">
            {t.indexedDocs} ({documents.length})
          </p>

          {documents.length === 0 && (
            <div className="p-6 text-center text-[var(--text-muted)] text-xs">{t.emptyDocs}</div>
          )}

          {documents.map((doc) => {
            const isSelected = activeDoc?.id === doc.id;
            return (
              <div
                key={doc.id}
                onClick={() => setActiveDoc(doc)}
                className={`p-3 ui-card-shell border transition-colors cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? 'bg-[var(--bg-surface)] border-[var(--accent)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-surface)]/60 border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/40'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <FileText className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--text-primary)] truncate text-xs">
                      {doc.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums mt-0.5">
                      {doc.content.length.toLocaleString()} chars · {new Date(doc.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {confirmDeleteId === doc.id ? (
                  <div
                    className="flex items-center gap-1 ml-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-medium"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-1.5 py-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] text-[10px]"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDeleteId(doc.id);
                    }}
                    className="p-1 text-[var(--text-muted)] hover:text-red-500 transition-colors ml-2"
                    title="Delete Document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Presets */}
        <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <p className="text-[11px] font-medium text-[var(--text-muted)] mb-2">{t.presets}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => {
                loadPreset('studio');
                setShowUploadModal(true);
              }}
              className="px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[11px] font-medium hover:border-[var(--accent)]/50 text-center transition-colors truncate"
            >
              + {isUzLat ? 'Studiya KB' : isUzCyr ? 'Студия KB' : isRu ? 'Студия KB' : 'Studio KB'}
            </button>
            <button
              type="button"
              onClick={() => {
                loadPreset('csv');
                setShowUploadModal(true);
              }}
              className="px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[11px] font-medium hover:border-[var(--accent)]/50 text-center transition-colors"
            >
              + CSV
            </button>
            <button
              type="button"
              onClick={() => {
                loadPreset('json');
                setShowUploadModal(true);
              }}
              className="px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[11px] font-medium hover:border-[var(--accent)]/50 text-center transition-colors"
            >
              + JSON
            </button>
            <button
              type="button"
              onClick={() => {
                loadPreset('paper');
                setShowUploadModal(true);
              }}
              className="px-2 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[11px] font-medium hover:border-[var(--accent)]/50 text-center transition-colors"
            >
              + Markdown
            </button>
          </div>
        </div>
      </div>

      {/* Right: Document Content Inspector */}
      <div className="flex-1 flex flex-col p-4 sm:p-6 overflow-y-auto">
        {activeDoc ? (
          <div className="max-w-5xl w-full mx-auto space-y-5">
            {/* Document Header */}
            <div className="pb-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[var(--text-muted)] font-mono mb-1 tabular-nums">
                  {docParsed?.type?.toUpperCase() || 'DOCUMENT'} · {activeDoc.id} ·{' '}
                  {new Date(activeDoc.created_at).toLocaleString()}
                </div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[var(--accent)] shrink-0" />
                  <span>{activeDoc.title}</span>
                </h2>
              </div>

              {onSendToChat && (
                <button
                  type="button"
                  onClick={() =>
                    onSendToChat(
                      `Analyze the indexed document "${activeDoc.title}". Summarize its key findings, metrics, and actionable insights.`
                    )
                  }
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{t.analyzeChat}</span>
                </button>
              )}
            </div>

            {/* Clean KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">{t.chars}</span>
                <p className="text-base font-bold font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                  {activeDoc.content.length.toLocaleString()}
                </p>
              </div>
              <div className="p-3.5 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">{t.chunks}</span>
                <p className="text-base font-bold font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                  {Math.max(1, Math.ceil(activeDoc.content.length / 350))}
                </p>
              </div>
              <div className="p-3.5 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">{t.dim}</span>
                <p className="text-base font-bold font-mono tabular-nums text-[var(--text-primary)] mt-0.5">
                  1536-D
                </p>
              </div>
              <div className="p-3.5 ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <span className="text-xs text-[var(--text-muted)]">{t.status}</span>
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1.5">
                  <CheckCircle className="w-3.5 h-3.5" /> {t.ready}
                </p>
              </div>
            </div>

            {/* Mode Tabs */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setPreviewTab('preview')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    previewTab === 'preview'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {docParsed?.type === 'csv' ? <Table className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{t.preview}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('raw')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    previewTab === 'raw'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>{t.raw}</span>
                </button>
              </div>
            </div>

            {/* Content Display */}
            {previewTab === 'preview' && docParsed?.type === 'csv' && (
              <div className="ui-card-shell bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
                <div className="px-4 py-2.5 bg-[var(--bg-sidebar)] border-b border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] font-mono tabular-nums">
                  <span>
                    {docParsed.rows.length} rows · {docParsed.headers.length} columns
                  </span>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-[var(--bg-sidebar)] text-[var(--text-primary)] border-b border-[var(--border-subtle)] sticky top-0">
                      <tr>
                        <th className="p-2.5 font-semibold text-[var(--text-muted)] w-10">#</th>
                        {docParsed.headers.map((h, i) => (
                          <th key={i} className="p-2.5 font-semibold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums">
                      {docParsed.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-black/[0.03] dark:hover:bg-white/5 transition-colors">
                          <td className="p-2.5 text-[var(--text-muted)] select-none">{rIdx + 1}</td>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-2.5 whitespace-nowrap">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {previewTab === 'preview' && docParsed?.type === 'json' && (
              <pre className="p-4 ui-card-shell bg-[var(--bg-surface)] text-xs font-mono text-[var(--text-primary)] leading-relaxed overflow-x-auto max-h-96 border border-[var(--border-subtle)]">
                {JSON.stringify(docParsed.parsed, null, 2)}
              </pre>
            )}

            {(previewTab === 'raw' || (previewTab === 'preview' && docParsed?.type === 'text')) && (
              <div className="p-4 ui-card-shell bg-[var(--bg-surface)] text-xs font-mono text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto border border-[var(--border-subtle)]">
                {activeDoc.content}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[var(--text-muted)] text-xs">{t.selectEmpty}</div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div
          onClick={() => setShowUploadModal(false)}
          className="fixed inset-0 bg-black/55 dark:bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-umidjon-modal-enter w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 shadow-2xl text-[var(--text-primary)]"
          >
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] mb-1">{t.modalTitle}</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">{t.modalHint}</p>

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  {t.chooseFile}
                </label>
                <input
                  type="file"
                  onChange={handleFileDrop}
                  className="w-full text-xs text-[var(--text-muted)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[var(--border-subtle)] file:text-xs file:font-semibold file:bg-[var(--bg-canvas)] file:text-[var(--text-primary)] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  {t.docTitle}
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  {t.docContent}
                </label>
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  rows={6}
                  className="w-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-lg p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none font-mono"
                  required
                />
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
                  {uploadError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-semibold transition-opacity"
                >
                  {t.submitIndex}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
