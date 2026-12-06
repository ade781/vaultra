import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Plus,
  Copy,
  Check,
  ExternalLink,
  Pencil,
  Trash2,
  X,
  Search,
  Link2,
  FileText,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import * as api from '../services/api';
import { WOOD_MEDIA } from '../utils/woodTextures';
import { copyToClipboardSafe } from '../utils/clipboardHelper';
import { playTumblerTick } from '../utils/soundHelper';

const DOMAIN_PATTERN =
  /^(?:www\.)?[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+(?::\d{1,5})?(?:[/?#][^\s]*)?$/;

const FILE_EXT_EXCLUSIONS = new Set([
  'txt', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'zip', 'rar',
  'csv', 'json', 'js', 'jsx', 'ts', 'tsx', 'css', 'html', 'md',
]);

/**
 * Safely classifies an entry as a web URL or plain text note.
 * Only permits http:// and https:// targets.
 */
function parseEntryContent(rawContent) {
  const trimmed = String(rawContent || '').trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return { isLink: false, href: null };
  }

  let candidate = null;
  if (/^https?:\/\//i.test(trimmed)) {
    candidate = trimmed;
  } else if (DOMAIN_PATTERN.test(trimmed)) {
    const hasPathOrPort = /[/:?#]/.test(trimmed);
    const lastSegment = trimmed.split('.').pop()?.toLowerCase() || '';
    if (!hasPathOrPort && FILE_EXT_EXCLUSIONS.has(lastSegment)) {
      return { isLink: false, href: null };
    }
    candidate = `https://${trimmed}`;
  }

  if (!candidate) {
    return { isLink: false, href: null };
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { isLink: true, href: parsed.href };
    }
  } catch {
    return { isLink: false, href: null };
  }

  return { isLink: false, href: null };
}

/**
 * Formats an ISO timestamp into dd MMM yyyy, HH:mm (id-ID).
 */
function formatLedgerTimestamp(dateString) {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    const datePart = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${datePart}, ${hours}:${minutes}`;
  } catch {
    return '-';
  }
}

export default function QuickLinksPage({ showToast }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Quick capture single input
  const [draft, setDraft] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const captureInputRef = useRef(null);

  // Client-side filter (shown when entries.length > 3)
  const [filterQuery, setFilterQuery] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingEditId, setSavingEditId] = useState(null);
  const editInputRef = useRef(null);

  // Inline 2-step delete confirm state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Copy visual confirmation
  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  const loadEntries = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getQuickLinks();
      setEntries(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching quick links:', err);
      setError(err.message || 'Gagal memuat catatan link dari server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEntries();
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, [loadEntries]);

  useEffect(() => {
    if (editingId !== null && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const handleCaptureSubmit = async (e) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isSubmitting) {
      captureInputRef.current?.focus();
      return;
    }

    try {
      setIsSubmitting(true);
      const created = await api.createQuickLink(cleaned);
      setEntries((prev) => [created, ...prev]);
      setDraft('');
      playTumblerTick();
      if (showToast) {
        showToast('Catatan tersimpan', 'success');
      }
      requestAnimationFrame(() => {
        captureInputRef.current?.focus();
      });
    } catch (err) {
      if (showToast) {
        showToast(err.message || 'Gagal menyimpan catatan', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async (entry) => {
    const ok = await copyToClipboardSafe(entry.content);
    if (ok) {
      playTumblerTick();
      setCopiedId(entry.id);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedId(null);
      }, 1800);
      if (showToast) {
        showToast('Tersalin ke papan klip', 'success');
      }
    } else if (showToast) {
      showToast('Gagal menyalin catatan', 'error');
    }
  };

  const handleStartEdit = (entry) => {
    setConfirmDeleteId(null);
    setEditingId(entry.id);
    setEditText(entry.content || '');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleSaveEdit = async (id) => {
    const cleaned = editText.trim();
    if (!cleaned || savingEditId !== null) return;

    try {
      setSavingEditId(id);
      const updated = await api.updateQuickLink(id, cleaned);
      setEntries((prev) => prev.map((row) => (row.id === id ? updated : row)));
      setEditingId(null);
      setEditText('');
      playTumblerTick();
      if (showToast) {
        showToast('Catatan diperbarui', 'success');
      }
    } catch (err) {
      if (showToast) {
        showToast(err.message || 'Gagal memperbarui catatan', 'error');
      }
    } finally {
      setSavingEditId(null);
    }
  };

  const handleRequestDelete = (id) => {
    setEditingId(null);
    setEditText('');
    setConfirmDeleteId(id);
  };

  const handleConfirmDelete = async (id) => {
    if (deletingId !== null) return;
    try {
      setDeletingId(id);
      await api.deleteQuickLink(id);
      setEntries((prev) => prev.filter((row) => row.id !== id));
      setConfirmDeleteId(null);
      playTumblerTick();
      if (showToast) {
        showToast('Catatan dihapus', 'success');
      }
    } catch (err) {
      if (showToast) {
        showToast(err.message || 'Gagal menghapus catatan', 'error');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const filteredEntries = useMemo(() => {
    const q = filterQuery.toLowerCase().trim();
    if (!q) return entries;
    return entries.filter((entry) => entry.content?.toLowerCase().includes(q));
  }, [entries, filterQuery]);

  return (
    <div className="space-y-6">
      {/* 1. Workbench Woodcraft Header Strip */}
      <section
        className="rounded-2xl border border-[#8E7458]/60 shadow-sm overflow-hidden relative"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(38, 24, 15, 0.90) 0%, rgba(38, 24, 15, 0.72) 60%, rgba(38, 24, 15, 0.45) 100%), url(${WOOD_MEDIA.workbenchStrip})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div
          className="h-[2px] w-full pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, #E2B574 0%, rgba(226, 181, 116, 0.2) 70%, transparent 100%)',
          }}
        />
        <div className="px-5 py-5 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E2B574] mb-1">
              Meja Kerja Cepat
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF4EA] leading-tight">
              Catatan Link
            </h1>
            <p className="text-xs sm:text-sm text-[#F3DEC0] mt-1.5 leading-relaxed">
              Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom tanpa formulir panjang.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-end">
            <div className="px-3.5 py-2 rounded-xl bg-[#26180F]/90 border border-[#E2B574]/50 text-[#FAF4EA] flex items-center gap-2 shadow-xs">
              <span className="font-mono text-sm font-semibold text-[#E2B574]">
                {entries.length}
              </span>
              <span className="text-xs font-medium text-[#F3DEC0]">Catatan</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Single-Input Quick Capture Rail */}
      <section
        aria-label="Tambah catatan cepat"
        className="rounded-2xl bg-[#FFFDF9] border border-[#DDD0BE] shadow-sm p-3.5 sm:p-4"
      >
        <form onSubmit={handleCaptureSubmit} className="flex items-stretch gap-2.5 sm:gap-3">
          <label htmlFor="quick-link-capture-input" className="sr-only">
            Tempel tautan atau tulis catatan teks
          </label>
          <input
            id="quick-link-capture-input"
            ref={captureInputRef}
            type="text"
            maxLength={5000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Tempel tautan atau tulis catatan teks apa saja..."
            autoComplete="off"
            className="flex-1 min-w-0 min-h-[48px] px-4 py-3 rounded-xl bg-[#F7F2EA]/65 border border-[#8E7458] text-sm text-[#1F140D] placeholder-[#6D533E] focus:bg-[#FFFDF9] focus:border-[#8C5A1E] transition-colors duration-100"
          />
          <button
            type="submit"
            disabled={isSubmitting || !draft.trim()}
            aria-label="Tambah catatan"
            className="min-w-[48px] min-h-[48px] px-4 sm:px-5 rounded-xl bg-[#26180F] hover:bg-[#472D1C] disabled:opacity-45 disabled:cursor-not-allowed text-[#FAF4EA] border border-[#8C5A1E] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation focus-visible:outline-[#E2B574]"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#E2B574]" />
            ) : (
              <Plus className="w-5 h-5 stroke-[2.5] text-[#E2B574]" />
            )}
            <span className="hidden sm:inline">Tambah</span>
          </button>
        </form>
        <p className="text-[11px] text-[#6D533E] mt-2 px-1">
          Tekan Enter atau tombol + untuk menyimpan tautan maupun catatan teks biasa.
        </p>
      </section>

      {/* 3. Chronological Editorial Ledger Panel */}
      <section className="rounded-2xl bg-[#FFFDF9] border border-[#DDD0BE] shadow-sm overflow-hidden">
        {/* Subtle Cedar Wood Top Frame Rail */}
        <div
          className="h-2 w-full border-b border-[#472D1C]/25"
          style={{
            backgroundImage: `url(${WOOD_MEDIA.cedar})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        {/* Ledger Toolbar Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#EFE6D8]/70 border-b border-[#DDD0BE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F140D]">
              Daftar Catatan Tersimpan
            </h2>
            <span className="px-2 py-0.5 rounded-md bg-[#FFFDF9] border border-[#DDD0BE] font-mono text-xs font-medium text-[#5A4332]">
              {filterQuery.trim()
                ? `${filteredEntries.length}/${entries.length}`
                : entries.length}
            </span>
          </div>

          {entries.length > 3 && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#6D533E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="quick-link-filter-input" className="sr-only">
                Cari di catatan tersimpan
              </label>
              <input
                id="quick-link-filter-input"
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Cari di catatan tersimpan..."
                className="w-full min-h-[44px] pl-9 pr-10 py-2 rounded-xl bg-[#FFFDF9] border border-[#8E7458] text-xs sm:text-sm text-[#1F140D] placeholder-[#6D533E] focus:border-[#8C5A1E] transition-colors duration-100"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  aria-label="Bersihkan filter catatan"
                  className="min-w-[36px] min-h-[36px] absolute right-1 top-1/2 -translate-y-1/2 rounded-lg text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] inline-flex items-center justify-center transition-colors duration-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* UI State A: Loading */}
        {loading && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#5A4332]">
              <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E]" />
              <span>Memuat catatan link...</span>
            </div>
            <div className="space-y-2.5" aria-hidden="true">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="p-4 rounded-xl bg-[#F7F2EA]/70 border border-[#DDD0BE] flex items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 w-24 rounded bg-[#EFE6D8]" />
                    <div className="h-4 w-3/4 rounded bg-[#EFE6D8]" />
                  </div>
                  <div className="h-9 w-24 rounded-lg bg-[#EFE6D8] shrink-0" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* UI State B: Error */}
        {!loading && error && (
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FDF2F2] text-[#9B2226]">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#9B2226]" />
              <div>
                <p className="text-sm font-semibold text-[#9B2226]">
                  Tidak dapat memuat catatan
                </p>
                <p className="text-xs text-[#9B2226]/90 mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadEntries}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Muat Ulang</span>
            </button>
          </div>
        )}

        {/* UI State C: Empty (No Entries Yet) */}
        {!loading && !error && entries.length === 0 && (
          <div className="px-5 py-10 sm:py-12 flex flex-col items-center text-center">
            <div className="w-full max-w-sm rounded-2xl overflow-hidden border-2 border-[#472D1C]/35 shadow-sm mb-5 bg-[#26180F]">
              <img
                src={WOOD_MEDIA.workbenchStrip}
                alt="Baki meja kerja kayu Vaultra"
                loading="lazy"
                decoding="async"
                className="w-full aspect-[16/7] object-cover"
              />
            </div>
            <h3 className="font-display text-lg font-bold text-[#1F140D]">
              Meja Catatan Masih Kosong
            </h3>
            <p className="text-xs sm:text-sm text-[#5A4332] max-w-md mt-1.5 leading-relaxed">
              Belum ada catatan tersimpan. Tempel tautan atau ketik teks apa saja di kolom atas, lalu tekan tombol +.
            </p>
          </div>
        )}

        {/* UI State C2: Filter produced 0 matches */}
        {!loading && !error && entries.length > 0 && filteredEntries.length === 0 && (
          <div className="px-5 py-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#1F140D]">
              Tidak ada catatan yang cocok dengan &ldquo;{filterQuery}&rdquo;
            </p>
            <p className="text-xs text-[#5A4332]">
              Coba kata kunci lain atau bersihkan pencarian untuk melihat seluruh daftar.
            </p>
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EFE6D8] hover:bg-[#DDD0BE] text-[#1F140D] border border-[#8E7458] text-xs sm:text-sm font-semibold transition-colors duration-100 cursor-pointer"
            >
              Bersihkan Pencarian
            </button>
          </div>
        )}

        {/* Chronological Ledger Rows */}
        {!loading && !error && filteredEntries.length > 0 && (
          <ul className="divide-y divide-[#DDD0BE]" role="list">
            {filteredEntries.map((entry) => {
              const { isLink, href } = parseEntryContent(entry.content);
              const isEditing = editingId === entry.id;
              const isConfirmingDelete = confirmDeleteId === entry.id;
              const isCopied = copiedId === entry.id;
              const isSaving = savingEditId === entry.id;
              const isDeleting = deletingId === entry.id;

              return (
                <li
                  key={entry.id}
                  className={`relative pl-4 pr-4 sm:pl-6 sm:pr-5 py-4 transition-colors duration-100 ${
                    isEditing ? 'bg-[#F7F2EA]/80' : 'bg-[#FFFDF9] hover:bg-[#F7F2EA]/55'
                  }`}
                >
                  {/* Vertical timber accent edge */}
                  <div
                    aria-hidden="true"
                    className={`absolute left-0 top-0 bottom-0 w-1 ${
                      isLink ? 'bg-[#8C5A1E]' : 'bg-[#8E7458]/60'
                    }`}
                  />

                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSaveEdit(entry.id);
                      }}
                      className="space-y-3"
                    >
                      <label htmlFor={`edit-entry-${entry.id}`} className="sr-only">
                        Ubah isi catatan
                      </label>
                      <input
                        id={`edit-entry-${entry.id}`}
                        ref={editInputRef}
                        type="text"
                        maxLength={5000}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            handleCancelEdit();
                          }
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#8C5A1E] text-sm text-[#1F140D] transition-colors duration-100"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={isSaving}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE6D8] text-[#5A4332] border border-[#8E7458] text-xs sm:text-sm font-semibold transition-colors duration-100 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={isSaving || !editText.trim()}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#26180F] hover:bg-[#472D1C] disabled:opacity-50 text-[#FAF4EA] border border-[#8C5A1E] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors duration-100 cursor-pointer focus-visible:outline-[#E2B574]"
                        >
                          {isSaving && <Loader2 className="w-4 h-4 animate-spin text-[#E2B574]" />}
                          <span>Simpan</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      {/* Left: Metadata & Content */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center flex-wrap gap-2">
                          {isLink ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF6E6] text-[#8A4B08] border border-[#E2B574] text-[11px] font-semibold">
                              <Link2 className="w-3 h-3" />
                              Tautan
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EFE6D8] text-[#5A4332] border border-[#DDD0BE] text-[11px] font-semibold">
                              <FileText className="w-3 h-3" />
                              Teks
                            </span>
                          )}
                          <time
                            dateTime={entry.createdAt}
                            className="font-mono text-[11px] text-[#6D533E]"
                          >
                            {formatLedgerTimestamp(entry.createdAt)}
                          </time>
                        </div>

                        {isLink ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block font-mono text-xs sm:text-sm text-[#7A4E1D] hover:text-[#26180F] underline decoration-[#8C5A1E]/40 underline-offset-2 break-all"
                          >
                            {entry.content}
                          </a>
                        ) : (
                          <p className="text-sm text-[#1F140D] break-words whitespace-pre-wrap leading-relaxed">
                            {entry.content}
                          </p>
                        )}
                      </div>

                      {/* Right: 44px Accessible Row Actions */}
                      <div className="flex items-center flex-wrap gap-1.5 shrink-0">
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#FDF2F2] border border-[#9B2226]/35">
                            <span className="text-xs font-semibold text-[#9B2226] px-2">
                              Hapus?
                            </span>
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(entry.id)}
                              disabled={isDeleting}
                              className="min-w-[44px] min-h-[44px] px-3 rounded-lg bg-[#9B2226] hover:bg-[#7E1B1E] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors duration-100 cursor-pointer"
                            >
                              {isDeleting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                'Ya'
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isDeleting}
                              className="min-w-[44px] min-h-[44px] px-3 rounded-lg bg-[#FFFDF9] hover:bg-[#EFE6D8] text-[#1F140D] border border-[#8E7458] text-xs font-semibold inline-flex items-center justify-center transition-colors duration-100 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCopy(entry)}
                              className={`min-w-[44px] min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation ${
                                isCopied
                                  ? 'bg-[#EEF7F1] text-[#1B5E38] border-[#1B5E38]/40'
                                  : 'bg-[#FFFDF9] hover:bg-[#EFE6D8] text-[#1F140D] border-[#DDD0BE] hover:border-[#8E7458]'
                              }`}
                              aria-label="Salin catatan"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-4 h-4 text-[#1B5E38]" />
                                  <span>Tersalin</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-4 h-4 text-[#5A4332]" />
                                  <span>Salin</span>
                                </>
                              )}
                            </button>

                            {isLink && (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[#8C5A1E] hover:bg-[#7A4E1D] text-white border border-[#8C5A1E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 touch-manipulation"
                                aria-label="Buka tautan di tab baru"
                              >
                                <ExternalLink className="w-4 h-4" />
                                <span>Buka</span>
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() => handleStartEdit(entry)}
                              className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE6D8] text-[#5A4332] hover:text-[#1F140D] border border-[#DDD0BE] hover:border-[#8E7458] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation"
                              aria-label="Edit catatan"
                              title="Edit catatan"
                            >
                              <Pencil className="w-4 h-4" />
                              <span className="sr-only sm:not-sr-only">Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRequestDelete(entry.id)}
                              className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#FDF2F2] text-[#5A4332] hover:text-[#9B2226] border border-[#DDD0BE] hover:border-[#9B2226]/40 text-xs font-semibold inline-flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation"
                              aria-label="Hapus catatan"
                              title="Hapus catatan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
