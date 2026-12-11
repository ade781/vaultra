import { WOOD_MEDIA } from './woodTextures';
import { computeSurfaceIndices } from './serverTime';

export { computeSurfaceIndices };

// Eager URL-only Vite glob manifests: emits zero extra JS chunks while the browser
// still lazily fetches only the active & next-minute WebP image on demand.
const rawDarkModules =
  typeof import.meta.glob === 'function'
    ? import.meta.glob('../assets/wood/rotating/dark/*.webp', {
        eager: true,
        query: '?url',
        import: 'default',
      })
    : {};

const rawLightModules =
  typeof import.meta.glob === 'function'
    ? import.meta.glob('../assets/wood/rotating/light/*.webp', {
        eager: true,
        query: '?url',
        import: 'default',
      })
    : {};

function buildSortedPool(modulesMap) {
  return Object.keys(modulesMap)
    .sort((a, b) => a.localeCompare(b))
    .map((key) => ({
      id: key.split('/').pop().replace(/\.webp$/i, ''),
      url: modulesMap[key],
    }));
}

export const DARK_WOOD_POOL = buildSortedPool(rawDarkModules);
export const LIGHT_WOOD_POOL = buildSortedPool(rawLightModules);

export const DEFAULT_WOOD_BACKDROPS = {
  loginDark: WOOD_MEDIA.smoked,
  dashboardDark: WOOD_MEDIA.dashboardWalnut,
  archiveDark: WOOD_MEDIA.archiveStudy,
  chromeDark: WOOD_MEDIA.navbarDark,
  sidebarDark: WOOD_MEDIA.sidebarDark,
  dashboardLight: WOOD_MEDIA.lightDashboard,
  archiveLight: WOOD_MEDIA.lightArchive,
  chromeLight: WOOD_MEDIA.navbarLight,
  sidebarLight: WOOD_MEDIA.sidebarLight,
};

const resolvedUrlCache = new Map();
const preloadedUrlSet = new Set();

export async function resolvePoolEntryUrl(entry) {
  if (!entry) return null;
  if (typeof entry.url === 'string') return entry.url;
  if (typeof entry.loadUrl !== 'function') return null;
  if (resolvedUrlCache.has(entry.id)) {
    return resolvedUrlCache.get(entry.id);
  }
  const url = await entry.loadUrl();
  if (url) {
    resolvedUrlCache.set(entry.id, url);
  }
  return url || null;
}

export function preloadImageUrl(url) {
  if (!url || typeof Image === 'undefined') {
    return Promise.resolve(url);
  }
  if (preloadedUrlSet.has(url)) {
    return Promise.resolve(url);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      preloadedUrlSet.add(url);
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => resolve(url));
      } else {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

export async function loadBackdropsForBucket(minuteBucket) {
  const indices = computeSurfaceIndices(
    minuteBucket,
    DARK_WOOD_POOL.length,
    LIGHT_WOOD_POOL.length
  );

  const [
    loginDarkUrl,
    dashboardDarkUrl,
    archiveDarkUrl,
    chromeDarkUrl,
    dashboardLightUrl,
    archiveLightUrl,
    chromeLightUrl,
  ] = await Promise.all([
    resolvePoolEntryUrl(DARK_WOOD_POOL[indices.loginDark]),
    resolvePoolEntryUrl(DARK_WOOD_POOL[indices.dashboardDark]),
    resolvePoolEntryUrl(DARK_WOOD_POOL[indices.archiveDark]),
    resolvePoolEntryUrl(DARK_WOOD_POOL[indices.chromeDark]),
    resolvePoolEntryUrl(LIGHT_WOOD_POOL[indices.dashboardLight]),
    resolvePoolEntryUrl(LIGHT_WOOD_POOL[indices.archiveLight]),
    resolvePoolEntryUrl(LIGHT_WOOD_POOL[indices.chromeLight]),
  ]);

  const result = {
    loginDark: loginDarkUrl || DEFAULT_WOOD_BACKDROPS.loginDark,
    dashboardDark: dashboardDarkUrl || DEFAULT_WOOD_BACKDROPS.dashboardDark,
    archiveDark: archiveDarkUrl || DEFAULT_WOOD_BACKDROPS.archiveDark,
    chromeDark: chromeDarkUrl || DEFAULT_WOOD_BACKDROPS.chromeDark,
    sidebarDark: chromeDarkUrl || DEFAULT_WOOD_BACKDROPS.sidebarDark,
    dashboardLight: dashboardLightUrl || DEFAULT_WOOD_BACKDROPS.dashboardLight,
    archiveLight: archiveLightUrl || DEFAULT_WOOD_BACKDROPS.archiveLight,
    chromeLight: chromeLightUrl || DEFAULT_WOOD_BACKDROPS.chromeLight,
    sidebarLight: chromeLightUrl || DEFAULT_WOOD_BACKDROPS.sidebarLight,
  };

  // Preload unique URLs for this bucket so cross-fade never flashes blank
  const uniqueUrls = Array.from(new Set(Object.values(result).filter(Boolean)));
  await Promise.all(uniqueUrls.map((url) => preloadImageUrl(url)));

  return result;
}
