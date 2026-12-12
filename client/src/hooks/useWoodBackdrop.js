import { getServerMinuteBucket, getMsUntilNextServerMinute } from '../woodcraft/clock.js';
import { createBucketStore } from '../woodcraft/scheduler.js';
import {
  getBackdropsForBucketSync,
  loadBackdropsForBucket,
} from '../woodcraft/woodBackdrops.js';

const backdropStore = createBucketStore({
  getBucket: getServerMinuteBucket,
  getMsUntilNext: getMsUntilNextServerMinute,
  buildState: (minuteBucket) => ({
    minuteBucket,
    backdrops: getBackdropsForBucketSync(minuteBucket),
  }),
  loadState: async (minuteBucket) => ({
    minuteBucket,
    backdrops: await loadBackdropsForBucket(minuteBucket),
  }),
  preloadLeadMs: 5_000,
  onPreload: (nextBucket) => loadBackdropsForBucket(nextBucket),
});

/**
 * Returns the synchronized 1-minute wood backdrop URLs for all surfaces.
 * Re-renders at most once per server minute boundary (zero impact on form INP).
 */
export function useWoodBackdrop() {
  return backdropStore.useStore();
}

export default useWoodBackdrop;
