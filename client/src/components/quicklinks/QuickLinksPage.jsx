import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Plus,
  ClipboardPaste,
  X,
  Search,
  Loader2,
  RefreshCw,
  AlertCircle,
  Lock,
  LogIn,
  ChevronDown,
} from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import QuickLinkRow from './QuickLinkRow';
import * as api from '../../services/api';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { copyToClipboardSafe } from '../../utils/clipboardHelper';

const PAGE_SIZE = 30;

const DOMAIN_PATTERN =
  /^(?:www\.)?[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+(?::\d{1,5})?(?:[/?#][^\s]*)?$/;

const FILE_EXT_EXCLUSIONS = new Set([
  'txt', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'zip', 'rar',
  'csv', 'json', 'js', 'jsx', 'ts', 'tsx', 'css', 'html', 'md',
]);

function parseEntryContent(rawContent) {
  const trimmed = String(rawContent || '').trim();
  if (!trimmed || /\s/.test(trimmed)) return { isLink: false, href: null };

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

  if (!candidate) return { isLink: false, href: null };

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

  if (entryDayStart.getTime() === todayStart.getTime()) return 'today';
  if (entryDayStart.getTime() === yesterdayStart.getTime()) return 'yesterday';
  return 'older';
}

function restoreEntrySorted(list, entry) {
  const withoutDuplicate = list.filter((row) => row.id !== entry.id);
  return [...withoutDuplicate, entry].sort((a, b) => {
    const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
    return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
  });
}

export default function QuickLinksPage({
  currentUser = null,
  showToast,
  focusCaptureSignal = 0,
  onNavigateLogin,
  onPromoteToVault,
}) {
  const [entries, setEntries] = useState([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(Boolean(currentUser));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [draft, setDraft] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCaptureHighlighted, setIsCaptureHighlighted] = useState(false);
  const captureInputRef = useRef(null);
  const captureSectionRef = useRef(null);

  const [filterQuery, setFilterQuery] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingEditId, setSavingEditId] = useState(null);
  const editInputRef = useRef(null);

  const pendingDeletesRef = useRef(new Map());
  const isMountedRef = useRef(true);

  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  const loadEntries = useCallback(async () => {
    if (!currentUser) {
      setEntries([]);
      setTotalEntries(0);
      setHasMore(false);
      setLoading(false);
      setError(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await api.getQuickLinks({ paginated: 1, limit: PAGE_SIZE, offset: 0 });
      const pendingIds = new Set(pendingDeletesRef.current.keys());

      if (data && Array.isArray(data.items)) {
        setEntries(data.items.filter((row) => !pendingIds.has(row.id)));
        setTotalEntries(Math.max(0, (data.total || 0) - pendingIds.size));
        setHasMore(Boolean(data.hasMore));
      } else {
        const list = Array.isArray(data) ? data.filter((row) => !pendingIds.has(row.id)) : [];
        setEntries(list);
        setTotalEntries(list.length);
        setHasMore(false);
      }
    } catch (err) {
      console.error('Error fetching quick links:', err);
      setError(err.message || 'Gagal memuat catatan link dari server.');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  const loadMoreEntries = useCallback(async () => {
    if (!currentUser || loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      const data = await api.getQuickLinks({
        paginated: 1,
        limit: PAGE_SIZE,
        offset: entries.length,
      });
      const pendingIds = new Set(pendingDeletesRef.current.keys());
      const incoming = Array.isArray(data?.items)
        ? data.items.filter((row) => !pendingIds.has(row.id))
        : [];
      setEntries((prev) => {
        const seen = new Set(prev.map((row) => row.id));
        return [...prev, ...incoming.filter((row) => !seen.has(row.id))];
      });
      if (typeof data?.total === 'number') {
        setTotalEntries(Math.max(0, data.total - pendingIds.size));
      }
      setHasMore(Boolean(data?.hasMore));
    } catch (err) {
      showToast?.(err?.message || 'Gagal memuat catatan lainnya', 'error');
    } finally {
      setLoadingMore(false);
    }
  }, [currentUser, entries.length, hasMore, loadingMore, showToast]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    if (!focusCaptureSignal || !currentUser) return;
    captureSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setIsCaptureHighlighted(true);
    const focusTimer = setTimeout(() => captureInputRef.current?.focus(), 120);
    const pulseTimer = setTimeout(() => setIsCaptureHighlighted(false), 1000);
    return () => {
      clearTimeout(focusTimer);
      clearTimeout(pulseTimer);
    };
  }, [focusCaptureSignal, currentUser]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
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
      if (!navigator?.clipboard?.readText) throw new Error('Clipboard API unsupported');
      const rawText = await navigator.clipboard.readText();
      const pasted = String(rawText || '').trim();
      if (!pasted) {
        showToast?.('Papan klip kosong', 'error');
        captureInputRef.current?.focus();
        return;
      }

      setDraft((prev) => {
        const existing = prev.trim();
        const combined = existing ? `${existing} ${pasted}` : pasted;
        return combined.slice(0, 5000);
      });
      requestAnimationFrame(() => captureInputRef.current?.focus());
    } catch {
      showToast?.('Izin papan klip ditolak. Gunakan Ctrl+V atau tempel manual.', 'error');
      captureInputRef.current?.focus();
    }
  };

  const handleCaptureSubmit = async (e) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const created = await api.createQuickLink(cleaned);
      setEntries((prev) => [created, ...prev]);
      setTotalEntries((prev) => prev + 1);
      setDraft('');
      showToast?.('Catatan berhasil disimpan', 'success');
      captureInputRef.current?.focus();
    } catch (err) {
      showToast?.(err.message || 'Gagal menyimpan catatan', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyEntry = async (entry) => {
    const ok = await copyToClipboardSafe(entry.content);
    if (ok) {
      setCopiedId(entry.id);
      showToast?.('Catatan tersalin ke papan klip', 'success');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedId((cur) => (cur === entry.id ? null : cur));
      }, 1800);
    } else {
      showToast?.('Gagal menyalin catatan', 'error');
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
    if (!cleaned || savingEditId === id) return;
    try {
      setSavingEditId(id);
      const updated = await api.updateQuickLink(id, cleaned);
      setEntries((prev) => prev.map((row) => (row.id === id ? updated : row)));
      setEditingId(null);
      setEditText('');
      showToast?.('Catatan diperbarui', 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal memperbarui catatan', 'error');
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
      if (isMountedRef.current) {
        setEntries((prev) => restoreEntrySorted(prev, pending.entry));
        setTotalEntries((prev) => prev + 1);
      }
      showToast?.('Penghapusan catatan dibatalkan', 'success');
    },
    [showToast]
  );

  const handleDeleteEntry = useCallback(
    (entry) => {
      if (editingId === entry.id) {
        setEditingId(null);
        setEditText('');
      }

      const existingPending = pendingDeletesRef.current.get(entry.id);
      if (existingPending) {
        clearTimeout(existingPending.timerId);
        pendingDeletesRef.current.delete(entry.id);
      }

      setEntries((prev) => prev.filter((row) => row.id !== entry.id));
      setTotalEntries((prev) => Math.max(0, prev - 1));

      const timerId = setTimeout(async () => {
        pendingDeletesRef.current.delete(entry.id);
        try {
          await api.deleteQuickLink(entry.id);
        } catch (err) {
          if (isMountedRef.current) {
            setEntries((prev) => restoreEntrySorted(prev, entry));
            setTotalEntries((prev) => prev + 1);
            showToast?.(err.message || 'Gagal menghapus catatan', 'error');
          }
        }
      }, 5000);

      pendingDeletesRef.current.set(entry.id, { timerId, entry });

      showToast?.('Catatan dihapus', 'success', {
        actionLabel: 'Urungkan',
        duration: 5000,
        onAction: () => handleUndoDelete(entry.id),
      });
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
    const buckets = { today: [], yesterday: [], older: [] };

    for (const entry of filteredEntries) {
      buckets[getChronologicalBucket(entry.createdAt, now)].push(entry);
    }

    return [
      { key: 'today', title: 'Hari Ini', items: buckets.today },
      { key: 'yesterday', title: 'Kemarin', items: buckets.yesterday },
      { key: 'older', title: 'Sebelumnya', items: buckets.older },
    ].filter((group) => group.items.length > 0);
  }, [filteredEntries]);

  // Private per-user isolation gate for unauthenticated guests
  if (!currentUser) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Catatan Link"
          description="Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom."
          texture={WOOD_MEDIA.workbenchStrip}
        />

        <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] shadow-sm p-6 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] flex items-center justify-center text-[#8C5A1E] dark:text-[#E2B574]">
            <Lock className="w-5 h-5" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1F140D] dark:text-[#F5EDE0]">
              Catatan Pribadi Dilindungi Akun
            </h2>
            <p className="text-xs sm:text-sm text-[#5A4332] dark:text-[#D6C3AE] leading-relaxed">
              Masuk ke akun Vaultra untuk menyimpan, menyunting, dan mengakses catatan link pribadi Anda secara aman.
            </p>
          </div>
          {onNavigateLogin && (
            <button
              type="button"
              onClick={onNavigateLogin}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#26180F] hover:bg-[#472D1C] dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] text-[#FAF4EA] dark:text-[#160E09] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#E2B574] dark:text-[#160E09]" />
              <span>Masuk ke Akun</span>
            </button>
          )}
        </section>
      </div>
    );
  }

  const isRefreshing = loading && entries.length > 0;
  const showInitialSkeleton = loading && entries.length === 0;

  return (
    <div className="space-y-5">
      {/* Unified Symmetric Header Strip (identical proportions to DashboardView) */}
      <PageHeader
        title="Catatan Link"
        description="Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom."
        count={totalEntries || entries.length}
        countLabel="Catatan Tersimpan"
        isRefreshing={isRefreshing}
        texture={WOOD_MEDIA.workbenchStrip}
      />

      {/* Single-Input Quick Capture Rail */}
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
            className="flex-1 min-w-0 min-h-[46px] px-3 sm:px-4 py-2.5 rounded-xl bg-[#F7F2EA]/75 dark:bg-[#2B1C13] border border-[#8E7458] dark:border-[#9E8264] text-sm text-[#1F140D] dark:text-[#F5EDE0] placeholder-[#6D533E] dark:placeholder-[#BBA289] focus:bg-[#FFFDF9] dark:focus:bg-[#21150E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus:border-[#8C5A1E] dark:focus:border-[#E2B574] transition-colors duration-100"
          />
          <button
            type="button"
            onClick={handlePasteFromClipboard}
            disabled={isSubmitting}
            aria-label="Tempel dari papan klip"
            title="Tempel dari papan klip"
            className="min-w-[46px] min-h-[46px] px-3 sm:px-4 rounded-xl bg-[#EFE6D8] hover:bg-[#E4D6C2] dark:bg-[#2B1C13] dark:hover:bg-[#3A2517] disabled:opacity-45 disabled:cursor-not-allowed text-[#1F140D] dark:text-[#F5EDE0] border border-[#8E7458] dark:border-[#9E8264] font-semibold text-sm inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
          >
            <ClipboardPaste className="w-4 h-4 text-[#7A4E1D] dark:text-[#E2B574] shrink-0" />
            <span className="hidden sm:inline">Tempel</span>
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !draft.trim()}
            aria-label="Tambah catatan"
            className="min-w-[46px] min-h-[46px] px-3.5 sm:px-5 rounded-xl bg-[#26180F] hover:bg-[#472D1C] dark:bg-[#E2B574] dark:hover:bg-[#EBC68E] disabled:opacity-45 disabled:cursor-not-allowed text-[#FAF4EA] dark:text-[#160E09] border border-[#8C5A1E] dark:border-[#E2B574] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#E2B574] dark:text-[#160E09]" />
            ) : (
              <Plus className="w-5 h-5 stroke-[2.5] text-[#E2B574] dark:text-[#160E09]" />
            )}
            <span className="hidden sm:inline">Tambah</span>
          </button>
        </form>
      </section>

      {/* Mobile Compact Count Strip (symmetric with DashboardView) */}
      <div className="sm:hidden flex items-center justify-between text-xs text-[#5A4332] dark:text-[#D6C3AE] px-0.5">
        <span className="inline-flex items-center gap-1.5 font-medium">
          {isRefreshing && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
          )}
          <span className="font-mono font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
            {totalEntries || entries.length}
          </span>
          <span>Catatan Tersimpan</span>
        </span>
      </div>

      {/* Filter Bar (shown when entries > 3) */}
      {entries.length > 3 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#6D533E] dark:text-[#BBA289] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="quicklinks-filter-input" className="sr-only">
            Cari catatan link
          </label>
          <input
            id="quicklinks-filter-input"
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Saring catatan atau tautan..."
            className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl border border-[#8E7458] bg-[#FFFDF9] text-sm text-[#1F140D] placeholder-[#6D533E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:border-[#9E8264] dark:bg-[#21150E] dark:text-[#F5EDE0] dark:placeholder-[#BBA289] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Bersihkan saringan"
              className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 rounded-lg text-[#5A4332] hover:text-[#1F140D] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F2] border border-[#9B2226]/35 text-[#9B2226] dark:bg-[#3B1517] dark:border-[#8C3B3F] dark:text-[#F8B4B4] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadEntries}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white dark:bg-[#F8B4B4] dark:text-[#3B1517] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {showInitialSkeleton && (
        <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] divide-y divide-[#DDD0BE] dark:divide-[#432D1F]" aria-hidden="true">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="px-5 py-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#EFE6D8] dark:bg-[#2B1C13]" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 rounded bg-[#EFE6D8] dark:bg-[#2B1C13] w-2/3" />
                <div className="h-2.5 rounded bg-[#EFE6D8] dark:bg-[#2B1C13] w-1/4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!showInitialSkeleton && !error && groupedEntries.length === 0 && (
        <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] p-8 text-center space-y-2">
          <p className="font-display text-base font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
            {filterQuery.trim() ? 'Tidak ada catatan yang cocok' : 'Belum ada catatan link'}
          </p>
          <p className="text-xs sm:text-sm text-[#5A4332] dark:text-[#D6C3AE]">
            {filterQuery.trim()
              ? 'Coba kata kunci lain atau bersihkan saringan pencarian.'
              : 'Tempel tautan atau tulis catatan singkat pada kolom di atas untuk mulai menyimpan.'}
          </p>
        </section>
      )}

      {/* Chronologically Grouped Hairline Ledger */}
      {!showInitialSkeleton && groupedEntries.length > 0 && (
        <div className="space-y-4">
          {groupedEntries.map((group) => (
            <section
              key={group.key}
              aria-label={group.title}
              className="rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] shadow-sm overflow-hidden"
            >
              <div className="px-4 py-2.5 sm:px-5 bg-[#F7F2EA] dark:bg-[#2B1C13] border-b border-[#DDD0BE] dark:border-[#432D1F] flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5A4332] dark:text-[#D6C3AE]">
                  {group.title}
                </h2>
                <span className="font-mono text-[11px] text-[#6D533E] dark:text-[#BBA289]">
                  {group.items.length}
                </span>
              </div>

              <ul className="divide-y divide-[#DDD0BE]/85 dark:divide-[#432D1F]">
                {group.items.map((entry) => (
                  <QuickLinkRow
                    key={entry.id}
                    entry={entry}
                    classification={parseEntryContent(entry.content)}
                    isEditing={editingId === entry.id}
                    editText={editText}
                    onEditTextChange={setEditText}
                    editInputRef={editInputRef}
                    isSavingEdit={savingEditId === entry.id}
                    isCopied={copiedId === entry.id}
                    onCopy={handleCopyEntry}
                    onStartEdit={handleStartEdit}
                    onCancelEdit={handleCancelEdit}
                    onSaveEdit={handleSaveEdit}
                    onDelete={handleDeleteEntry}
                    onPromoteToVault={onPromoteToVault}
                  />
                ))}
              </ul>
            </section>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={loadMoreEntries}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE6D8] dark:bg-[#21150E] dark:hover:bg-[#2B1C13] border border-[#8E7458] dark:border-[#9E8264] text-xs sm:text-sm font-semibold text-[#1F140D] dark:text-[#F5EDE0] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55"
              >
                {loadingMore ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574]" />
                )}
                <span>Muat Lebih Banyak ({entries.length} / {totalEntries})</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
