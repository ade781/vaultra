import React, { useState, useEffect, useRef } from 'react';
import { LOADER_CATALOG } from '../../woodcraft/loaderCatalog.js';
import {
  ensureServerTimeSync,
  getServerMinuteBucket,
  getMsUntilNextServerMinute,
} from '../../woodcraft/clock.js';
import { createBucketStore } from '../../woodcraft/scheduler.js';
import { API_BASE_URL } from '../../services/api';

const SIZE_MAP = {
  sm: 88,
  md: 136,
  lg: 168,
};

let lottieLightPromise = null;
const animationJsonCache = new Map();

function loadLottieLight() {
  if (!lottieLightPromise) {
    lottieLightPromise = import('lottie-web/build/player/lottie_light')
      .then((mod) => mod?.default || mod)
      .catch((err) => {
        lottieLightPromise = null;
        throw err;
      });
  }
  return lottieLightPromise;
}

function loadCatalogAnimationJson(entry) {
  if (animationJsonCache.has(entry.id)) {
    return Promise.resolve(animationJsonCache.get(entry.id));
  }
  return entry.loader().then((mod) => {
    const raw = mod?.default || mod;
    animationJsonCache.set(entry.id, raw);
    return raw;
  });
}

function cloneLottieJson(data) {
  if (typeof structuredClone === 'function') {
    return structuredClone(data);
  }
  return JSON.parse(JSON.stringify(data));
}

function getLoaderEntryForBucket(bucket) {
  const idx = ((bucket % LOADER_CATALOG.length) + LOADER_CATALOG.length) % LOADER_CATALOG.length;
  return LOADER_CATALOG[idx] || LOADER_CATALOG[0];
}

export function getActiveLoaderEntry(clientNowMs = Date.now()) {
  return getLoaderEntryForBucket(getServerMinuteBucket(clientNowMs));
}

const loaderCatalogStore = createBucketStore({
  getBucket: getServerMinuteBucket,
  getMsUntilNext: getMsUntilNextServerMinute,
  buildState: getLoaderEntryForBucket,
});

export function useServerMinuteLoader() {
  return loaderCatalogStore.useStore();
}

