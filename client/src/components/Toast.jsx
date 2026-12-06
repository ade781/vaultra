import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose }) {
  const [isExiting, setIsExiting] = useState(false);
  const isPausedRef = useRef(false);
  const remainingRef = useRef(3200);
  const progressBarRef = useRef(null);

  const handleClose = useCallback(() => {
    setIsExiting((prev) => {
      if (prev) return prev;
      setTimeout(() => {
        if (onClose) onClose();
      }, 180);
      return true;
    });
  }, [onClose]);

  useEffect(() => {
    if (!message) return;

    setIsExiting(false);
    remainingRef.current = 3200;
    isPausedRef.current = false;
    if (progressBarRef.current) {
      progressBarRef.current.style.width = '100%';
    }

    let animId;
    let lastTime = performance.now();

    const step = (now) => {
      const delta = now - lastTime;
      lastTime = now;

      if (!isPausedRef.current) {
        remainingRef.current -= delta;
        const pct = Math.max(0, (remainingRef.current / 3200) * 100);
        if (progressBarRef.current) {
          progressBarRef.current.style.width = `${pct}%`;
        }

        if (remainingRef.current <= 0) {
          handleClose();
          return;
        }
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [message, handleClose]);

  if (!message) return null;

  const isSuccess = type === 'success';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      aria-live={isSuccess ? 'polite' : 'assertive'}
      className={`fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 md:bottom-6 z-50 sm:max-w-sm transition-[opacity,transform] duration-200 ease-out ${
        isExiting
          ? 'opacity-0 translate-y-2 pointer-events-none'
          : 'opacity-100 translate-y-0'
      }`}
      onMouseEnter={() => {
        isPausedRef.current = true;
      }}
      onMouseLeave={() => {
        isPausedRef.current = false;
      }}
    >
      <div
        className={`relative overflow-hidden flex items-center justify-between gap-3 pl-4 pr-2 py-2.5 rounded-xl shadow-lg border text-sm font-medium ${
          isSuccess
            ? 'bg-[#26180F] border-[#8C5A1E] text-[#FAF4EA]'
            : 'bg-[#FDF2F2] border-[#9B2226]/40 text-[#9B2226]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {isSuccess ? (
            <CheckCircle2 className="w-4 h-4 text-[#E2B574] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#9B2226] shrink-0" />
          )}
          <span className="leading-snug break-words">{message}</span>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className={`min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center shrink-0 transition-colors duration-100 cursor-pointer ${
            isSuccess
              ? 'text-[#F3DEC0] hover:text-[#FAF4EA] hover:bg-white/10 focus-visible:outline-[#E2B574]'
              : 'text-[#9B2226] hover:bg-[#9B2226]/10'
          }`}
          aria-label="Tutup notifikasi"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/15 overflow-hidden">
          <div
            ref={progressBarRef}
            className={`h-full ${isSuccess ? 'bg-[#E2B574]' : 'bg-[#9B2226]'}`}
            style={{ width: '100%', willChange: 'width' }}
          />
        </div>
      </div>
    </div>
  );
}
