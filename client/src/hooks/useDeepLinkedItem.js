import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import * as api from '../services/api';

export function useDeepLinkedItem({
  routeItemId,
  items,
  currentView,
  currentUser,
  navigate,
  goBackOr,
  showToast,
}) {
  const [deepLinkedItem, setDeepLinkedItem] = useState(null);
  const closingItemIdRef = useRef(null);

  const localMatchedItem = useMemo(() => {
    if (routeItemId == null) return null;
    return items.find((it) => it.id === routeItemId) || null;
  }, [items, routeItemId]);

  // Direct /item/:id deep-link fallback when item is outside currently loaded page
  useEffect(() => {
    if (routeItemId == null) {
      closingItemIdRef.current = null;
      setDeepLinkedItem(null);
      return;
    }

    if (closingItemIdRef.current != null && closingItemIdRef.current !== routeItemId) {
      closingItemIdRef.current = null;
    }

    if (
      localMatchedItem ||
      closingItemIdRef.current === routeItemId ||
      currentView === 'login' ||
      (currentUser?.isInitial && currentUser?.role === 'admin')
    ) {
      return;
    }

    if (deepLinkedItem?.id === routeItemId) {
      return;
    }

    let cancelled = false;
    api
      .getItemById(routeItemId)
      .then((fetched) => {
        if (!cancelled && fetched && typeof fetched === 'object') {
          setDeepLinkedItem(fetched);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setDeepLinkedItem(null);
        if (err?.status === 403 || err?.status === 404) {
          showToast(
            err?.message || 'Tautan tidak ditemukan atau Anda tidak memiliki akses.',
            'error'
          );
          navigate('dashboard', null, { replace: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    currentUser,
    currentView,
    deepLinkedItem?.id,
    localMatchedItem,
    navigate,
    routeItemId,
    showToast,
  ]);

  const selectedItemForPopup =
    localMatchedItem || (deepLinkedItem?.id === routeItemId ? deepLinkedItem : null);

  const handleSelectItem = useCallback(
    (clickedItem) => {
      if (!clickedItem?.id) return;
      closingItemIdRef.current = null;
      navigate('dashboard', clickedItem.id);
    },
    [navigate]
  );

  const handleCloseDetailModal = useCallback(() => {
    closingItemIdRef.current = routeItemId;
    setDeepLinkedItem(null);
    goBackOr('dashboard');
  }, [goBackOr, routeItemId]);

  const markClosingItem = useCallback((id) => {
    closingItemIdRef.current = id;
    setDeepLinkedItem(null);
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setDeepLinkedItem((prev) => (prev?.isPrivate ? null : prev));
      return;
    }
    setDeepLinkedItem((prev) =>
      prev && prev.ownerId != null && prev.ownerId === currentUser.id
        ? { ...prev, creator: currentUser.name || currentUser.username }
        : prev
    );
  }, [currentUser]);

  const syncSavedDeepLinkedItem = useCallback((saved, id) => {
    if (saved && id) {
      setDeepLinkedItem((prev) => (prev?.id === id ? saved : prev));
    }
  }, []);

  return {
    selectedItemForPopup,
    handleSelectItem,
    handleCloseDetailModal,
    markClosingItem,
    syncSavedDeepLinkedItem,
  };
}
