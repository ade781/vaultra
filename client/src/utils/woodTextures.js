import woodGrainWalnut from '../assets/wood/wood-grain-walnut.webp';
import woodCedar from '../assets/wood/wood-cedar.webp';
import woodOak from '../assets/wood/wood-oak.webp';
import woodMaple from '../assets/wood/wood-maple.webp';
import woodSmoked from '../assets/wood/wood-smoked.webp';
import bgDashboardWalnut from '../assets/wood/bg-dashboard-walnut.webp';
import bgArchiveStudy from '../assets/wood/bg-archive-study.webp';
import bgLightDashboard from '../assets/wood/bg-light-dashboard.webp';
import bgLightArchive from '../assets/wood/bg-light-archive.webp';
import woodBannerHoneyOak from '../assets/wood/wood-banner-honey-oak.webp';
import woodBannerWalnutSeamless from '../assets/wood/wood-banner-walnut-seamless.webp';
import bgSidebarLight from '../assets/wood/bg-sidebar-light.webp';
import bgSidebarDark from '../assets/wood/bg-sidebar-dark.webp';
import bgNavbarLight from '../assets/wood/bg-navbar-light.webp';
import bgNavbarDark from '../assets/wood/bg-navbar-dark.webp';

export const WOOD_MEDIA = {
  // Aliased to walnutSeamlessBanner so LoginPage moulding strip keeps a valid texture without bundling the removed atelierBanner file
  atelierBanner: woodBannerWalnutSeamless,
  grainWalnut: woodGrainWalnut,
  cedar: woodCedar,
  oak: woodOak,
  maple: woodMaple,
  smoked: woodSmoked,
  dashboardWalnut: bgDashboardWalnut,
  archiveStudy: bgArchiveStudy,
  lightDashboard: bgLightDashboard,
  lightArchive: bgLightArchive,
  honeyOakBanner: woodBannerHoneyOak,
  walnutSeamlessBanner: woodBannerWalnutSeamless,
  sidebarLight: bgSidebarLight,
  sidebarDark: bgSidebarDark,
  navbarLight: bgNavbarLight,
  navbarDark: bgNavbarDark,
};

export const WOOD_PLANKS = [
  woodGrainWalnut,
  woodCedar,
  woodOak,
  woodMaple,
  woodSmoked,
];

/**
 * Deterministic WebP hardwood plank selector based on an item id or string seed
 * (Walnut, Cedar, Oak, Maple, Smoked Timber).
 */
export function getWoodPlank(seed = 0) {
  if (typeof seed === 'string') {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    const idx = Math.abs(hash) % WOOD_PLANKS.length;
    return WOOD_PLANKS[idx];
  }
  const num = Number(seed) || 0;
  return WOOD_PLANKS[Math.abs(num) % WOOD_PLANKS.length];
}

export default WOOD_PLANKS;
