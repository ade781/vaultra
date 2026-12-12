import { CHROME_VARIANTS } from '../woodcraft/chromeVariants.js';
import {
  getServerFiveMinuteBucket,
  getMsUntilNextServerFiveMinute,
  computeChromeVariantIndex,
} from '../woodcraft/clock.js';
import { createBucketStore } from '../woodcraft/scheduler.js';

const chromeVariantStore = createBucketStore({
  getBucket: getServerFiveMinuteBucket,
  getMsUntilNext: getMsUntilNextServerFiveMinute,
  buildState: (fiveMinuteBucket) => {
    const variantIndex = computeChromeVariantIndex(fiveMinuteBucket, CHROME_VARIANTS.length, 0);
    const meta = CHROME_VARIANTS[variantIndex] || CHROME_VARIANTS[0];
    return {
      fiveMinuteBucket,
      variantIndex,
      variantId: meta.id,
      variantLabel: meta.label,
    };
  },
});

/**
 * Returns the active 5-minute server-synchronized UI chrome edition (`atelier`, `floating`,
 * `swiss`, `archival`, `zen`) shared by Navbar, Sidebar, and PageHeader.
 * Re-renders at most once every 5 minutes (zero impact on form typing INP).
 */
export function useChromeVariant() {
  return chromeVariantStore.useStore();
}

export default useChromeVariant;
