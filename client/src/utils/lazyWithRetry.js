import React from 'react';

const CHUNK_ERROR_PATTERNS = [
  'ChunkLoadError',
  'Failed to fetch dynamically imported module',
  'Importing a module script failed',
  'error loading dynamically imported module',
  'Loading chunk',
  'MIME type',
];

const RELOAD_GUARD_MS = 15000;

export function isChunkLoadError(error) {
  if (!error) return false;
  const name = String(error?.name || '');
  const message = String(error?.message || error || '');
  if (name === 'ChunkLoadError') return true;
  const combined = `${name} ${message}`.toLowerCase();
  return CHUNK_ERROR_PATTERNS.some((pattern) => combined.includes(pattern.toLowerCase()));
}

function clearStaticCaches() {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return Promise.resolve();
  }
  return caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys.filter((key) => key.startsWith('vaultra-static-')).map((key) => caches.delete(key))
      )
    )
    .catch(() => {});
}

export default function lazyWithRetry(importer, chunkKey = 'chunk') {
  return React.lazy(() =>
    importer().catch((error) => {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        const storageKey = `vaultra_chunk_reload_${chunkKey}`;
        const now = Date.now();
        let shouldReload = true;

        try {
          const lastReload = Number(window.sessionStorage.getItem(storageKey) || 0);
          if (lastReload && now - lastReload <= RELOAD_GUARD_MS) {
            shouldReload = false;
          } else {
            window.sessionStorage.setItem(storageKey, String(now));
          }
        } catch {
          // Proceed with reload if sessionStorage is unavailable
        }

        if (shouldReload) {
          Promise.race([
            clearStaticCaches(),
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]).finally(() => {
            window.location.reload();
          });
          return new Promise(() => {});
        }
      }

      throw error;
    })
  );
}
