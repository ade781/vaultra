import { WOOD_MEDIA } from '../utils/woodTextures';
import { computeSurfaceIndices, computeChromeSurfaceIndices } from './clock.js';

export { computeSurfaceIndices, computeChromeSurfaceIndices };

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

const rawSidebarLightModules = import.meta.glob('../assets/wood/chrome/sidebar/light/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const rawSidebarDarkModules = import.meta.glob('../assets/wood/chrome/sidebar/dark/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const rawNavbarLightModules = import.meta.glob('../assets/wood/chrome/navbar/light/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const rawNavbarDarkModules = import.meta.glob('../assets/wood/chrome/navbar/dark/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const rawPageHeaderLightModules = import.meta.glob('../assets/wood/chrome/pageheader/light/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const rawPageHeaderDarkModules = import.meta.glob('../assets/wood/chrome/pageheader/dark/*.webp', {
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

export const SIDEBAR_LIGHT_POOL = [
  ...buildSortedPool(rawSidebarLightModules),
  { id: 'bg-sidebar-light', url: WOOD_MEDIA.sidebarLight },
];
export const SIDEBAR_DARK_POOL = [
  ...buildSortedPool(rawSidebarDarkModules),
  { id: 'bg-sidebar-dark', url: WOOD_MEDIA.sidebarDark },
];
export const NAVBAR_LIGHT_POOL = [
  ...buildSortedPool(rawNavbarLightModules),
  { id: 'bg-navbar-light', url: WOOD_MEDIA.navbarLight },
];
export const NAVBAR_DARK_POOL = [
  ...buildSortedPool(rawNavbarDarkModules),
  { id: 'bg-navbar-dark', url: WOOD_MEDIA.navbarDark },
];
export const PAGE_HEADER_LIGHT_POOL = [
  ...buildSortedPool(rawPageHeaderLightModules),
  { id: 'wood-banner-honey-oak', url: WOOD_MEDIA.honeyOakBanner },
];
export const PAGE_HEADER_DARK_POOL = [
  ...buildSortedPool(rawPageHeaderDarkModules),
  { id: 'wood-banner-walnut-seamless', url: WOOD_MEDIA.walnutSeamlessBanner },
];

const fallbackDark = DARK_WOOD_POOL[0]?.url || WOOD_MEDIA.smoked;
const fallbackLight = LIGHT_WOOD_POOL[0]?.url || WOOD_MEDIA.honeyOakBanner;

export const DEFAULT_WOOD_BACKDROPS = {
  loginDark: WOOD_MEDIA.smoked,
  dashboardDark: fallbackDark,
  archiveDark: fallbackDark,
  chromeDark: NAVBAR_DARK_POOL[0]?.url || WOOD_MEDIA.navbarDark,
  sidebarDark: SIDEBAR_DARK_POOL[0]?.url || WOOD_MEDIA.sidebarDark,
  pageHeaderDark: PAGE_HEADER_DARK_POOL[0]?.url || WOOD_MEDIA.walnutSeamlessBanner,
  dashboardLight: fallbackLight,
  archiveLight: fallbackLight,
  chromeLight: NAVBAR_LIGHT_POOL[0]?.url || WOOD_MEDIA.navbarLight,
  sidebarLight: SIDEBAR_LIGHT_POOL[0]?.url || WOOD_MEDIA.sidebarLight,
  pageHeaderLight: PAGE_HEADER_LIGHT_POOL[0]?.url || WOOD_MEDIA.honeyOakBanner,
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
  const chromeIndices = computeChromeSurfaceIndices(minuteBucket, {
    navbarDark: NAVBAR_DARK_POOL.length,
    navbarLight: NAVBAR_LIGHT_POOL.length,
    sidebarDark: SIDEBAR_DARK_POOL.length,
    sidebarLight: SIDEBAR_LIGHT_POOL.length,
    pageHeaderDark: PAGE_HEADER_DARK_POOL.length,
    pageHeaderLight: PAGE_HEADER_LIGHT_POOL.length,
  });

  const loginDarkUrl = DARK_WOOD_POOL[indices.loginDark]?.url;
  const dashboardDarkUrl = DARK_WOOD_POOL[indices.dashboardDark]?.url;
  const archiveDarkUrl = DARK_WOOD_POOL[indices.archiveDark]?.url;
  const chromeDarkUrl = NAVBAR_DARK_POOL[chromeIndices.navbarDark]?.url;
  const sidebarDarkUrl = SIDEBAR_DARK_POOL[chromeIndices.sidebarDark]?.url;
  const pageHeaderDarkUrl = PAGE_HEADER_DARK_POOL[chromeIndices.pageHeaderDark]?.url;

  const dashboardLightUrl = LIGHT_WOOD_POOL[indices.dashboardLight]?.url;
  const archiveLightUrl = LIGHT_WOOD_POOL[indices.archiveLight]?.url;
  const chromeLightUrl = NAVBAR_LIGHT_POOL[chromeIndices.navbarLight]?.url;
  const sidebarLightUrl = SIDEBAR_LIGHT_POOL[chromeIndices.sidebarLight]?.url;
  const pageHeaderLightUrl = PAGE_HEADER_LIGHT_POOL[chromeIndices.pageHeaderLight]?.url;

  return {
    loginDark: loginDarkUrl || DEFAULT_WOOD_BACKDROPS.loginDark,
    dashboardDark: dashboardDarkUrl || DEFAULT_WOOD_BACKDROPS.dashboardDark,
    archiveDark: archiveDarkUrl || DEFAULT_WOOD_BACKDROPS.archiveDark,
    chromeDark: chromeDarkUrl || DEFAULT_WOOD_BACKDROPS.chromeDark,
    sidebarDark: sidebarDarkUrl || DEFAULT_WOOD_BACKDROPS.sidebarDark,
    pageHeaderDark: pageHeaderDarkUrl || DEFAULT_WOOD_BACKDROPS.pageHeaderDark,
    dashboardLight: dashboardLightUrl || DEFAULT_WOOD_BACKDROPS.dashboardLight,
    archiveLight: archiveLightUrl || DEFAULT_WOOD_BACKDROPS.archiveLight,
    chromeLight: chromeLightUrl || DEFAULT_WOOD_BACKDROPS.chromeLight,
    sidebarLight: sidebarLightUrl || DEFAULT_WOOD_BACKDROPS.sidebarLight,
    pageHeaderLight: pageHeaderLightUrl || DEFAULT_WOOD_BACKDROPS.pageHeaderLight,
  };
}

export async function loadBackdropsForBucket(minuteBucket) {
  const result = getBackdropsForBucketSync(minuteBucket);

  // Preload only the currently active theme's WebP URLs (cuts bandwidth in half per minute)
  const isDarkTheme =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark');

  const urlsToPreload = isDarkTheme
    ? [result.dashboardDark, result.chromeDark, result.sidebarDark, result.pageHeaderDark, result.loginDark]
    : [result.dashboardLight, result.chromeLight, result.sidebarLight, result.pageHeaderLight];

  const uniqueUrls = Array.from(new Set(urlsToPreload.filter(Boolean)));
  await Promise.all(uniqueUrls.map((url) => preloadImageUrl(url)));

  return result;
}
