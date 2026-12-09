import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Plus,
  ClipboardPaste,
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

/**
 * Classifies an entry timestamp into local calendar day buckets:
 * 'today' (Hari Ini), 'yesterday' (Kemarin), or 'older' (Sebelumnya).
 */
function getChronologicalBucket(dateString, referenceDate) {
  if (!dateString) return 'older';
  const parsed = new Date(dateString);
  if (isNaN(parsed.getTime())) return 'older';

  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const yesterdayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - 1
  );
  const entryDayStart = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );

  if (entryDayStart.getTime() === todayStart.getTime()) {
    return 'today';
  }
  if (entryDayStart.getTime() === yesterdayStart.getTime()) {
    return 'yesterday';
  }
  return 'older';
}

/**
 * Restores a deleted entry back into the entries array deduplicated and sorted newest first.
 */
function restoreEntrySorted(list, entry) {
  const withoutDuplicate = list.filter((row) => row.id !== entry.id);
  return [...withoutDuplicate, entry].sort((a, b) => {
    const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
    return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
  });
}

export default function QuickLinksPage({ showToast, focusCaptureSignal = 0 }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Quick capture single input
  const [draft, setDraft] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCaptureHighlighted, setIsCaptureHighlighted] = useState(false);
  const captureInputRef = useRef(null);
  const captureSectionRef = useRef(null);

  // Client-side filter (shown when entries.length > 3)
  const [filterQuery, setFilterQuery] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingEditId, setSavingEditId] = useState(null);
  const editInputRef = useRef(null);

  // Pending instant deletes with 5-second undo window (id -> { timerId, entry })
  const pendingDeletesRef = useRef(new Map());
  const isMountedRef = useRef(true);

  // Copy visual confirmation
  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  const loadEntries = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getQuickLinks();
      const list = Array.isArray(data) ? data : [];
      setEntries(list.filter((row) => !pendingDeletesRef.current.has(row.id)));
    } catch (err) {
      console.error('Error fetching quick links:', err);
      setError(err.message || 'Gagal memuat catatan link dari server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  // Focus & pulse quick capture rail when triggered from mobile bottom bar '+'
  useEffect(() => {
    if (!focusCaptureSignal) return;
    captureSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setIsCaptureHighlighted(true);
    const focusTimer = setTimeout(() => {
      captureInputRef.current?.focus();
    }, 120);
    const pulseTimer = setTimeout(() => {
      setIsCaptureHighlighted(false);
    }, 1000);
    return () => {
      clearTimeout(focusTimer);
      clearTimeout(pulseTimer);
    };
  }, [focusCaptureSignal]);

  // Cleanup copy timer and flush pending deletions on unmount so no deletion is silently lost
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      const pendingMap = pendingDeletesRef.current;
      if (pendingMap.size > 0) {
        for (const [id, pending] of pendingMap.entries()) {
          clearTimeout(pending.timerId);
          api.deleteQuickLink(id).catch(() => {});
        }
        pendingMap.clear();
      }
    };
  }, []);

  useEffect(() => {
    if (editingId !== null && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const handlePasteFromClipboard = async () => {
    if (isSubmitting) return;
    try {
      if (!navigator?.clipboard?.readText) {
        throw new Error('Clipboard API unsupported');
      }
      const rawText = await navigator.clipboard.readText();
      const pasted = String(rawText || '').trim();
      if (!pasted) {
        if (showToast) {
          showToast('Papan klip kosong', 'error');
        }
        captureInputRef.current?.focus();
        return;
      }

      setDraft((prev) => {
        const existing = prev.trim();
        const combined = existing ? `${existing} ${pasted}` : pasted;
        return combined.slice(0, 5000);
      });
      requestAnimationFrame(() => {
        captureInputRef.current?.focus();
      });
      if (showToast) {
        showToast('Teks ditempel. Tekan + atau Enter untuk menyimpan.', 'success');
      }
    } catch {
      if (showToast) {
        showToast(
          'Izin papan klip ditolak browser. Tempel langsung ke kolom input.',
          'error'
        );
      }
      requestAnimationFrame(() => {
        captureInputRef.current?.focus();
      });
    }
  };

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

  const handleUndoDelete = useCallback(
    (id) => {
      const pending = pendingDeletesRef.current.get(id);
      if (!pending) return;

      clearTimeout(pending.timerId);
      pendingDeletesRef.current.delete(id);

      setEntries((prev) => restoreEntrySorted(prev, pending.entry));
      if (showToast) {
        showToast('Penghapusan dibatalkan', 'success', { duration: 2200 });
      }
    },
    [showToast]
  );

  const handleInstantDelete = useCallback(
    (entry) => {
      if (!entry || pendingDeletesRef.current.has(entry.id)) return;

      if (editingId === entry.id) {
        setEditingId(null);
        setEditText('');
      }

      setEntries((prev) => prev.filter((row) => row.id !== entry.id));

      const timerId = setTimeout(async () => {
        pendingDeletesRef.current.delete(entry.id);
        try {
          await api.deleteQuickLink(entry.id);
        } catch (err) {
          console.error('Error deleting quick link:', err);
          if (isMountedRef.current) {
            setEntries((prev) => restoreEntrySorted(prev, entry));
            if (showToast) {
              showToast('Gagal menghapus catatan di server', 'error');
            }
          }
        }
      }, 5000);

      pendingDeletesRef.current.set(entry.id, { timerId, entry });

      if (showToast) {
        showToast('Catatan dihapus', 'success', {
          actionLabel: 'Urungkan',
          duration: 5000,
          onAction: () => handleUndoDelete(entry.id),
        });
      }
    },
    [editingId, handleUndoDelete, showToast]
  );

  const filteredEntries = useMemo(() => {
    const q = filterQuery.toLowerCase().trim();
    if (!q) return entries;
    return entries.filter((entry) => entry.content?.toLowerCase().includes(q));
  }, [entries, filterQuery]);

  const groupedEntries = useMemo(() => {
    const now = new Date();
    const buckets = {
      today: [],
      yesterday: [],
      older: [],
    };

    for (const entry of filteredEntries) {
      const bucket = getChronologicalBucket(entry.createdAt, now);
      buckets[bucket].push(entry);
    }

    return [
      { key: 'today', title: 'Hari Ini', items: buckets.today },
      { key: 'yesterday', title: 'Kemarin', items: buckets.yesterday },
      { key: 'older', title: 'Sebelumnya', items: buckets.older },
    ].filter((group) => group.items.length > 0);
  }, [filteredEntries]);

  return (
    <div className="space-y-6">
      {/* 1. Workbench Woodcraft Header Strip */}
      <section
        className="rounded-2xl border border-[#8E7458]/60 dark:border-[#9E8264]/45 shadow-sm overflow-hidden relative"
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
        <div className="px-4 py-4 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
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
            <div className="px-3.5 py-2 rounded-xl bg-[#26180F]/90 dark:bg-[#160E09]/90 border border-[#E2B574]/50 text-[#FAF4EA] flex items-center gap-2 shadow-xs">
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
        ref={captureSectionRef}
        aria-label="Tambah catatan cepat"
        className={`rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border shadow-sm p-3 sm:p-4 transition-colors duration-200 ${
          isCaptureHighlighted
            ? 'border-[#8C5A1E] dark:border-[#E2B574] vaultra-capture-pulse'
            : 'border-[#DDD0BE] dark:border-[#432D1F]'
        }`}
      >
        <form onSubmit={handleCaptureSubmit} className="flex items-stretch gap-1.5 sm:gap-2.5">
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
            placeholder="Tempel tautan atau tulis catatan..."
            autoComplete="off"
            className="flex-1 min-w-0 min-h-[48px] px-3 sm:px-4 py-3 rounded-xl bg-[#F7F2EA]/75 dark:bg-[#2B1C13] border border-[#8E7458] dark:border-[#9E8264] text-sm text-[#1F140D] dark:text-[#F5EDE0] placeholder-[#6D533E] dark:placeholder-[#BBA289] focus:bg-[#FFFDF9] dark:focus:bg-[#21150E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus:border-[#8C5A1E] dark:focus:border-[#E2B574] transition-colors duration-100"
          />
          <button
            type="button"
            onClick={handlePasteFromClipboard}
            disabled={isSubmitting}
            aria-label="Tempel dari papan klip"
            title="Tempel dari papan klip"
            className="min-w-[48px] min-h-[48px] px-3 sm:px-4 rounded-xl bg-[#EFE6D8] hover:bg-[#E4D6C2] dark:bg-[#2B1C13] dark:hover:bg-[#3A2517] disabled:opacity-45 disabled:cursor-not-allowed text-[#1F140D] dark:text-[#F5EDE0] border border-[#8E7458] dark:border-[#9E8264] font-semibold text-sm inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
          >
            <ClipboardPaste className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#7A4E1D] dark:text-[#E2B574] shrink-0" />
            <span className="hidden sm:inline">Tempel</span>
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !draft.trim()}
            aria-label="Tambah catatan"
            className="min-w-[48px] min-h-[48px] px-3.5 sm:px-5 rounded-xl bg-[#26180F] hover:bg-[#472D1C] dark:bg-[#E2B574] dark:hover:bg-[#EBC68E] disabled:opacity-45 disabled:cursor-not-allowed text-[#FAF4EA] dark:text-[#160E09] border border-[#8C5A1E] dark:border-[#E2B574] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#E2B574] dark:text-[#160E09]" />
            ) : (
              <Plus className="w-5 h-5 stroke-[2.5] text-[#E2B574] dark:text-[#160E09]" />
            )}
            <span className="hidden sm:inline">Tambah</span>
          </button>
        </form>
        <p className="text-[11px] text-[#6D533E] dark:text-[#BBA289] mt-2 px-1">
          Tekan Enter, tombol Tempel, atau tombol + untuk menyimpan tautan maupun catatan teks biasa.
        </p>
      </section>

      {/* 3. Chronological Editorial Ledger Panel */}
      <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] shadow-sm overflow-hidden">
        {/* Subtle Cedar Wood Top Frame Rail */}
        <div
          className="h-2 w-full border-b border-[#472D1C]/25 dark:border-[#432D1F]"
          style={{
            backgroundImage: `url(${WOOD_MEDIA.cedar})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        {/* Ledger Toolbar Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#EFE6D8]/70 dark:bg-[#2B1C13] border-b border-[#DDD0BE] dark:border-[#432D1F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1F140D] dark:text-[#F5EDE0]">
              Daftar Catatan Tersimpan
            </h2>
            <span className="px-2 py-0.5 rounded-md bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] font-mono text-xs font-medium text-[#5A4332] dark:text-[#D6C3AE]">
              {filterQuery.trim()
                ? `${filteredEntries.length}/${entries.length}`
                : entries.length}
            </span>
          </div>

          {entries.length > 3 && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#6D533E] dark:text-[#BBA289] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="quick-link-filter-input" className="sr-only">
                Cari di catatan tersimpan
              </label>
              <input
                id="quick-link-filter-input"
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Cari di catatan tersimpan..."
                className="w-full min-h-[44px] pl-9 pr-11 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#8E7458] dark:border-[#9E8264] text-xs sm:text-sm text-[#1F140D] dark:text-[#F5EDE0] placeholder-[#6D533E] dark:placeholder-[#BBA289] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus:border-[#8C5A1E] dark:focus:border-[#E2B574] transition-colors duration-100"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => setFilterQuery('')}
                  aria-label="Bersihkan filter catatan"
                  className="min-w-[44px] min-h-[44px] absolute right-0 top-1/2 -translate-y-1/2 rounded-xl text-[#5A4332] dark:text-[#D6C3AE] hover:text-[#1F140D] dark:hover:text-[#F5EDE0] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] inline-flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation"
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
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#5A4332] dark:text-[#D6C3AE]">
              <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
              <span>Memuat catatan link...</span>
            </div>
            <div className="space-y-2.5" aria-hidden="true">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="p-4 rounded-xl bg-[#F7F2EA]/70 dark:bg-[#2B1C13]/80 border border-[#DDD0BE] dark:border-[#432D1F] flex items-center justify-between gap-4 animate-pulse"
                >
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 w-24 rounded bg-[#EFE6D8] dark:bg-[#432D1F]/70" />
                    <div className="h-4 w-3/4 rounded bg-[#EFE6D8] dark:bg-[#432D1F]/70" />
                  </div>
                  <div className="h-9 w-24 rounded-lg bg-[#EFE6D8] dark:bg-[#432D1F]/70 shrink-0" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* UI State B: Error */}
        {!loading && error && (
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FDF2F2] dark:bg-[#3B1517] text-[#9B2226] dark:text-[#F8B4B4]">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#9B2226] dark:text-[#F8B4B4]" />
              <div>
                <p className="text-sm font-semibold text-[#9B2226] dark:text-[#F8B4B4]">
                  Tidak dapat memuat catatan
                </p>
                <p className="text-xs text-[#9B2226]/90 dark:text-[#F8B4B4] mt-0.5">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadEntries}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] dark:bg-[#F8B4B4] dark:hover:bg-[#FCD2D2] text-white dark:text-[#3B1517] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Muat Ulang</span>
            </button>
          </div>
        )}

        {/* UI State C: Empty (No Entries Yet) */}
        {!loading && !error && entries.length === 0 && (
          <div className="px-5 py-10 sm:py-12 flex flex-col items-center text-center">
            <div className="w-full max-w-sm rounded-2xl overflow-hidden border-2 border-[#472D1C]/35 dark:border-[#9E8264]/45 shadow-sm mb-5 bg-[#26180F] dark:bg-[#160E09]">
              <img
                src={WOOD_MEDIA.workbenchStrip}
                alt="Baki meja kerja kayu Vaultra"
                loading="lazy"
                decoding="async"
                className="w-full aspect-[16/7] object-cover"
              />
            </div>
            <h3 className="font-display text-lg font-bold text-[#1F140D] dark:text-[#F5EDE0]">
              Meja Catatan Masih Kosong
            </h3>
            <p className="text-xs sm:text-sm text-[#5A4332] dark:text-[#D6C3AE] max-w-md mt-1.5 leading-relaxed">
              Belum ada catatan tersimpan. Gunakan tombol Tempel atau ketik teks apa saja di kolom atas, lalu tekan tombol +.
            </p>
          </div>
        )}

        {/* UI State C2: Filter produced 0 matches */}
        {!loading && !error && entries.length > 0 && filteredEntries.length === 0 && (
          <div className="px-5 py-10 text-center space-y-3">
            <p className="text-sm font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
              Tidak ada catatan yang cocok dengan &ldquo;{filterQuery}&rdquo;
            </p>
            <p className="text-xs text-[#5A4332] dark:text-[#D6C3AE]">
              Coba kata kunci lain atau bersihkan pencarian untuk melihat seluruh daftar.
            </p>
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EFE6D8] hover:bg-[#DDD0BE] dark:bg-[#2B1C13] dark:hover:bg-[#3A2517] text-[#1F140D] dark:text-[#F5EDE0] border border-[#8E7458] dark:border-[#9E8264] text-xs sm:text-sm font-semibold transition-colors duration-100 cursor-pointer touch-manipulation"
            >
              Bersihkan Pencarian
            </button>
          </div>
        )}

        {/* Chronological Grouped Ledger Sections */}
        {!loading && !error && groupedEntries.length > 0 && (
          <div className="divide-y divide-[#DDD0BE] dark:divide-[#432D1F]">
            {groupedEntries.map((group) => (
              <div key={group.key}>
                {/* Editorial Chronological Section Divider */}
                <div className="px-4 sm:px-6 py-2.5 bg-[#F7F2EA]/85 dark:bg-[#2B1C13]/80 border-b border-[#DDD0BE] dark:border-[#432D1F] flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A4332] dark:text-[#D6C3AE]">
                    {group.title}
                  </h3>
                  <span className="font-mono text-[11px] font-semibold text-[#5A4332] dark:text-[#D6C3AE] px-2 py-0.5 rounded-md bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F]">
                    {group.items.length}
                  </span>
                </div>

                <ul
                  className="divide-y divide-[#DDD0BE] dark:divide-[#432D1F]"
                  role="list"
                  aria-label={`Catatan ${group.title}`}
                >
                  {group.items.map((entry) => {
                    const { isLink, href } = parseEntryContent(entry.content);
                    const isEditing = editingId === entry.id;
                    const isCopied = copiedId === entry.id;
                    const isSaving = savingEditId === entry.id;

                    return (
                      <li
                        key={entry.id}
                        className={`relative pl-4 pr-4 sm:pl-6 sm:pr-5 py-4 transition-colors duration-100 ${
                          isEditing
                            ? 'bg-[#F7F2EA]/85 dark:bg-[#2B1C13]'
                            : 'bg-[#FFFDF9] dark:bg-[#21150E] hover:bg-[#F7F2EA]/60 dark:hover:bg-[#2B1C13]/75'
                        }`}
                      >
                        {/* Vertical timber accent edge */}
                        <div
                          aria-hidden="true"
                          className={`absolute left-0 top-0 bottom-0 w-1 ${
                            isLink
                              ? 'bg-[#8C5A1E] dark:bg-[#E2B574]'
                              : 'bg-[#8E7458]/60 dark:bg-[#9E8264]/50'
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
                              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#8C5A1E] dark:border-[#E2B574] text-sm text-[#1F140D] dark:text-[#F5EDE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                disabled={isSaving}
                                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#21150E] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] text-[#5A4332] dark:text-[#D6C3AE] border border-[#8E7458] dark:border-[#9E8264] text-xs sm:text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
                              >
                                Batal
                              </button>
                              <button
                                type="submit"
                                disabled={isSaving || !editText.trim()}
                                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#26180F] hover:bg-[#472D1C] dark:bg-[#E2B574] dark:hover:bg-[#EBC68E] disabled:opacity-50 text-[#FAF4EA] dark:text-[#160E09] border border-[#8C5A1E] dark:border-[#E2B574] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
                              >
                                {isSaving && (
                                  <Loader2 className="w-4 h-4 animate-spin text-[#E2B574] dark:text-[#160E09]" />
                                )}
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
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF6E6] dark:bg-[#3A2609] text-[#8A4B08] dark:text-[#FDE68A] border border-[#E2B574] dark:border-[#E2B574]/45 text-[11px] font-semibold">
                                    <Link2 className="w-3 h-3" />
                                    Tautan
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EFE6D8] dark:bg-[#2B1C13] text-[#5A4332] dark:text-[#D6C3AE] border border-[#DDD0BE] dark:border-[#432D1F] text-[11px] font-semibold">
                                    <FileText className="w-3 h-3" />
                                    Teks
                                  </span>
                                )}
                                <time
                                  dateTime={entry.createdAt}
                                  className="font-mono text-[11px] text-[#6D533E] dark:text-[#BBA289]"
                                >
                                  {formatLedgerTimestamp(entry.createdAt)}
                                </time>
                              </div>

                              {isLink ? (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block font-mono text-xs sm:text-sm text-[#7A4E1D] dark:text-[#E2B574] hover:text-[#26180F] dark:hover:text-[#F3DEC0] underline decoration-[#8C5A1E]/40 dark:decoration-[#E2B574]/45 underline-offset-2 break-all"
                                >
                                  {entry.content}
                                </a>
                              ) : (
                                <p className="text-sm text-[#1F140D] dark:text-[#F5EDE0] break-words whitespace-pre-wrap leading-relaxed">
                                  {entry.content}
                                </p>
                              )}
                            </div>

                            {/* Right: 44px Accessible Row Actions (Clean full-width strip on mobile) */}
                            <div className="flex items-center gap-1.5 shrink-0 pt-2.5 mt-0.5 border-t border-[#EFE6D8] dark:border-[#2B1C13] md:pt-0 md:mt-0 md:border-t-0">
                              <button
                                type="button"
                                onClick={() => handleCopy(entry)}
                                className={`flex-1 md:flex-none min-w-[44px] min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
                                  isCopied
                                    ? 'bg-[#EEF7F1] dark:bg-[#123222] text-[#1B5E38] dark:text-[#A7F3D0] border-[#1B5E38]/40 dark:border-[#A7F3D0]/45'
                                    : 'bg-[#FFFDF9] dark:bg-[#2B1C13] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] text-[#1F140D] dark:text-[#F5EDE0] border-[#8E7458]/60 dark:border-[#9E8264]/65 hover:border-[#8E7458] dark:hover:border-[#9E8264]'
                                }`}
                                aria-label="Salin catatan"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-4 h-4 text-[#1B5E38] dark:text-[#A7F3D0]" />
                                    <span>Tersalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-4 h-4 text-[#5A4332] dark:text-[#D6C3AE]" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>

                              {isLink && (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 md:flex-none min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[#8C5A1E] hover:bg-[#7A4E1D] dark:bg-[#E2B574] dark:hover:bg-[#EBC68E] text-white dark:text-[#160E09] border border-[#8C5A1E] dark:border-[#E2B574] text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 touch-manipulation"
                                  aria-label="Buka tautan di tab baru"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                  <span>Buka</span>
                                </a>
                              )}

                              <button
                                type="button"
                                onClick={() => handleStartEdit(entry)}
                                className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#2B1C13] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] text-[#5A4332] dark:text-[#D6C3AE] hover:text-[#1F140D] dark:hover:text-[#F5EDE0] border border-[#8E7458]/60 dark:border-[#9E8264]/65 hover:border-[#8E7458] dark:hover:border-[#9E8264] text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
                                aria-label="Edit catatan"
                                title="Edit catatan"
                              >
                                <Pencil className="w-4 h-4" />
                                <span className="sr-only sm:not-sr-only">Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleInstantDelete(entry)}
                                className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#2B1C13] hover:bg-[#FDF2F2] dark:hover:bg-[#3B1517] text-[#5A4332] dark:text-[#D6C3AE] hover:text-[#9B2226] dark:hover:text-[#F8B4B4] border border-[#8E7458]/60 dark:border-[#9E8264]/65 hover:border-[#9B2226]/50 dark:hover:border-[#F8B4B4]/55 text-xs font-semibold inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
                                aria-label="Hapus catatan"
                                title="Hapus catatan"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
