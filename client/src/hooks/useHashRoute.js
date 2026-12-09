import { useState, useEffect, useCallback } from 'react';

/**
 * Lightweight hash router without external dependencies.
 * Supported routes:
 *   #/beranda       -> { view: 'dashboard', itemId: null }
 *   #/catatan       -> { view: 'quicklinks', itemId: null }
 *   #/item/:id      -> { view: 'dashboard', itemId: Number(id) }
 *   #/masuk         -> { view: 'login', itemId: null }
 */
export function parseHash(hashStr = window.location.hash) {
  const cleaned = String(hashStr || '').replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { view: 'dashboard', itemId: null };
  }

  const parts = cleaned.split('/').filter(Boolean);
  const head = (parts[0] || '').toLowerCase();

  if (head === 'catatan' || head === 'quicklinks') {
    return { view: 'quicklinks', itemId: null };
  }
  if (head === 'masuk' || head === 'login') {
    return { view: 'login', itemId: null };
  }
  if (head === 'item' && parts[1]) {
    const parsedId = Number(parts[1]);
    if (Number.isFinite(parsedId) && parsedId > 0) {
      return { view: 'dashboard', itemId: parsedId };
    }
  }
  return { view: 'dashboard', itemId: null };
}

export function buildHash(view, itemId = null) {
  if (itemId != null && Number.isFinite(Number(itemId))) {
    return `#/item/${Number(itemId)}`;
  }
  if (view === 'quicklinks') return '#/catatan';
  if (view === 'login') return '#/masuk';
  return '#/beranda';
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => parseHash());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((view, itemId = null, { replace = false } = {}) => {
    const targetHash = buildHash(view, itemId);
    if (window.location.hash === targetHash) {
      setRoute(parseHash(targetHash));
      return;
    }
    if (replace) {
      window.history.replaceState(null, '', targetHash);
      setRoute(parseHash(targetHash));
    } else {
      window.location.hash = targetHash;
    }
  }, []);

  const goBackOr = useCallback(
    (fallbackView = 'dashboard') => {
      const targetHash = buildHash(fallbackView);
      if (window.history.length > 1 && document.referrer !== '') {
        window.history.back();
        return;
      }
      // If we navigated internally within the SPA (hash changed from another hash),
      // history.back() works cleanly; otherwise fall back to replacing hash.
      if (window.location.hash.startsWith('#/item/')) {
        window.history.back();
        // Safety fallback if user opened #/item/:id directly in a fresh tab
        setTimeout(() => {
          if (window.location.hash.startsWith('#/item/')) {
            window.history.replaceState(null, '', targetHash);
            setRoute(parseHash(targetHash));
          }
        }, 60);
        return;
      }
      window.location.hash = targetHash;
    },
    []
  );

  return { route, navigate, goBackOr };
}
