import React from 'react';
import { Loader2 } from 'lucide-react';
import { WOOD_MEDIA } from '../../utils/woodTextures';

/**
 * Unified symmetric woodcraft header strip shared across Beranda Brankas,
 * Catatan Link, and Admin User Management so container geometry stays identical.
 */
export default function PageHeader({
  title,
  description,
  count = null,
  countLabel = '',
  isRefreshing = false,
  texture = WOOD_MEDIA.atelierBanner,
  rightSlot = null,
}) {
  return (
    <section
      className="hidden sm:block w-full rounded-2xl border border-[#8E7458]/60 dark:border-[#9E8264]/50 shadow-sm overflow-hidden relative"
      style={{
        backgroundImage: `linear-gradient(95deg, rgba(31, 20, 13, 0.92) 0%, rgba(38, 24, 15, 0.80) 60%, rgba(38, 24, 15, 0.45) 100%), url(${texture})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        aria-hidden="true"
        className="h-[2px] w-full pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, #E2B574 0%, rgba(226, 181, 116, 0.25) 65%, transparent 100%)',
        }}
      />

      <div className="px-6 py-5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAF4EA] leading-tight">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-[#F3DEC0]/90 mt-1 leading-relaxed">{description}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {count !== null && (
            <span className="px-3 py-1.5 rounded-xl bg-[#1F140D]/80 border border-[#E2B574]/40 text-xs font-medium text-[#F3DEC0] inline-flex items-center gap-1.5">
              {isRefreshing && (
                <Loader2
                  className="w-3.5 h-3.5 animate-spin text-[#E2B574]"
                  aria-label="Menyegarkan data"
                />
              )}
              <span className="font-mono font-semibold text-[#FAF4EA]">{count}</span>
              <span>{countLabel}</span>
            </span>
          )}
          {rightSlot}
        </div>
      </div>
    </section>
  );
}
