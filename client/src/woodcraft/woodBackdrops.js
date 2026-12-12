import { WOOD_MEDIA } from '../utils/woodTextures';
import { computeSurfaceIndices } from './clock.js';

export { computeSurfaceIndices };

// Eager URL-only Vite glob manifests: zero extra JS chunks while the browser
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
export const LIGHT_WOOD_POOL = [
  ...buildSortedPool(rawLightModules),
  { id: 'wood-banner-honey-oak', url: WOOD_MEDIA.honeyOakBanner },
];

const fallbackDark = DARK_WOOD_POOL[0]?.url || WOOD_MEDIA.smoked;
const fallbackLight = LIGHT_WOOD_POOL[0]?.url || WOOD_MEDIA.honeyOakBanner;

export const DEFAULT_WOOD_BACKDROPS = {
  loginDark: WOOD_MEDIA.smoked,
  dashboardDark: fallbackDark,
  archiveDark: fallbackDark,
  chromeDark: WOOD_MEDIA.navbarDark,
  sidebarDark: WOOD_MEDIA.sidebarDark,
  dashboardLight: fallbackLight,
  archiveLight: fallbackLight,
  chromeLight: WOOD_MEDIA.navbarLight,
  sidebarLight: WOOD_MEDIA.sidebarLight,
};

const preloadedUrlSet = new Set();

export function preloadImageUrl(url) {
  if (!url || typeof Image === 'undefined') return Promise.resolve(url);
  if (preloadedUrlSet.has(url)) return Promise.resolve(url);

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
