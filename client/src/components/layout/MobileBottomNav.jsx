import React from 'react';
import { LayoutGrid, BookmarkPlus, Plus } from 'lucide-react';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';
import { useChromeVariant } from '../../hooks/useChromeVariant';

const MOBILE_NAV_VARIANTS = {
  atelier: {
    nav: 'border-t border-[#DFD3C3] dark:border-[#332B25] bg-[#F7F2EA] dark:bg-[#171311]',
    itemActive:
      'rounded-xl bg-[#E5D6C0] text-[#5C3410] border border-[#C5A47E]/85 dark:bg-[#27211C] dark:text-[#F4F1EC] dark:border-[#E2B574]/45',
    itemIdle:
      'rounded-xl text-[#5B4B3E] hover:bg-[#EFE8DC] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:bg-[#221D19] dark:hover:text-[#F4F1EC] border border-transparent',
    cta: 'rounded-2xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#171311] dark:border-[#F2D5A3]/70',
    showTopTrim: true,
    showZenLine: false,
  },
  floating: {
    nav: 'border-t-[1.5px] border-[#C5AF91] dark:border-[#6E5137] bg-[#FFFDF9] dark:bg-[#1D130D]',
    itemActive:
      'rounded-full bg-[#EFE6D8] text-[#1F140D] border border-[#C8B49A] dark:bg-[#E2B574]/16 dark:text-[#F5EDE0] dark:border-[#E2B574]/50',
    itemIdle:
      'rounded-full text-[#5A4332] hover:bg-[#F7F2EA] hover:text-[#1F140D] dark:text-[#BBA289] dark:hover:bg-[#261810] dark:hover:text-[#F5EDE0] border border-transparent',
    cta: 'rounded-full bg-[#1F140D] hover:bg-[#332116] text-[#F7F2EA] border border-[#1F140D] dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#160E09] dark:border-[#F0CC92]',
    showTopTrim: false,
    showZenLine: false,
  },
  swiss: {
    nav: 'border-t-2 border-[#1F140D] dark:border-[#5A4332] bg-[#F7F2EA] dark:bg-[#160E09]',
    itemActive:
      'rounded-none bg-[#8C5A1E] text-[#FFFDF9] border border-[#613C11] dark:bg-[#2B1C13] dark:text-[#F5EDE0] dark:border-[#E2B574]',
    itemIdle:
      'rounded-none text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#BBA289] dark:hover:bg-[#21150E] dark:hover:text-[#F5EDE0] border border-transparent',
    cta: 'rounded-none bg-[#8C5A1E] hover:bg-[#734816] text-[#FFFDF9] border border-[#613C11] dark:bg-[#8C5A1E] dark:hover:bg-[#A16A26] dark:text-[#FAF4EA] dark:border-[#E2B574]',
    showTopTrim: false,
    showZenLine: false,
  },
  archival: {
    nav: 'border-t-[3px] border-double border-[#B89D7D] dark:border-[#8C5A1E] bg-[#EFE6D8] dark:bg-[#1B120C]',
    itemActive:
      'rounded-lg bg-[#FFFDF9] text-[#1F140D] border border-[#C8B49A] shadow-[0_2px_0_#C8B49A] dark:bg-[#24170F] dark:text-[#F5EDE0] dark:border-[#E2B574]/60',
    itemIdle:
      'rounded-lg text-[#5A4332] hover:bg-[#F7F2EA]/75 hover:text-[#1F140D] dark:text-[#D6C3AE] dark:hover:bg-[#21150E] border border-transparent',
    cta: 'rounded-lg bg-[#8C5A1E] hover:bg-[#764B18] text-[#FFFDF9] border border-[#6B4314] shadow-[0_2px_0_#5C380F] dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#160E09] dark:border-[#F2D5A3]',
    showTopTrim: false,
    showZenLine: false,
  },
  zen: {
    nav: 'border-t border-[#E5D9C8] dark:border-[#3D281B] bg-[#FAF6F0] dark:bg-[#140C08]',
    itemActive:
      'rounded-[4px] bg-transparent text-[#1F140D] dark:text-[#F5EDE0] border-b-2 border-[#8C5A1E] dark:border-[#E2B574]',
    itemIdle:
      'rounded-[4px] text-[#6D533E] hover:text-[#1F140D] dark:text-[#BBA289] dark:hover:text-[#F5EDE0] border border-transparent',
    cta: 'rounded-[4px] bg-transparent hover:bg-[#8C5A1E] text-[#8C5A1E] hover:text-[#FFFDF9] border-[1.5px] border-[#8C5A1E] dark:text-[#E2B574] dark:border-[#E2B574] dark:hover:bg-[#E2B574] dark:hover:text-[#140C08]',
    showTopTrim: false,
    showZenLine: true,
  },
};

