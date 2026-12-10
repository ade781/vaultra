import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Unified symmetric editorial header panel shared across Beranda Brankas,
 * Catatan Link, and Admin User Management so container geometry stays identical.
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
    <section className="hidden sm:block w-full rounded-2xl bg-[#FAF6EF] border border-[#DFD5C6] shadow-[0_2px_10px_-4px_rgba(31,20,13,0.06)] dark:bg-[#181B21] dark:border-[#2A2E37] dark:shadow-sm overflow-hidden relative">
      {/* Subtle top hairline sheen (Dark Mode: Brass + Steel Blue dual accent) */}
      <div
        aria-hidden="true"
        className="hidden dark:block h-[2px] w-full pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(226, 181, 116, 0.55) 0%, rgba(122, 167, 212, 0.32) 45%, transparent 100%)',
        }}
      />

      <div className="px-6 py-5 flex items-center justify-between gap-4">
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
              <p className="text-sm text-[#5B4D42] dark:text-[#B8B3AA] mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {count !== null && (
            <span className="px-3 py-1.5 rounded-xl bg-[#EFE9DF] border border-[#D8CBB8] text-xs font-medium text-[#5B4D42] dark:bg-[#121418] dark:border-[#2E333E] dark:text-[#B8B3AA] inline-flex items-center gap-1.5">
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
