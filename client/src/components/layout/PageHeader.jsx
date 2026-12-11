import React from 'react';
import { Loader2 } from 'lucide-react';
import { WOOD_MEDIA } from '../../utils/woodTextures';

/**
 * Unified symmetric editorial header plaque shared across Beranda Brankas,
 * Catatan Link, and Admin User Management with seamless theme-native wood grain.
 */
export default function PageHeader({
  title,
  description,
  count = null,
  countLabel = '',
  isRefreshing = false,
  rightSlot = null,
}) {
  return (
    <section className="hidden sm:block w-full rounded-2xl bg-[#FAF4EA] border border-[#DFD3C3] shadow-[0_2px_12px_-4px_rgba(31,20,13,0.08)] dark:bg-[#1A1512] dark:border-[#332B25] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] overflow-hidden relative">
      {/* Light Mode: Seamless Honey Oak Wood Plaque */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(95deg, rgba(248, 240, 228, 0.62) 0%, rgba(240, 226, 206, 0.44) 55%, rgba(226, 205, 178, 0.34) 100%), url(${WOOD_MEDIA.honeyOakBanner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* Dark Mode: Seamless Oiled Dark Walnut Plaque */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(95deg, rgba(22, 16, 12, 0.60) 0%, rgba(20, 14, 10, 0.46) 58%, rgba(16, 11, 8, 0.54) 100%), url(${WOOD_MEDIA.walnutSeamlessBanner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* Subtle top hairline sheen (Light: Copper -> transparent | Dark: Brass -> Steel Blue) */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[1.5px] z-10 pointer-events-none opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          background:
            'linear-gradient(90deg, rgba(155, 91, 34, 0.55) 0%, rgba(155, 91, 34, 0.18) 45%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[1.5px] z-10 pointer-events-none opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          background:
            'linear-gradient(90deg, rgba(226, 181, 116, 0.65) 0%, rgba(122, 167, 212, 0.35) 48%, transparent 100%)',
        }}
      />

      <div className="relative z-10 px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-stretch gap-3.5 min-w-0">
          <div
            aria-hidden="true"
            className="w-1 rounded-full bg-[#9B5B22] dark:bg-[#E2B574] shrink-0 self-stretch my-0.5"
          />
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1713] dark:text-[#F4F1EC] leading-tight">
              {title}
            </h1>
            {description && (
              <p className="text-sm text-[#4B3C30] dark:text-[#C4B9AE] mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {count !== null && (
            <span className="px-3 py-1.5 rounded-xl bg-[#FFFDF9]/85 border border-[#CEBA9F] text-xs font-medium text-[#5B4B3E] dark:bg-[#14110F]/82 dark:border-[#E2B574]/35 dark:text-[#C4B9AE] inline-flex items-center gap-1.5 shadow-xs">
              {isRefreshing && (
                <Loader2
                  className="w-3.5 h-3.5 animate-spin text-[#9B5B22] dark:text-[#E2B574]"
                  aria-label="Menyegarkan data"
                />
              )}
              <span className="font-mono font-semibold text-[#9B5B22] dark:text-[#E2B574]">
                {count}
              </span>
              <span>{countLabel}</span>
            </span>
          )}
          {rightSlot}
        </div>
      </div>
    </section>
  );
}
