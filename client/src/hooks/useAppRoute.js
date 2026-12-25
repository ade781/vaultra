import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Native History API SPA router (zero external dependencies) with backward-compatible
 * fallback for legacy hash URLs (#/catatan, #/item/:id, #/masuk).
 *
 * Canonical routes:
 *   /           -> { view: 'dashboard', itemId: null }
 *   /catatan    -> { view: 'quicklinks', itemId: null }
 *   /file       -> { view: 'files', itemId: null }
 *   /grup       -> { view: 'groups', itemId: null }
 *   /item/:id   -> { view: 'dashboard', itemId: Number(id) }
 *   /masuk      -> { view: 'login', itemId: null }
 *   /admin      -> { view: 'admin', itemId: null }
 */
function parseSegmentPath(rawPath) {
  const cleaned = String(rawPath || '').replace(/^#?\/?/, '').trim();
  if (!cleaned) return { view: 'dashboard', itemId: null };

  const parts = cleaned.split('/').filter(Boolean);
  const head = (parts[0] || '').toLowerCase();

  if (head === 'catatan' || head === 'quicklinks') {
    return { view: 'quicklinks', itemId: null };
  }
  if (head === 'file' || head === 'files') {
    return { view: 'files', itemId: null };
  }
  if (head === 'grup' || head === 'groups') {
    return { view: 'groups', itemId: null };
  }
  if (head === 'masuk' || head === 'login') {
    return { view: 'login', itemId: null };
  }
  if (head === 'admin' || head === 'users') {
    return { view: 'admin', itemId: null };
  }
  if (head === 'item' && parts[1]) {
    const parsedId = Number(parts[1]);
    if (Number.isFinite(parsedId) && parsedId > 0) {
      return { view: 'dashboard', itemId: parsedId };
    }
  }
  return { view: 'dashboard', itemId: null };
}

export function parseLocation() {
  if (typeof window === 'undefined') return { view: 'dashboard', itemId: null };
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    return parseSegmentPath(window.location.hash);
  }
  return parseSegmentPath(window.location.pathname);
}

export function buildPath(view, itemId = null) {
  if (itemId != null && Number.isFinite(Number(itemId))) {
    return `/item/${Number(itemId)}`;
  }
  if (view === 'quicklinks') return '/catatan';
  if (view === 'files') return '/file';
  if (view === 'groups') return '/grup';
  if (view === 'login') return '/masuk';
  if (view === 'admin') return '/admin';
  return '/';
}

export function useAppRoute() {
  const [route, setRoute] = useState(() => parseLocation());
  const inAppHistoryDepthRef = useRef(0);

  // Normalize any legacy hash URL on mount into a clean pathname
  useEffect(() => {
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      const parsed = parseSegmentPath(window.location.hash);
      const canonical = buildPath(parsed.view, parsed.itemId);
      window.history.replaceState(null, '', canonical);
      setRoute(parsed);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      inAppHistoryDepthRef.current = Math.max(0, inAppHistoryDepthRef.current - 1);
      setRoute(parseLocation());
    };
    const onHashChange = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const navigate = useCallback((view, itemId = null, { replace = false } = {}) => {
    const targetPath = buildPath(view, itemId);
    const nextRoute = parseSegmentPath(targetPath);

    if (window.location.pathname === targetPath && !window.location.hash) {
      setRoute(nextRoute);
      return;
    }

    if (replace) {
      window.history.replaceState(null, '', targetPath);
    } else {
      window.history.pushState(null, '', targetPath);
      inAppHistoryDepthRef.current += 1;
    }
    setRoute(nextRoute);
  }, []);

  const goBackOr = useCallback((fallbackView = 'dashboard') => {
    const fallbackPath = buildPath(fallbackView);
    if (window.location.pathname.startsWith('/item/') && inAppHistoryDepthRef.current > 0) {
      window.history.back();
      setTimeout(() => {
        if (window.location.pathname.startsWith('/item/')) {
          window.history.replaceState(null, '', fallbackPath);
          setRoute(parseSegmentPath(fallbackPath));
        }
      }, 60);
      return;
    }
    window.history.replaceState(null, '', fallbackPath);
    setRoute(parseSegmentPath(fallbackPath));
  }, []);

  return { route, navigate, goBackOr };
}