export default function WoodcraftLoader({
  label = 'Memuat...',
  fullScreen = false,
  size = 'md',
  className = '',
  loopCount = null,
  maxDurationMs = null,
  onLoopsComplete = null,
}) {
  // Lock one animation for the lifetime of this loading mount so a background
  // server-time sync never destroys & swaps the spinner mid-load.
  const [activeEntry] = useState(() => getActiveLoaderEntry());
  const stageRef = useRef(null);
  const onLoopsCompleteRef = useRef(onLoopsComplete);
  onLoopsCompleteRef.current = onLoopsComplete;
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    ensureServerTimeSync(API_BASE_URL).catch(() => {});
  }, []);

  const dimensionPx = SIZE_MAP[size] || SIZE_MAP.md;
  const isCompact = size === 'sm';

  useEffect(() => {
    let cancelled = false;
    let animInstance = null;
    let removeMotionListener = null;
    let durationTimer = null;
    let completed = false;

    const finishIntro = () => {
      if (cancelled || completed) return;
      completed = true;
      if (durationTimer) {
        clearTimeout(durationTimer);
        durationTimer = null;
      }
      if (animInstance) {
        animInstance.loop = false;
        animInstance.pause();
      }
      onLoopsCompleteRef.current?.();
    };

    setIsReady(false);

    Promise.all([loadLottieLight(), loadCatalogAnimationJson(activeEntry)])
      .then(([lottie, rawJson]) => {
        if (cancelled || !stageRef.current || !lottie?.loadAnimation || !rawJson) return;

        stageRef.current.innerHTML = '';

        const mq =
          typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            ? window.matchMedia('(prefers-reduced-motion: reduce)')
            : null;
        const prefersReduced = Boolean(mq?.matches);
        const midFrame = Math.floor((Number(rawJson?.op) || 180) * 0.5);

        animInstance = lottie.loadAnimation({
          container: stageRef.current,
          renderer: 'svg',
          loop: !prefersReduced,
          autoplay: !prefersReduced,
          animationData: cloneLottieJson(rawJson),
          rendererSettings: {
            progressiveLoad: false,
            preserveAspectRatio: 'xMidYMid meet',
          },
        });

        if (prefersReduced) {
          animInstance.goToAndStop(midFrame, true);
          if (loopCount > 0 || maxDurationMs > 0) {
            finishIntro();
          }
        } else {
          if (loopCount > 0) {
            let completedLoops = 0;
            animInstance.addEventListener('loopComplete', () => {
              if (cancelled || completed) return;
              completedLoops += 1;
              if (completedLoops >= loopCount) {
                finishIntro();
              }
            });
          }
          if (maxDurationMs > 0) {
            durationTimer = setTimeout(finishIntro, maxDurationMs);
          }
        }

        if (mq && typeof mq.addEventListener === 'function') {
          const onMotionChange = (e) => {
            if (!animInstance) return;
            if (e.matches) {
              animInstance.loop = false;
              animInstance.goToAndStop(midFrame, true);
            } else {
              animInstance.loop = true;
              animInstance.play();
            }
          };
          mq.addEventListener('change', onMotionChange);
          removeMotionListener = () => mq.removeEventListener('change', onMotionChange);
        }

        setIsReady(true);
      })
      .catch(() => {
        // Keep lightweight CSS ring fallback active if chunk fails offline
        if (!cancelled && (loopCount > 0 || maxDurationMs > 0)) {
          finishIntro();
        }
      });

    return () => {
      cancelled = true;
      if (durationTimer) {
        clearTimeout(durationTimer);
        durationTimer = null;
      }
      if (removeMotionListener) {
        removeMotionListener();
      }
      if (animInstance) {
        animInstance.destroy();
        animInstance = null;
      }
    };
  }, [activeEntry, loopCount, maxDurationMs]);

  const wrapperClass = fullScreen
    ? `min-h-[100dvh] w-full bg-[#F3EEE6] dark:bg-[#110E0C] text-[#1E1713] dark:text-[#F4F1EC] flex items-center justify-center p-6 ${className}`.trim()
    : `w-full flex items-center justify-center ${isCompact ? 'py-4 px-3' : 'py-8 px-4'} ${className}`.trim();

  return (
    <div role="status" aria-live="polite" aria-busy="true" className={wrapperClass}>
      <div
        className={`relative overflow-hidden rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_4px_18px_-4px_rgba(31,20,13,0.08)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.10),0_16px_34px_-12px_rgba(0,0,0,0.78)] flex flex-col items-center text-center ${
          isCompact ? 'px-5 py-4 gap-2.5 max-w-xs' : 'px-7 py-6 gap-3.5 max-w-sm w-full'
        }`}
      >
        {/* Pure-CSS Woodcraft Timber Inlay Top Strip (instant LCP, zero image request) */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-1 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(90deg, #8C5620 0%, #C89355 28%, #9B5B22 52%, #E2B574 76%, #75461B 100%)',
          }}
        />

        {/* Fixed-dimension Animation Well (CLS = 0) */}
        <div
          className="relative rounded-2xl bg-[#F5EFE6]/85 dark:bg-[#16120F] border border-[#E5DAC9] dark:border-[#2E2620] flex items-center justify-center shrink-0 overflow-hidden"
          style={{ width: `${dimensionPx}px`, height: `${dimensionPx}px` }}
        >
          {!isReady && (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <span className="w-8 h-8 rounded-full border-2 border-[#DFD5C6] dark:border-[#3A302A] border-t-[#9B5B22] dark:border-t-[#E2B574] animate-spin" />
            </div>
          )}

          <div
            ref={stageRef}
            aria-hidden="true"
            className={`w-full h-full flex items-center justify-center transition-opacity duration-150 ${
              isReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Loading Copy */}
        <div className="min-w-0">
          <p
            className={`font-semibold text-[#1E1713] dark:text-[#F4F1EC] leading-snug ${
              isCompact ? 'text-xs' : 'text-sm'
            }`}
          >
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}
