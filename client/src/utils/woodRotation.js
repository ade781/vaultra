import { WOOD_MEDIA } from './woodTextures';
import { computeSurfaceIndices } from './serverTime';

export { computeSurfaceIndices };

// Eager URL-only Vite glob manifests: emits zero extra JS chunks while the browser
// still lazily fetches only the active & next-minute WebP image on demand.
const rawDarkModules = import.meta.glob('../assets/wood/rotating/dark/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const rawLightModules = import.meta.glob('../assets/wood/rotating/light/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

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

export function getBackdropsForBucketSync(minuteBucket) {
  const indices = computeSurfaceIndices(
    minuteBucket,
    DARK_WOOD_POOL.length,
    LIGHT_WOOD_POOL.length
  );

  const loginDarkUrl = DARK_WOOD_POOL[indices.loginDark]?.url;
  const dashboardDarkUrl = DARK_WOOD_POOL[indices.dashboardDark]?.url;
  const archiveDarkUrl = DARK_WOOD_POOL[indices.archiveDark]?.url;
  const chromeDarkUrl = DARK_WOOD_POOL[indices.chromeDark]?.url;
  const dashboardLightUrl = LIGHT_WOOD_POOL[indices.dashboardLight]?.url;
  const archiveLightUrl = LIGHT_WOOD_POOL[indices.archiveLight]?.url;
  const chromeLightUrl = LIGHT_WOOD_POOL[indices.chromeLight]?.url;

  return {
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
}

export async function loadBackdropsForBucket(minuteBucket) {
  const result = getBackdropsForBucketSync(minuteBucket);

  // Preload only the currently active theme's WebP URLs (cuts bandwidth in half per minute)
  const isDarkTheme =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark');

  const urlsToPreload = isDarkTheme
    ? [result.dashboardDark, result.chromeDark, result.loginDark]
    : [result.dashboardLight, result.chromeLight];

  const uniqueUrls = Array.from(new Set(urlsToPreload.filter(Boolean)));
  await Promise.all(uniqueUrls.map((url) => preloadImageUrl(url)));

  return result;
}
