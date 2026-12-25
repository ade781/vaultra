import { useState, useEffect, useCallback, useRef } from 'react';
import * as api from '../services/api';

const PAGE_SIZE = 24;

function sortByCreatedDesc(a, b) {
  const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
  const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
  return tb - ta;
}

export function useVaultItems({ showToast }) {
  const [items, setItems] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [serverHasAnyPrivate, setServerHasAnyPrivate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const itemsRef = useRef([]);
  itemsRef.current = items;

  const pendingDeletesRef = useRef(new Map());
  const fetchGenRef = useRef(0);
  const idleTimerRef = useRef(null);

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

  const loadItems = useCallback(async () => {
    const gen = ++fetchGenRef.current;
    cancelIdleHydration();

    try {
      setLoading(true);
      setError(null);
      const data = await api.getItems({ paginated: 1, limit: PAGE_SIZE, offset: 0 });
      if (gen !== fetchGenRef.current) return;

      const pendingIds = new Set(pendingDeletesRef.current.keys());

      if (data && Array.isArray(data.items)) {
        const pageItems = data.items.filter((it) => !pendingIds.has(it.id));
        const more = Boolean(data.hasMore);
        itemsRef.current = pageItems;
        setItems(pageItems);
        setTotalItems(Math.max(0, (data.total || 0) - pendingIds.size));
        setHasMore(more);
        setServerHasAnyPrivate(
          Boolean(data.hasAnyPrivate || pageItems.some((it) => Boolean(it.isPrivate)))
        );

        // One-time background idle hydration of full index (NEVER triggered by user typing)
        if (more) {
          scheduleIdleHydration(async () => {
            if (gen !== fetchGenRef.current) return;
            try {
              const fullList = await api.getItems();
              if (gen !== fetchGenRef.current || !Array.isArray(fullList)) return;

              const currentPendingIds = new Set(pendingDeletesRef.current.keys());
              const filteredFull = fullList.filter((it) => !currentPendingIds.has(it.id));
              const serverById = new Map(filteredFull.map((it) => [it.id, it]));

              const localOnly = [];
              const localMap = new Map();
              for (const localItem of itemsRef.current) {
                if (currentPendingIds.has(localItem.id)) continue;
                localMap.set(localItem.id, localItem);
                if (!serverById.has(localItem.id)) {
                  localOnly.push(localItem);
                }
              }

              const merged = [
                ...localOnly,
                ...filteredFull.map((serverItem) => localMap.get(serverItem.id) || serverItem),
              ].sort(sortByCreatedDesc);

              itemsRef.current = merged;
              setItems(merged);
              setTotalItems(merged.length);
              setHasMore(false);
              setServerHasAnyPrivate(merged.some((it) => Boolean(it.isPrivate)));
            } catch {
              // Silent catch: user retains page 1 + manual "Muat Lebih Banyak" button
            }
          });
        }
      } else {
        const list = Array.isArray(data) ? data.filter((it) => !pendingIds.has(it.id)) : [];
        itemsRef.current = list;
        setItems(list);
        setTotalItems(list.length);
        setHasMore(false);
        setServerHasAnyPrivate(list.some((it) => Boolean(it.isPrivate)));
      }
    } catch (err) {
      if (gen !== fetchGenRef.current) return;
      console.error('Error fetching items:', err);
      setError(err?.message || 'Gagal memuat tautan dari server. Pastikan backend server berjalan.');
    } finally {
      if (gen === fetchGenRef.current) {
        setLoading(false);
      }
    }
  }, [cancelIdleHydration, scheduleIdleHydration]);

  const loadMoreItems = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const gen = fetchGenRef.current;
    try {
      setLoadingMore(true);
      const data = await api.getItems({ paginated: 1, limit: PAGE_SIZE, offset: items.length });
      if (gen !== fetchGenRef.current) return;

      const pendingIds = new Set(pendingDeletesRef.current.keys());
      const incoming = Array.isArray(data?.items)
        ? data.items.filter((it) => !pendingIds.has(it.id))
        : [];

      const seen = new Set(itemsRef.current.map((it) => it.id));
      const uniqueIncoming = incoming.filter((it) => !seen.has(it.id));
      const nextList = [...itemsRef.current, ...uniqueIncoming];
      itemsRef.current = nextList;
      setItems(nextList);

      if (typeof data?.total === 'number') {
        setTotalItems(Math.max(0, data.total - pendingIds.size));
      }
      if (data?.hasAnyPrivate || uniqueIncoming.some((it) => Boolean(it.isPrivate))) {
        setServerHasAnyPrivate(true);
      }
      setHasMore(Boolean(data?.hasMore));
    } catch (err) {
      showToast(err?.message || 'Gagal memuat tautan berikutnya', 'error');
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, items.length, loadingMore, showToast]);

  const flushPendingDeletesNow = useCallback(() => {
    if (pendingDeletesRef.current.size === 0) return;
    const token =
      typeof localStorage !== 'undefined' ? localStorage.getItem('vaultra_token') : null;
    pendingDeletesRef.current.forEach((entry, id) => {
      clearTimeout(entry.timerId);
      api.deleteItemKeepalive(id, token);
    });
    pendingDeletesRef.current.clear();
  }, []);

  const purgePrivateItemsFromState = useCallback(() => {
    cancelIdleHydration();
    fetchGenRef.current += 1;
    pendingDeletesRef.current.forEach((entry) => {
      clearTimeout(entry.timerId);
    });
    pendingDeletesRef.current.clear();
    setServerHasAnyPrivate(false);
    setLoading(false);
    const next = itemsRef.current.filter((it) => !it.isPrivate && !it.groupId);
    itemsRef.current = next;
    setItems(next);
    setTotalItems(next.length);
  }, [cancelIdleHydration]);

  // Flush pending optimistic deletes via keepalive if tab closes before 5s undo expires
  useEffect(() => {
    window.addEventListener('pagehide', flushPendingDeletesNow);
    return () => {
      window.removeEventListener('pagehide', flushPendingDeletesNow);
      cancelIdleHydration();
    };
  }, [cancelIdleHydration, flushPendingDeletesNow]);

  const saveItem = useCallback(
    async (formData, id) => {
      try {
        if (id) {
          const updated = await api.updateItem(id, formData);
          const existsInList = itemsRef.current.some((it) => it.id === id);
          const nextList = existsInList
            ? itemsRef.current.map((it) => (it.id === id ? updated : it))
            : [updated, ...itemsRef.current].sort(sortByCreatedDesc);
          itemsRef.current = nextList;
          setItems(nextList);
          if (updated?.isPrivate) {
            setServerHasAnyPrivate(true);
          } else if (!hasMore) {
            setServerHasAnyPrivate(nextList.some((it) => Boolean(it.isPrivate)));
          }
          showToast('Tautan berhasil diperbarui', 'success');
          return updated;
        }
        const newItem = await api.createItem(formData);
        const nextList = [newItem, ...itemsRef.current];
        itemsRef.current = nextList;
        setItems(nextList);
        setTotalItems((prev) => prev + 1);
        if (newItem?.isPrivate) {
          setServerHasAnyPrivate(true);
        }
        showToast('Tautan berhasil ditambahkan ke brankas', 'success');
        return newItem;
      } catch (err) {
        showToast(err?.message || 'Gagal menyimpan tautan ke brankas', 'error');
        throw err;
      }
    },
    [hasMore, showToast]
  );

  const deleteItem = useCallback(
    (id, fallbackItem = null) => {
      const targetItem =
        itemsRef.current.find((it) => it.id === id) ||
        (fallbackItem?.id === id ? fallbackItem : null);
      if (!targetItem) return;

      const existing = pendingDeletesRef.current.get(id);
      if (existing) {
        clearTimeout(existing.timerId);
        pendingDeletesRef.current.delete(id);
      }

      const nextList = itemsRef.current.filter((it) => it.id !== id);
      itemsRef.current = nextList;
      setItems(nextList);
      setTotalItems((prev) => Math.max(0, prev - 1));
      if (!hasMore) {
        setServerHasAnyPrivate(nextList.some((it) => Boolean(it.isPrivate)));
      }

      const timerId = setTimeout(async () => {
        pendingDeletesRef.current.delete(id);
        try {
          await api.deleteItem(id);
        } catch (err) {
          const restored = [
            ...itemsRef.current.filter((it) => it.id !== targetItem.id),
            targetItem,
          ].sort(sortByCreatedDesc);
          itemsRef.current = restored;
          setItems(restored);
          setTotalItems((prev) => prev + 1);
          if (targetItem?.isPrivate) {
            setServerHasAnyPrivate(true);
          }
          showToast(err?.message || 'Gagal menghapus tautan dari server', 'error');
        }
      }, 5000);

      pendingDeletesRef.current.set(id, { timerId, item: targetItem });

      showToast('Tautan dihapus dari brankas', 'success', {
        actionLabel: 'Urungkan',
        duration: 5000,
        onAction: () => {
          const pending = pendingDeletesRef.current.get(id);
          if (!pending) return;
          clearTimeout(pending.timerId);
          pendingDeletesRef.current.delete(id);
          const restored = [
            ...itemsRef.current.filter((it) => it.id !== pending.item.id),
            pending.item,
          ].sort(sortByCreatedDesc);
          itemsRef.current = restored;
          setItems(restored);
          setTotalItems((prev) => prev + 1);
          if (pending.item?.isPrivate) {
            setServerHasAnyPrivate(true);
          }
          showToast('Penghapusan tautan dibatalkan', 'success');
        },
      });
    },
    [hasMore, showToast]
  );

  return {
    items,
    totalItems,
    hasMore,
    serverHasAnyPrivate,
    loading,
    loadingMore,
    error,
    loadItems,
    loadMoreItems,
    saveItem,
    deleteItem,
    flushPendingDeletesNow,
    purgePrivateItemsFromState,
  };
}
