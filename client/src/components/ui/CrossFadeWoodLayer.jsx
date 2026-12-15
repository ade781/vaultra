import React, { useState, useEffect, useRef } from 'react';
import { preloadImageUrl } from '../../woodcraft/woodBackdrops';

/**
 * Double-buffered GPU-composited opacity cross-fade layer for 1-minute rotating wood backdrops.
 * Decodes incoming WebP URLs before flipping opacity so slots never flash blank.
 * Respects prefers-reduced-motion via Tailwind `motion-reduce:transition-none` and avoids backdrop-blur.
 */
export default function CrossFadeWoodLayer({
  imageUrl,
  overlayGradient = '',
  className = '',
  style = undefined,
}) {
  const [slots, setSlots] = useState(() => [imageUrl || null, null]);
  const [activeSlot, setActiveSlot] = useState(0);
  const currentUrlRef = useRef(imageUrl);
  const activeSlotRef = useRef(0);
  const clearOldSlotTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (clearOldSlotTimerRef.current) {
        clearTimeout(clearOldSlotTimerRef.current);
        clearOldSlotTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!imageUrl || imageUrl === currentUrlRef.current) return;
    let cancelled = false;

    preloadImageUrl(imageUrl).then(() => {
      if (cancelled || imageUrl === currentUrlRef.current) return;
      const prevSlot = activeSlotRef.current;
      const nextSlot = prevSlot === 0 ? 1 : 0;
      currentUrlRef.current = imageUrl;
      activeSlotRef.current = nextSlot;

      if (clearOldSlotTimerRef.current) {
        clearTimeout(clearOldSlotTimerRef.current);
        clearOldSlotTimerRef.current = null;
      }

      setSlots((prev) => {
        const next = [...prev];
        next[nextSlot] = imageUrl;
        return next;
      });
      setActiveSlot(nextSlot);

      // Release inactive GPU texture after crossfade finishes so only 1 bitmap stays resident at rest
      clearOldSlotTimerRef.current = setTimeout(() => {
        clearOldSlotTimerRef.current = null;
        if (activeSlotRef.current !== nextSlot) return;
        setSlots((prev) => {
          if (prev[prevSlot] === null) return prev;
          const next = [...prev];
          next[prevSlot] = null;
          return next;
        });
      }, 1050);
    });

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const makeBgImage = (url, isActive) => {
    if (!url) return isActive ? overlayGradient || 'none' : 'none';
    return overlayGradient ? `${overlayGradient}, url(${url})` : `url(${url})`;
  };

  return (
    <div aria-hidden="true" className={`absolute inset-0 pointer-events-none ${className}`} style={style}>
      <div
        className={`absolute inset-0 [transform:translate3d(0,0,0)] [backface-visibility:hidden] transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          activeSlot === 0 ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage: makeBgImage(slots[0], activeSlot === 0),
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        className={`absolute inset-0 [transform:translate3d(0,0,0)] [backface-visibility:hidden] transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          activeSlot === 1 ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage: makeBgImage(slots[1], activeSlot === 1),
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    </div>
  );
}
