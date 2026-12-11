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
import WoodcraftLoader from '../ui/WoodcraftLoader';
import * as api from '../../services/api';
import { copyToClipboardSafe } from '../../utils/clipboardHelper';
import { isValidHttpHostname } from '../../utils/urlValidation';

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
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      isValidHttpHostname(parsed.hostname, candidate)
    ) {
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

  const entriesRef = useRef([]);
  entriesRef.current = entries;

  const pendingDeletesRef = useRef(new Map());
  const isMountedRef = useRef(true);
  const fetchGenRef = useRef(0);
  const idleTimerRef = useRef(null);
  const authTokenRef = useRef(null);

  if (currentUser && typeof localStorage !== 'undefined') {
    const liveToken = localStorage.getItem('vaultra_token');
    if (liveToken) authTokenRef.current = liveToken;
  }

  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  const cancelIdleHydration = useCallback(() => {
    const handle = idleTimerRef.current;
    if (!handle) return;
    idleTimerRef.current = null;
    if (
      handle.type === 'idle' &&
      typeof window !== 'undefined' &&
      typeof window.cancelIdleCallback === 'function'
    ) {
      window.cancelIdleCallback(handle.id);
    } else {
      clearTimeout(handle.id);
    }
  }, []);

  const scheduleIdleHydration = useCallback(
    (callback) => {
      cancelIdleHydration();
      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(
          () => {
            idleTimerRef.current = null;
            callback();
          },
          { timeout: 1200 }
        );
        idleTimerRef.current = { type: 'idle', id };
      } else {
        const id = setTimeout(() => {
          idleTimerRef.current = null;
          callback();
        }, 250);
        idleTimerRef.current = { type: 'timeout', id };
      }
    },
    [cancelIdleHydration]
  );

  const flushPendingQuickLinkDeletes = useCallback(() => {
    const pendingMap = pendingDeletesRef.current;
    if (pendingMap.size === 0) return;
    const token =
      (typeof localStorage !== 'undefined' ? localStorage.getItem('vaultra_token') : null) ||
      authTokenRef.current;
    for (const [id, pending] of pendingMap.entries()) {
      clearTimeout(pending.timerId);
      api.deleteQuickLinkKeepalive(id, token);
    }
    pendingMap.clear();
  }, []);

  const loadEntries = useCallback(async () => {
    const gen = ++fetchGenRef.current;
    cancelIdleHydration();

    if (!currentUser) {
      flushPendingQuickLinkDeletes();
      authTokenRef.current = null;
      entriesRef.current = [];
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
      if (gen !== fetchGenRef.current || !isMountedRef.current) return;

      const pendingIds = new Set(pendingDeletesRef.current.keys());

      if (data && Array.isArray(data.items)) {
        const pageEntries = data.items.filter((row) => !pendingIds.has(row.id));
        const more = Boolean(data.hasMore);
        entriesRef.current = pageEntries;
        setEntries(pageEntries);
        setTotalEntries(Math.max(0, (data.total || 0) - pendingIds.size));
        setHasMore(more);

        // One-time idle background hydration of full QuickLinks list (NEVER triggered by filterQuery typing)
        if (more) {
          scheduleIdleHydration(async () => {
            if (gen !== fetchGenRef.current || !isMountedRef.current) return;
            try {
              const fullList = await api.getQuickLinks();
              if (
                gen !== fetchGenRef.current ||
                !isMountedRef.current ||
                !Array.isArray(fullList)
              ) {
                return;
              }
              const currentPendingIds = new Set(pendingDeletesRef.current.keys());
              const filteredFull = fullList.filter((row) => !currentPendingIds.has(row.id));
              const serverById = new Map(filteredFull.map((row) => [row.id, row]));

              const localOnly = [];
              const localMap = new Map();
              for (const localEntry of entriesRef.current) {
                if (currentPendingIds.has(localEntry.id)) continue;
                localMap.set(localEntry.id, localEntry);
                if (!serverById.has(localEntry.id)) {
                  localOnly.push(localEntry);
                }
              }

              const merged = [
                ...localOnly,
                ...filteredFull.map((serverEntry) => localMap.get(serverEntry.id) || serverEntry),
              ].sort((a, b) => {
                const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
                const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
                return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
              });

              entriesRef.current = merged;
              setEntries(merged);
              setTotalEntries(merged.length);
              setHasMore(false);
            } catch {
              // Silent catch: user keeps page 1 + manual "Muat Lebih Banyak" button
            }
          });
        }
      } else {
        const list = Array.isArray(data) ? data.filter((row) => !pendingIds.has(row.id)) : [];
        entriesRef.current = list;
        setEntries(list);
        setTotalEntries(list.length);
        setHasMore(false);
      }
    } catch (err) {
      if (gen !== fetchGenRef.current || !isMountedRef.current) return;
      console.error('Error fetching quick links:', err);
      setError(err.message || 'Gagal memuat catatan link dari server.');
    } finally {
      if (gen === fetchGenRef.current && isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [cancelIdleHydration, currentUser, flushPendingQuickLinkDeletes, scheduleIdleHydration]);

  const loadMoreEntries = useCallback(async () => {
    if (!currentUser || loadingMore || !hasMore) return;
    const gen = fetchGenRef.current;
    try {
      setLoadingMore(true);
      const data = await api.getQuickLinks({
        paginated: 1,
        limit: PAGE_SIZE,
        offset: entries.length,
      });
      if (gen !== fetchGenRef.current || !isMountedRef.current) return;
      const pendingIds = new Set(pendingDeletesRef.current.keys());
      const incoming = Array.isArray(data?.items)
        ? data.items.filter((row) => !pendingIds.has(row.id))
        : [];
      const seen = new Set(entriesRef.current.map((row) => row.id));
      const nextEntries = [...entriesRef.current, ...incoming.filter((row) => !seen.has(row.id))];
      entriesRef.current = nextEntries;
      setEntries(nextEntries);
      if (typeof data?.total === 'number') {
        setTotalEntries(Math.max(0, data.total - pendingIds.size));
      }
      setHasMore(Boolean(data?.hasMore));
    } catch (err) {
      showToast?.(err?.message || 'Gagal memuat catatan lainnya', 'error');
    } finally {
      if (isMountedRef.current) {
        setLoadingMore(false);
      }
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
    window.addEventListener('pagehide', flushPendingQuickLinkDeletes);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('pagehide', flushPendingQuickLinkDeletes);
      cancelIdleHydration();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      flushPendingQuickLinkDeletes();
    };
  }, [cancelIdleHydration, flushPendingQuickLinkDeletes]);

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
    if (api.getCurrentUser()) {
      return (
        <div className="space-y-5">
          <PageHeader
            title="Catatan Link"
            description="Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom."
          />
          <WoodcraftLoader size="md" label="Memuat catatan link..." className="py-10" />
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <PageHeader
          title="Catatan Link"
          description="Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom."
        />

        <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] p-6 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F3ECE2] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-center text-[#9B5B22] dark:text-[#E2B574]">
            <Lock className="w-5 h-5" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1E1713] dark:text-[#F4F1EC]">
              Catatan Pribadi Dilindungi Akun
            </h2>
            <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE] leading-relaxed">
              Masuk ke akun Vaultra untuk menyimpan, menyunting, dan mengakses catatan link pribadi Anda secara aman.
            </p>
          </div>
          {onNavigateLogin && (
            <button
              type="button"
              onClick={onNavigateLogin}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
            >
              <LogIn className="w-4 h-4" />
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
      />

      {/* Single-Input Quick Capture Rail */}
      <section
        ref={captureSectionRef}
        aria-label="Tambah catatan cepat"
        className={`rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] p-3 sm:p-4 transition-colors duration-200 ${
          isCaptureHighlighted
            ? 'border-[#9B5B22] dark:border-[#E2B574] vaultra-capture-pulse'
            : 'border-[#DFD5C6] dark:border-[#332B25]'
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
            className="flex-1 min-w-0 min-h-[46px] px-3 sm:px-4 py-2.5 rounded-xl bg-[#F3ECE2]/65 dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-sm text-[#1E1713] dark:text-[#F4F1EC] placeholder-[#746457] dark:placeholder-[#968B81] focus:bg-[#FFFDF9] dark:focus:bg-[#171311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] transition-colors duration-100"
          />
          <button
            type="button"
            onClick={handlePasteFromClipboard}
            disabled={isSubmitting}
            aria-label="Tempel dari papan klip"
            title="Tempel dari papan klip"
            className="min-w-[46px] min-h-[46px] px-3 sm:px-4 rounded-xl bg-[#EFE9DF] hover:bg-[#E6D8C5] dark:bg-[#29231F] dark:hover:bg-[#332B25] disabled:opacity-45 disabled:cursor-not-allowed text-[#1E1713] dark:text-[#F4F1EC] border border-[#C5B6A2] dark:border-[#463B33] font-semibold text-sm inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
          >
            <ClipboardPaste className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
            <span className="hidden sm:inline">Tempel</span>
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !draft.trim()}
            aria-label="Tambah catatan"
            className="min-w-[46px] min-h-[46px] px-3.5 sm:px-5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 disabled:opacity-45 disabled:cursor-not-allowed font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Plus className="w-5 h-5 stroke-[2.5]" />
            )}
            <span className="hidden sm:inline">Tambah</span>
          </button>
        </form>
      </section>

      {/* Mobile Compact Count Strip (symmetric with DashboardView) */}
      <div className="sm:hidden flex items-center justify-between text-xs text-[#5B4D42] dark:text-[#C4B9AE] px-0.5">
        <span className="inline-flex items-center gap-1.5 font-medium">
          {isRefreshing && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
          )}
          <span className="font-mono font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
            {totalEntries || entries.length}
          </span>
          <span>Catatan Tersimpan</span>
        </span>
      </div>

      {/* Filter Bar (shown when entries > 3) */}
      {entries.length > 3 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#746457] dark:text-[#968B81] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="quicklinks-filter-input" className="sr-only">
            Cari catatan link
          </label>
          <input
            id="quicklinks-filter-input"
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Saring catatan atau tautan..."
            className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl border border-[#C5B6A2] bg-[#FFFDF9] text-sm text-[#1E1713] placeholder-[#746457] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] focus:border-[#9B5B22] dark:border-[#463B33] dark:bg-[#201B18] dark:text-[#F4F1EC] dark:placeholder-[#968B81] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] transition-colors duration-100"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Bersihkan saringan"
              className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 rounded-lg text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F2] border border-[#E4A5A8] text-[#9B2226] dark:bg-[#2D1719] dark:border-[#6B2C30] dark:text-[#F5A8AB] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadEntries}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white dark:bg-[#F5A8AB] dark:hover:bg-[#F9C6C8] dark:text-[#2D1719] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors duration-100"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Woodcraft Minute-Rotated Loading Stage */}
      {showInitialSkeleton && (
        <WoodcraftLoader size="md" label="Memuat catatan link..." className="py-10" />
      )}

      {/* Empty State */}
      {!showInitialSkeleton && !error && groupedEntries.length === 0 && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] p-8 text-center space-y-2">
            <p className="font-display text-base font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
              {filterQuery.trim() ? 'Tidak ada catatan yang cocok' : 'Belum ada catatan link'}
            </p>
            <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE]">
              {filterQuery.trim()
                ? 'Coba kata kunci lain atau bersihkan saringan pencarian.'
                : 'Tempel tautan atau tulis catatan singkat pada kolom di atas untuk mulai menyimpan.'}
            </p>
          </section>

          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={loadMoreEntries}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE9DF] dark:bg-[#201B18] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
              >
                {loadingMore ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                )}
                <span>
                  Muat Lebih Banyak ({entries.length} / {totalEntries})
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Chronologically Grouped Hairline Ledger */}
      {!showInitialSkeleton && groupedEntries.length > 0 && (
        <div className="space-y-4">
          {groupedEntries.map((group) => (
            <section
              key={group.key}
              aria-label={group.title}
              className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] overflow-hidden"
            >
              <div className="px-4 py-2.5 sm:px-5 bg-[#FAF6EF] dark:bg-[#171311] border-b border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5B4D42] dark:text-[#C4B9AE]">
                  {group.title}
                </h2>
                <span className="font-mono text-[11px] text-[#746457] dark:text-[#968B81]">
                  {group.items.length}
                </span>
              </div>

              <ul className="divide-y divide-[#ECE4D8] dark:divide-[#332B25]">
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
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE9DF] dark:bg-[#201B18] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
              >
                {loadingMore ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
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
