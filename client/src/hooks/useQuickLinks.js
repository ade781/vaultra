import { useState, useEffect, useCallback, useRef } from 'react';
import * as api from '../services/api';
import { isValidHttpHostname } from '../utils/urlValidation';

const PAGE_SIZE = 30;

const DOMAIN_PATTERN =
  /^(?:www\.)?[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+(?::\d{1,5})?(?:[/?#][^\s]*)?$/;

const FILE_EXT_EXCLUSIONS = new Set([
  'txt', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'zip', 'rar',
  'csv', 'json', 'js', 'jsx', 'ts', 'tsx', 'css', 'html', 'md',
]);

export function parseEntryContent(rawContent) {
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

export function getChronologicalBucket(dateString, referenceDate) {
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
  const entryDayStart = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());

  if (entryDayStart.getTime() === todayStart.getTime()) return 'today';
  if (entryDayStart.getTime() === yesterdayStart.getTime()) return 'yesterday';
  return 'older';
}

export function restoreEntrySorted(list, entry) {
  const withoutDuplicate = list.filter((row) => row.id !== entry.id);
  return [...withoutDuplicate, entry].sort((a, b) => {
    const timeA = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
    return (isNaN(timeB) ? 0 : timeB) - (isNaN(timeA) ? 0 : timeA);
  });
}

export function useQuickLinks({ currentUser, showToast }) {
  const currentUserId = currentUser?.id ?? null;
  const currentUserRole = currentUser?.role ?? null;

  const [entries, setEntries] = useState([]);
  const [totalEntries, setTotalEntries] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [serverHasAnyPrivate, setServerHasAnyPrivate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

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

    if (!currentUserId) {
      flushPendingQuickLinkDeletes();
      authTokenRef.current = null;
      if (entriesRef.current.some((row) => Boolean(row.isPrivate || row.groupId))) {
        const publicOnly = entriesRef.current.filter((row) => !row.isPrivate && !row.groupId);
        entriesRef.current = publicOnly;
        setEntries(publicOnly);
        setTotalEntries(publicOnly.length);
      }
      setServerHasAnyPrivate(false);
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
        setServerHasAnyPrivate(
          Boolean(data.hasAnyPrivate || pageEntries.some((row) => Boolean(row.isPrivate)))
        );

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
              setServerHasAnyPrivate(merged.some((row) => Boolean(row.isPrivate)));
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
        setServerHasAnyPrivate(list.some((row) => Boolean(row.isPrivate)));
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
  }, [
    cancelIdleHydration,
    currentUserId,
    currentUserRole,
    flushPendingQuickLinkDeletes,
    scheduleIdleHydration,
  ]);

  const loadMoreEntries = useCallback(async () => {
    if (loadingMore || !hasMore) return;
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
      if (data?.hasAnyPrivate || incoming.some((row) => Boolean(row.isPrivate))) {
        setServerHasAnyPrivate(true);
      }
    } catch (err) {
      showToast?.(err?.message || 'Gagal memuat catatan lainnya', 'error');
    } finally {
      if (isMountedRef.current) {
        setLoadingMore(false);
      }
    }
  }, [entries.length, hasMore, loadingMore, showToast]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    isMountedRef.current = true;
    window.addEventListener('pagehide', flushPendingQuickLinkDeletes);
    return () => {
      isMountedRef.current = false;
      window.removeEventListener('pagehide', flushPendingQuickLinkDeletes);
      cancelIdleHydration();
      flushPendingQuickLinkDeletes();
    };
  }, [cancelIdleHydration, flushPendingQuickLinkDeletes]);

  const createEntry = useCallback(
    async (content, isPrivate = false, groupId = null) => {
      const created = await api.createQuickLink(content, isPrivate, groupId);
      setEntries((prev) => [created, ...prev]);
      setTotalEntries((prev) => prev + 1);
      if (created?.isPrivate) setServerHasAnyPrivate(true);
      showToast?.('Catatan berhasil disimpan', 'success');
      return created;
    },
    [showToast]
  );

  const updateEntry = useCallback(
    async (id, content, isPrivate, groupId) => {
      const updated = await api.updateQuickLink(id, content, isPrivate, groupId);
      setEntries((prev) => prev.map((row) => (row.id === id ? updated : row)));
      if (updated?.isPrivate) setServerHasAnyPrivate(true);
      showToast?.('Catatan diperbarui', 'success');
      return updated;
    },
    [showToast]
  );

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

  const deleteEntry = useCallback(
    (entry) => {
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
    [handleUndoDelete, showToast]
  );

  return {
    entries,
    totalEntries,
    hasMore,
    serverHasAnyPrivate,
    loading,
    loadingMore,
    error,
    loadEntries,
    loadMoreEntries,
    createEntry,
    updateEntry,
    deleteEntry,
  };
}
