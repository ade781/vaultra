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
  const [slots, setSlots] = useState(() => [imageUrl, imageUrl]);
  const [activeSlot, setActiveSlot] = useState(0);
  const currentUrlRef = useRef(imageUrl);
  const activeSlotRef = useRef(0);

  useEffect(() => {
    if (!imageUrl || imageUrl === currentUrlRef.current) return;
    let cancelled = false;

    preloadImageUrl(imageUrl).then(() => {
      if (cancelled || imageUrl === currentUrlRef.current) return;
      const nextSlot = activeSlotRef.current === 0 ? 1 : 0;
      currentUrlRef.current = imageUrl;
      activeSlotRef.current = nextSlot;

      setSlots((prev) => {
        const next = [...prev];
        next[nextSlot] = imageUrl;
        return next;
      });
      setActiveSlot(nextSlot);
    });

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const makeBgImage = (url) => {
    if (!url) return overlayGradient || 'none';
    return overlayGradient ? `${overlayGradient}, url(${url})` : `url(${url})`;
  };

  return (
    <div aria-hidden="true" className={`absolute inset-0 pointer-events-none ${className}`} style={style}>
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          activeSlot === 0 ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage: makeBgImage(slots[0]),
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          activeSlot === 1 ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          backgroundImage: makeBgImage(slots[1]),
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    </div>
  );
}