export default function MobileBottomNav({ currentView, onNavigateView, onMobileAdd }) {
  const { backdrops } = useWoodBackdrop();
  const { variantId } = useChromeVariant();
  const style = MOBILE_NAV_VARIANTS[variantId] || MOBILE_NAV_VARIANTS.atelier;

  return (
    <nav
      aria-label="Navigasi cepat seluler"
      data-chrome-variant={variantId}
      className={`md:hidden fixed bottom-0 inset-x-0 z-30 overflow-hidden [transform:translate3d(0,0,0)] [backface-visibility:hidden] shadow-[0_-4px_16px_rgba(30,23,19,0.06)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.48)] pb-[env(safe-area-inset-bottom)] ${style.nav}`}
    >
      <CrossFadeWoodLayer
        imageUrl={backdrops.chromeLight}
        overlayGradient="linear-gradient(90deg, rgba(247, 242, 234, 0.36) 0%, rgba(244, 237, 226, 0.26) 50%, rgba(247, 242, 234, 0.36) 100%)"
        className="z-0 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
      <CrossFadeWoodLayer
        imageUrl={backdrops.chromeDark}
        overlayGradient="linear-gradient(90deg, rgba(20, 15, 12, 0.36) 0%, rgba(18, 14, 11, 0.26) 50%, rgba(20, 15, 12, 0.36) 100%)"
        className="z-0 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
      {style.showTopTrim && (
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-[2px] opacity-85 dark:opacity-75 pointer-events-none z-10"
          style={{
            backgroundImage: `url(${WOOD_MEDIA.cedar})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}
      {style.showZenLine && (
        <div
          aria-hidden="true"
          className="absolute left-6 right-6 top-1 h-px pointer-events-none z-10 bg-gradient-to-r from-transparent via-[#8C5A1E]/45 dark:via-[#E2B574]/45 to-transparent"
        />
      )}
      <div className="relative z-10 px-3 py-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigateView('dashboard')}
          aria-current={currentView === 'dashboard' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'dashboard' ? style.itemActive : style.itemIdle
          }`}
        >
          <LayoutGrid
            className={`w-4 h-4 ${
              currentView === 'dashboard'
                ? variantId === 'swiss'
                  ? 'text-[#FFFDF9] dark:text-[#E2B574]'
                  : 'text-[#9B5B22] dark:text-[#E2B574]'
                : 'text-[#746457] dark:text-[#968B81]'
            }`}
          />
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={onMobileAdd}
          aria-label={
            currentView === 'quicklinks'
              ? 'Tambah catatan link baru'
              : 'Tambah tautan ke brankas'
          }
          title={
            currentView === 'quicklinks'
              ? 'Tambah catatan link baru'
              : 'Tambah tautan ke brankas'
          }
          className={`min-w-[56px] min-h-[48px] px-4 shadow-sm active:scale-95 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#F7F2EA] dark:focus-visible:ring-offset-[#171311] transition-[transform,background-color,box-shadow] duration-150 cursor-pointer touch-manipulation ${style.cta}`}
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('quicklinks')}
          aria-current={currentView === 'quicklinks' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'quicklinks' ? style.itemActive : style.itemIdle
          }`}
        >
          <BookmarkPlus
            className={`w-4 h-4 ${
              currentView === 'quicklinks'
                ? variantId === 'swiss'
                  ? 'text-[#FFFDF9] dark:text-[#E2B574]'
                  : 'text-[#9B5B22] dark:text-[#E2B574]'
                : 'text-[#746457] dark:text-[#968B81]'
            }`}
          />
          <span>Catatan Link</span>
        </button>
      </div>
    </nav>
  );
}
