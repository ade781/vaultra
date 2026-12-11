import React, { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../../services/api';
import {
  LOADER_CATALOG,
  getActiveLoaderIndex,
  getMsUntilNextServerMinute,
  ensureServerTimeSync,
  subscribeServerTime,
} from '../../utils/serverTime';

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

export function useServerMinuteLoader() {
  const [activeIndex, setActiveIndex] = useState(() => getActiveLoaderIndex());

  useEffect(() => {
    let timerId = null;
    let isMounted = true;

    const syncAndSchedule = () => {
      if (!isMounted) return;
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }

      const nextIdx = getActiveLoaderIndex();
      setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));

      const delayMs = getMsUntilNextServerMinute();
      timerId = setTimeout(syncAndSchedule, delayMs);
    };

    ensureServerTimeSync(API_BASE_URL).then(() => {
      syncAndSchedule();
    });

    syncAndSchedule();

    const unsubscribe = subscribeServerTime(() => {
      syncAndSchedule();
    });

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncAndSchedule();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      isMounted = false;
      if (timerId !== null) clearTimeout(timerId);
      unsubscribe();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, []);

  return LOADER_CATALOG[activeIndex] || LOADER_CATALOG[0];
}

export default function WoodcraftLoader({
  label = 'Memuat...',
  fullScreen = false,
  size = 'md',
  className = '',
}) {
  const activeEntry = useServerMinuteLoader();
  const stageRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  const dimensionPx = SIZE_MAP[size] || SIZE_MAP.md;
  const isCompact = size === 'sm';

  useEffect(() => {
    let cancelled = false;
    let animInstance = null;
    let removeMotionListener = null;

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
      });

    return () => {
      cancelled = true;
      if (removeMotionListener) {
        removeMotionListener();
      }
      if (animInstance) {
        animInstance.destroy();
        animInstance = null;
      }
    };
  }, [activeEntry]);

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

        {/* Loading Copy & Active Minute Woodcraft Caption */}
        <div className="space-y-1 min-w-0">
          <p
            className={`font-semibold text-[#1E1713] dark:text-[#F4F1EC] leading-snug ${
              isCompact ? 'text-xs' : 'text-sm'
            }`}
          >
            {label}
          </p>
          <p className="font-mono text-[11px] text-[#746457] dark:text-[#968B81] truncate">
            #{activeEntry.num} · {activeEntry.title}
          </p>
        </div>
      </div>
    </div>
  );
}
