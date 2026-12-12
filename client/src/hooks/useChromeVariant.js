import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../services/api';
import {
  CHROME_VARIANTS,
  getServerFiveMinuteBucket,
  getMsUntilNextServerFiveMinute,
  computeChromeVariantIndex,
  ensureServerTimeSync,
  subscribeServerTime,
} from '../utils/serverTime';

function buildStateForBucket(bucket) {
  const variantIndex = computeChromeVariantIndex(bucket, CHROME_VARIANTS.length, 0);
  const meta = CHROME_VARIANTS[variantIndex] || CHROME_VARIANTS[0];
  return {
    fiveMinuteBucket: bucket,
    variantIndex,
    variantId: meta.id,
    variantLabel: meta.label,
  };
}

// Shared singleton state so Navbar, Sidebar, and PageHeader share ONE synchronized 5-minute timer
let currentChromeState = buildStateForBucket(getServerFiveMinuteBucket());
let activeConsumers = 0;
let rolloverTimerId = null;
let unsubscribeServer = null;
const listeners = new Set();

function emitChromeState() {
  for (const listener of listeners) {
    try {
      listener(currentChromeState);
    } catch {
      // Isolate subscriber failures
    }
  }
}

function syncAndSchedule() {
  if (activeConsumers <= 0) return;

  if (rolloverTimerId !== null) {
    clearTimeout(rolloverTimerId);
    rolloverTimerId = null;
  }

  const bucket = getServerFiveMinuteBucket();
  if (bucket !== currentChromeState.fiveMinuteBucket) {
    currentChromeState = buildStateForBucket(bucket);
    emitChromeState();
  }

  const delayMs = getMsUntilNextServerFiveMinute();
  rolloverTimerId = setTimeout(syncAndSchedule, delayMs);
}

function handleVisibilityChange() {
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
    syncAndSchedule();
  }
}

function startEngine() {
  ensureServerTimeSync(API_BASE_URL).then(() => {
    syncAndSchedule();
  });

  syncAndSchedule();

  unsubscribeServer = subscribeServerTime(() => {
    syncAndSchedule();
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }
}

function stopEngine() {
  if (rolloverTimerId !== null) {
    clearTimeout(rolloverTimerId);
    rolloverTimerId = null;
  }
  if (unsubscribeServer) {
    unsubscribeServer();
    unsubscribeServer = null;
  }
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
}

/**
 * Returns the active 5-minute server-synchronized UI chrome edition (`atelier`, `floating`,
 * `swiss`, `archival`, `zen`) shared by Navbar, Sidebar, and PageHeader.
 * Re-renders at most once every 5 minutes (zero impact on form typing INP).
 */
export function useChromeVariant() {
  const [state, setState] = useState(() => {
    const liveBucket = getServerFiveMinuteBucket();
    if (currentChromeState.fiveMinuteBucket !== liveBucket) {
      currentChromeState = buildStateForBucket(liveBucket);
    }
    return currentChromeState;
  });

  useEffect(() => {
    listeners.add(setState);
    activeConsumers += 1;

    if (activeConsumers === 1) {
      startEngine();
    } else if (state.fiveMinuteBucket !== currentChromeState.fiveMinuteBucket) {
      setState(currentChromeState);
    }

    return () => {
      listeners.delete(setState);
      activeConsumers = Math.max(0, activeConsumers - 1);
      if (activeConsumers === 0) {
        stopEngine();
      }
    };
  }, []);

  return state;
}

export default useChromeVariant;
