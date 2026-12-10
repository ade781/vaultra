import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({
  id = null,
  message,
  type = 'success',
  actionLabel = null,
  onAction = null,
  duration = 3000,
  onClose,
}) {
  const effectiveDuration = typeof duration === 'number' && duration > 0 ? duration : 3000;
  const [isExiting, setIsExiting] = useState(false);
  const isPausedRef = useRef(false);
  const remainingRef = useRef(effectiveDuration);
  const progressBarRef = useRef(null);
  const closeTimerRef = useRef(null);

  const handleClose = useCallback(() => {
    setIsExiting((prev) => {
      if (prev) return prev;
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null;
        if (onClose) onClose();
      }, 180);
      return true;
    });
  }, [onClose]);

  const handleActionClick = () => {
    const actionFn = onAction;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (onClose) onClose();
    if (actionFn) actionFn();
  };

  useEffect(() => {
    if (!message) return;

    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    setIsExiting(false);
    remainingRef.current = effectiveDuration;
    isPausedRef.current = false;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(1)';
    }

    let animId;
    let lastTime = performance.now();

    const step = (now) => {
      const delta = now - lastTime;
      lastTime = now;

      if (!isPausedRef.current) {
        remainingRef.current -= delta;
        const ratio = Math.max(0, Math.min(1, remainingRef.current / effectiveDuration));
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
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
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [id, message, type, actionLabel, onAction, effectiveDuration, handleClose]);

  if (!message) return null;

  const isSuccess = type === 'success';
  const hasAction = Boolean(actionLabel && onAction);

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      aria-live={isSuccess ? 'polite' : 'assertive'}
      className={`fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-3.5 right-3.5 sm:left-auto sm:right-6 md:bottom-6 z-50 sm:max-w-md transition-[opacity,transform] duration-200 ease-out ${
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
      onFocus={() => {
        isPausedRef.current = true;
      }}
      onBlur={() => {
        isPausedRef.current = false;
      }}
    >
      <div
        className={`relative overflow-hidden flex items-center justify-between gap-2.5 pl-4 pr-2 py-2.5 rounded-xl shadow-lg border text-sm font-medium ${
          isSuccess
            ? 'bg-[#1E1713] text-[#F4F1EC] border-[#9B5B22]/55 dark:bg-[#201B18] dark:text-[#F4F1EC] dark:border-[#463B33] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_12px_32px_-8px_rgba(0,0,0,0.8)]'
            : 'bg-[#FDF2F2] text-[#9B2226] border-[#E4A5A8] dark:bg-[#2D1719] dark:text-[#F5A8AB] dark:border-[#6B2C30]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {isSuccess ? (
            <CheckCircle2 className="w-4 h-4 text-[#6CC496] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#9B2226] dark:text-[#F5A8AB] shrink-0" />
          )}
          <span className="leading-snug break-words">{message}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hasAction && (
            <button
              type="button"
              onClick={handleActionClick}
              className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-100 cursor-pointer touch-manipulation ${
                isSuccess
                  ? 'text-[#14110F] bg-[#E2B574] hover:bg-[#ECC68E] focus-visible:outline-[#F4F1EC]'
                  : 'text-white bg-[#9B2226] hover:bg-[#7E1B1E] dark:text-[#2D1719] dark:bg-[#F5A8AB] dark:hover:bg-[#F9C6C8]'
              }`}
            >
              {actionLabel}
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            className={`min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center shrink-0 transition-colors duration-100 cursor-pointer touch-manipulation ${
              isSuccess
                ? 'text-[#C4B9AE] hover:text-[#F4F1EC] hover:bg-white/10 focus-visible:outline-[#E2B574]'
                : 'text-[#9B2226] hover:bg-[#9B2226]/10 dark:text-[#F5A8AB] dark:hover:bg-white/10'
            }`}
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-black/20 dark:bg-white/10 overflow-hidden">
          <div
            ref={progressBarRef}
            className={`h-full w-full origin-left ${isSuccess ? 'bg-[#E2B574]' : 'bg-[#9B2226] dark:bg-[#F5A8AB]'}`}
            style={{ transform: 'scaleX(1)', willChange: 'transform' }}
          />
        </div>
      </div>
    </div>
  );
}
