import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../services/api';
import {
  ensureServerTimeSync,
  getServerOffsetMs,
  subscribeServerTime,
} from './clock.js';

const BACKWARD_JITTER_GUARD_MS = 5_000;

/**
 * Singleton ref-counted scheduler for server-time bucketed state (1-min backdrops,
 * 5-min chrome editions, 1-min loader catalog). Keeps one timer per store and zero
 * background work when no consumers are mounted.
 */
export function createBucketStore({
  getBucket,
  getMsUntilNext,
  buildState,
  loadState = null,
  preloadLeadMs = 0,
  onPreload = null,
}) {
  let currentBucket = getBucket();
  let lastCommittedOffsetMs = getServerOffsetMs();
  let currentState = buildState(currentBucket);
  let activeConsumers = 0;
  let rolloverTimerId = null;
  let preloadTimerId = null;
  let unsubscribeServer = null;
  let latestRequestId = 0;
  const listeners = new Set();

  function emit() {
    for (const listener of listeners) {
      try {
        listener(currentState);
      } catch {
        // Isolate subscriber failures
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

  async function syncAndSchedule() {
    if (activeConsumers <= 0) return;

    clearTimers();

    const bucket = getBucket();
    const delayMs = getMsUntilNext();

    rolloverTimerId = setTimeout(syncAndSchedule, delayMs);

    if (onPreload && preloadLeadMs > 0 && delayMs > preloadLeadMs + 500) {
      preloadTimerId = setTimeout(() => {
        Promise.resolve(onPreload(bucket + 1)).catch(() => {});
      }, delayMs - preloadLeadMs);
    }

    if (bucket === currentBucket) return;

    // Prevent backward ping-pong caused by tiny network jitter around a minute boundary
    const liveOffsetMs = getServerOffsetMs();
    if (
      bucket === currentBucket - 1 &&
      Math.abs(liveOffsetMs - lastCommittedOffsetMs) < BACKWARD_JITTER_GUARD_MS
    ) {
      return;
    }

    if (!loadState) {
      currentBucket = bucket;
      lastCommittedOffsetMs = liveOffsetMs;
      currentState = buildState(bucket);
      emit();
      return;
    }

    const reqId = ++latestRequestId;
    try {
      const nextState = await loadState(bucket);
      if (reqId !== latestRequestId || activeConsumers <= 0) return;
      currentBucket = bucket;
      lastCommittedOffsetMs = liveOffsetMs;
      currentState = nextState;
      emit();
    } catch {
      // Keep previous valid state on transient error
    }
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
    unsubscribeServer = subscribeServerTime(syncAndSchedule);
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

  function useStore() {
    const [state, setState] = useState(() => {
      const liveBucket = getBucket();
      if (currentBucket !== liveBucket) {
        currentBucket = liveBucket;
        currentState = buildState(liveBucket);
      }
      return currentState;
    });

    useEffect(() => {
      listeners.add(setState);
      activeConsumers += 1;

      if (activeConsumers === 1) {
        startEngine();
      } else {
        setState((prev) => (prev === currentState ? prev : currentState));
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

  return { useStore };
}
