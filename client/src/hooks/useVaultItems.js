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
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const pendingDeletesRef = useRef(new Map());

  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getItems({ paginated: 1, limit: PAGE_SIZE, offset: 0 });
      const pendingIds = new Set(pendingDeletesRef.current.keys());

      if (data && Array.isArray(data.items)) {
        setItems(data.items.filter((it) => !pendingIds.has(it.id)));
        setTotalItems(Math.max(0, (data.total || 0) - pendingIds.size));
        setHasMore(Boolean(data.hasMore));
      } else {
        const list = Array.isArray(data) ? data.filter((it) => !pendingIds.has(it.id)) : [];
        setItems(list);
        setTotalItems(list.length);
        setHasMore(false);
      }
    } catch (err) {
      console.error('Error fetching items:', err);
      setError(err?.message || 'Gagal memuat tautan dari server. Pastikan backend server berjalan.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreItems = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    try {
      setLoadingMore(true);
      const data = await api.getItems({ paginated: 1, limit: PAGE_SIZE, offset: items.length });
      const pendingIds = new Set(pendingDeletesRef.current.keys());
      const incoming = Array.isArray(data?.items)
        ? data.items.filter((it) => !pendingIds.has(it.id))
        : [];

      setItems((prev) => {
        const seen = new Set(prev.map((it) => it.id));
        const uniqueIncoming = incoming.filter((it) => !seen.has(it.id));
        return [...prev, ...uniqueIncoming];
      });
      if (typeof data?.total === 'number') {
        setTotalItems(Math.max(0, data.total - pendingIds.size));
      }
      setHasMore(Boolean(data?.hasMore));
    } catch (err) {
      showToast(err?.message || 'Gagal memuat tautan berikutnya', 'error');
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, items.length, loadingMore, showToast]);

  // Flush pending optimistic deletes if tab closes before 5s undo expires
  useEffect(() => {
    const flushPendingDeletes = () => {
      pendingDeletesRef.current.forEach((entry, id) => {
        clearTimeout(entry.timerId);
        api.deleteItem(id).catch(() => {});
      });
      pendingDeletesRef.current.clear();
    };

    window.addEventListener('pagehide', flushPendingDeletes);
    return () => window.removeEventListener('pagehide', flushPendingDeletes);
  }, []);

  const saveItem = useCallback(
    async (formData, id) => {
      try {
        if (id) {
          const updated = await api.updateItem(id, formData);
          setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
          showToast('Tautan berhasil diperbarui', 'success');
          return updated;
        }
        const newItem = await api.createItem(formData);
        setItems((prev) => [newItem, ...prev]);
        setTotalItems((prev) => prev + 1);
        showToast('Tautan berhasil ditambahkan ke brankas', 'success');
        return newItem;
      } catch (err) {
        showToast(err?.message || 'Gagal menyimpan tautan ke brankas', 'error');
        throw err;
      }
    },
    [showToast]
  );

  const deleteItem = useCallback(
    (id) => {
      const targetItem = items.find((it) => it.id === id);
      if (!targetItem) return;

      const existing = pendingDeletesRef.current.get(id);
      if (existing) {
        clearTimeout(existing.timerId);
        pendingDeletesRef.current.delete(id);
      }

      setItems((prev) => prev.filter((it) => it.id !== id));
      setTotalItems((prev) => Math.max(0, prev - 1));

      const timerId = setTimeout(async () => {
        pendingDeletesRef.current.delete(id);
        try {
          await api.deleteItem(id);
        } catch (err) {
          setItems((prev) => {
            const withoutDup = prev.filter((it) => it.id !== targetItem.id);
            return [...withoutDup, targetItem].sort(sortByCreatedDesc);
          });
          setTotalItems((prev) => prev + 1);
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
          setItems((prev) => {
            const withoutDup = prev.filter((it) => it.id !== pending.item.id);
            return [...withoutDup, pending.item].sort(sortByCreatedDesc);
          });
          setTotalItems((prev) => prev + 1);
          showToast('Penghapusan tautan dibatalkan', 'success');
        },
      });
    },
    [items, showToast]
  );

  return {
    items,
    totalItems,
    hasMore,
    loading,
    loadingMore,
    error,
    loadItems,
    loadMoreItems,
    saveItem,
    deleteItem,
  };
}
