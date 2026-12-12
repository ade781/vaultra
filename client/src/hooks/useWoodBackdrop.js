import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../services/api';
import {
  getServerMinuteBucket,
  getMsUntilNextServerMinute,
  ensureServerTimeSync,
  subscribeServerTime,
} from '../utils/serverTime';
import {
  getBackdropsForBucketSync,
  loadBackdropsForBucket,
} from '../utils/woodRotation';

const PRELOAD_LEAD_MS = 5_000;

// Shared singleton state so LoginPage, App, Sidebar, Navbar, and MobileBottomNav
// all share ONE synchronized 1-minute timer and ZERO duplicate image fetches.
const initialBucket = getServerMinuteBucket();
let currentState = {
  minuteBucket: initialBucket,
  backdrops: getBackdropsForBucketSync(initialBucket),
};

let activeConsumers = 0;
let rolloverTimerId = null;
let preloadTimerId = null;
let unsubscribeServer = null;
let latestRequestId = 0;
let lastLoadedBucket = initialBucket;
const stateListeners = new Set();

function emitState() {
  for (const listener of stateListeners) {
    try {
      listener(currentState);
    } catch {
      // Never allow one subscriber to break others
    }
  }
}

function clearTimers() {
  if (rolloverTimerId !== null) {
    clearTimeout(rolloverTimerId);
    rolloverTimerId = null;
  }
  if (preloadTimerId !== null) {
    clearTimeout(preloadTimerId);
    preloadTimerId = null;
  }
}

async function syncBucketAndSchedule() {
  if (activeConsumers <= 0) return;

  clearTimers();

  const bucket = getServerMinuteBucket();
  const delayMs = getMsUntilNextServerMinute();

  // Schedule next minute boundary rollover
  rolloverTimerId = setTimeout(() => {
    syncBucketAndSchedule();
  }, delayMs);

  // Preload next minute's backdrops 5 seconds before rollover for instant zero-flash swap
  if (delayMs > PRELOAD_LEAD_MS + 500) {
    preloadTimerId = setTimeout(() => {
      loadBackdropsForBucket(bucket + 1).catch(() => {});
    }, delayMs - PRELOAD_LEAD_MS);
  }

  if (lastLoadedBucket === bucket) {
    return;
  }

  const reqId = ++latestRequestId;
  try {
    const backdrops = await loadBackdropsForBucket(bucket);
    if (reqId !== latestRequestId || activeConsumers <= 0) return;
    lastLoadedBucket = bucket;
    currentState = {
      minuteBucket: bucket,
      backdrops,
    };
    emitState();
  } catch {
    // Keep previous valid backdrops on unexpected error
  }
}

function handleVisibilityChange() {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    syncBucketAndSchedule();
  }
}

function startEngine() {
  ensureServerTimeSync(API_BASE_URL).then(() => {
    syncBucketAndSchedule();
  });

  syncBucketAndSchedule();

  unsubscribeServer = subscribeServerTime(() => {
    syncBucketAndSchedule();
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
}

function stopEngine() {
  clearTimers();
  if (unsubscribeServer) {
    unsubscribeServer();
    unsubscribeServer = null;
  }
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
}

/**
 * Returns the synchronized 1-minute wood backdrop URLs for all surfaces.
 * Re-renders at most once per server minute boundary (zero impact on form INP).
 */
export function useWoodBackdrop() {
  const [state, setState] = useState(() => {
    const liveBucket = getServerMinuteBucket();
    if (currentState.minuteBucket !== liveBucket) {
      lastLoadedBucket = liveBucket;
      currentState = {
        minuteBucket: liveBucket,
        backdrops: getBackdropsForBucketSync(liveBucket),
      };
    }
    return currentState;
  });

  useEffect(() => {
    stateListeners.add(setState);
    activeConsumers += 1;

    if (activeConsumers === 1) {
      startEngine();
    } else if (state !== currentState) {
      setState(currentState);
    }

    return () => {
      stateListeners.delete(setState);
      activeConsumers = Math.max(0, activeConsumers - 1);
      if (activeConsumers === 0) {
        stopEngine();
      }
    };
  }, []);

  return state;
}

export default useWoodBackdrop;
