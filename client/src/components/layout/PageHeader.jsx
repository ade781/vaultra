import React from 'react';
import { Loader2 } from 'lucide-react';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { useChromeVariant } from '../../hooks/useChromeVariant';

function WoodPlaqueLayers() {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(95deg, rgba(248, 240, 228, 0.66) 0%, rgba(240, 226, 206, 0.50) 55%, rgba(226, 205, 178, 0.38) 100%), url(${WOOD_MEDIA.honeyOakBanner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(95deg, rgba(22, 16, 12, 0.64) 0%, rgba(20, 14, 10, 0.50) 58%, rgba(16, 11, 8, 0.58) 100%), url(${WOOD_MEDIA.walnutSeamlessBanner})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    </>
  );
}

/**
 * Unified editorial header plaque shared across Beranda Brankas, Catatan Link,
 * and Admin User Management — rotating across 5 paired architectural editions
 * every 5 server minutes via useChromeVariant().
 */
export default function PageHeader({
  title,
  description,
  count = null,
  countLabel = '',
  isRefreshing = false,
  rightSlot = null,
}) {
  const { variantId } = useChromeVariant();

  // Variant 1: Floating / Bento Split Header
  if (variantId === 'floating') {
    return (
      <section
        data-chrome-variant="floating"
        className="hidden sm:grid w-full grid-cols-[1fr_auto] gap-3.5 items-stretch"
      >
        <div className="relative overflow-hidden rounded-2xl bg-[#FFFDF9] border-[1.5px] border-[#D8C7B0] dark:bg-[#1B120C] dark:border-[#4D3525] px-6 py-5 shadow-[0_3px_0_#DDD0BE] dark:shadow-[0_8px_20px_-6px_rgba(0,0,0,0.48)]">
          <WoodPlaqueLayers />
          <div className="relative z-10">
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

        {(count !== null || rightSlot) && (
          <div className="rounded-2xl bg-[#EFE6D8] border-[1.5px] border-[#C8B49A] dark:bg-[#23160F] dark:border-[#5A4332] px-5 py-4 flex flex-col justify-center items-end gap-1.5 min-w-[168px]">
            {count !== null && (
              <>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6D533E] dark:text-[#BBA289] inline-flex items-center gap-1.5">
                  {isRefreshing && (
                    <Loader2
                      className="w-3 h-3 animate-spin text-[#9B5B22] dark:text-[#E2B574]"
                      aria-label="Menyegarkan data"
                    />
                  )}
                  {countLabel || 'Ringkasan'}
                </span>
                <span className="font-display text-2xl font-bold text-[#8C5A1E] dark:text-[#E2B574] leading-none">
                  {String(count).padStart(2, '0')}
                </span>
              </>
            )}
            {rightSlot}
          </div>
        )}
      </section>
    );
  }

  // Variant 2: Swiss Architectural (Stepped Crown Ribbon / Editorial Broadsheet)
  if (variantId === 'swiss') {
    return (
      <section
        data-chrome-variant="swiss"
        className="hidden sm:block w-full overflow-hidden rounded-xl bg-[#FFFDF9] border-t-2 border-b-[3px] border-x border-[#1F140D]/80 dark:bg-[#1A110B] dark:border-[#5A4332] relative"
      >
        <WoodPlaqueLayers />
        <div className="relative z-10 px-6 py-2 bg-[#EFE6D8]/90 dark:bg-[#2B1C13]/92 border-b border-[#C8B49A] dark:border-[#E2B574]/55 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-[#5A4332] dark:text-[#E2B574]">
          <span>VAULTRA // RUANG KERJA</span>
          {count !== null && (
            <span className="inline-flex items-center gap-1.5">
              {isRefreshing && <Loader2 className="w-3 h-3 animate-spin" aria-label="Menyegarkan data" />}
              {count} {countLabel}
            </span>
          )}
        </div>
        <div className="relative z-10 px-6 py-4 flex items-center justify-between gap-4">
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
          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </div>
      </section>
    );
  }

  // Variant 3: Archival Ledger (Engraved Museum Plate in Dark | Manila Folder-Tab in Light)
  if (variantId === 'archival') {
    return (
      <div data-chrome-variant="archival" className="hidden sm:block w-full">
        <div className="inline-flex items-center gap-2 px-4 py-1 rounded-t-xl ml-4 bg-[#EFE6D8] border border-b-0 border-[#C8B49A] text-[#8C5A1E] dark:bg-[#2B1C13] dark:border-[#8C5A1E] dark:text-[#E2B574] font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
          <span>ARSIP VAULTRA</span>
          {count !== null && <span>· {count} {countLabel}</span>}
        </div>
        <section className="w-full rounded-2xl rounded-tl-none bg-[#FFFDF9] border-[1.5px] border-[#C8B49A] shadow-[0_4px_0_#DDD0BE] dark:bg-[#170F0A] dark:border-[#8C5A1E] dark:shadow-[0_10px_24px_-6px_rgba(0,0,0,0.5)] overflow-hidden relative">
          <WoodPlaqueLayers />
          <div
            aria-hidden="true"
            className="hidden dark:block absolute inset-2 rounded-xl border border-[#E2B574]/22 pointer-events-none z-10"
          />
          <div className="relative z-10 px-6 py-5 flex items-center justify-between gap-4">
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
            <div className="flex items-center gap-2 shrink-0">
              {isRefreshing && (
                <Loader2
                  className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]"
                  aria-label="Menyegarkan data"
                />
              )}
              {rightSlot}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Variant 4: Zen Kumiko & Hinoki Seal Header
  if (variantId === 'zen') {
    return (
      <section
        data-chrome-variant="zen"
        className="hidden sm:block w-full rounded-xl bg-[#FBF8F3] border border-[#E5D9C8] dark:bg-[#140C08] dark:border-[#3D281B] overflow-hidden relative"
      >
        <WoodPlaqueLayers />
        <div className="relative z-10 px-7 py-5 flex items-center justify-between gap-5">
          <div className="min-w-0">
            <div aria-hidden="true" className="w-10 h-[2px] bg-[#8C5A1E] dark:bg-[#E2B574] mb-2.5" />
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1713] dark:text-[#F4F1EC] leading-tight">
              {title}
            </h1>
            {description && (
              <p className="text-sm text-[#5A4332] dark:text-[#BBA289] mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {count !== null && (
              <div className="min-w-[60px] px-3 py-2 rounded-lg border-[1.5px] border-[#8C5A1E] dark:border-[#E2B574] bg-[#FFFDF9]/80 dark:bg-[#160E09]/80 flex flex-col items-center justify-center text-[#8C5A1E] dark:text-[#E2B574] font-mono">
                <span className="text-lg font-bold leading-none inline-flex items-center gap-1">
                  {isRefreshing && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-label="Menyegarkan data" />}
                  {String(count).padStart(2, '0')}
                </span>
                <span className="text-[9px] uppercase tracking-[0.12em] mt-1 opacity-85">
                  {countLabel ? countLabel.split(' ')[0] : 'Arsip'}
                </span>
              </div>
            )}
            {rightSlot}
          </div>
        </div>
      </section>
    );
  }

  // Variant 0 (Default): Atelier Classic Plaque
  return (
    <section
      data-chrome-variant="atelier"
      className="hidden sm:block w-full rounded-2xl bg-[#FAF4EA] border border-[#DFD3C3] shadow-[0_2px_12px_-4px_rgba(31,20,13,0.08)] dark:bg-[#1A1512] dark:border-[#332B25] dark:shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] overflow-hidden relative"
    >
      <WoodPlaqueLayers />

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
