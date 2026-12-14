import React from 'react';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { useChromeVariant } from '../../hooks/useChromeVariant';

const FOOTER_VARIANTS = {
  atelier: {
    footer: 'border-t border-[#DFD3C3] dark:border-[#332B25] bg-[#EFE8DC] dark:bg-[#171311]',
    kbd: 'rounded border border-[#DFD3C3] dark:border-[#332B25] bg-[#FFFDF9] dark:bg-[#201B18]',
    showTopTrim: true,
    showZenLine: false,
  },
  floating: {
    footer: 'border-t-[1.5px] border-[#C5AF91] dark:border-[#6E5137] bg-[#FFFDF9] dark:bg-[#1D130D]',
    kbd: 'rounded-full border border-[#C8B49A] dark:border-[#5A4332] bg-[#F7F2EA] dark:bg-[#261810]',
    showTopTrim: false,
    showZenLine: false,
  },
  swiss: {
    footer: 'border-t-2 border-[#1F140D] dark:border-[#5A4332] bg-[#F7F2EA] dark:bg-[#160E09]',
    kbd: 'rounded-none border border-[#1F140D]/40 dark:border-[#5A4332] bg-[#FFFDF9] dark:bg-[#21150E]',
    showTopTrim: false,
    showZenLine: false,
  },
  archival: {
    footer:
      'border-t-[3px] border-double border-[#B89D7D] dark:border-[#8C5A1E] bg-[#EFE6D8] dark:bg-[#1B120C]',
    kbd: 'rounded-md border border-[#C8B49A] dark:border-[#5A4332] bg-[#FFFDF9] dark:bg-[#261810]',
    showTopTrim: false,
    showZenLine: false,
  },
  zen: {
    footer: 'border-t border-[#E5D9C8] dark:border-[#3D281B] bg-[#FAF6F0] dark:bg-[#140C08]',
    kbd: 'rounded-[4px] border border-[#C8B49A] dark:border-[#432D1F] bg-transparent',
    showTopTrim: false,
    showZenLine: true,
  },
};

export default function AppFooter({ backdrops, onOpenShortcuts }) {
  const { variantId } = useChromeVariant();
  const style = FOOTER_VARIANTS[variantId] || FOOTER_VARIANTS.atelier;

  return (
    <footer
      data-chrome-variant={variantId}
      className={`relative overflow-hidden py-5 mb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mb-0 text-center text-xs text-[#5B4B3E] dark:text-[#C4B9AE] mt-auto ${style.footer}`}
    >
      {/* Panoramic Woodcraft Beam Backdrop matching Navbar & Sidebar (1-min synchronized rotation) */}
      <CrossFadeWoodLayer
        imageUrl={backdrops.chromeLight}
        overlayGradient="linear-gradient(90deg, rgba(247, 242, 234, 0.38) 0%, rgba(244, 237, 226, 0.28) 50%, rgba(247, 242, 234, 0.38) 100%)"
        className="z-0 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
      <CrossFadeWoodLayer
        imageUrl={backdrops.chromeDark}
        overlayGradient="linear-gradient(90deg, rgba(18, 13, 10, 0.56) 0%, rgba(16, 12, 9, 0.44) 50%, rgba(18, 13, 10, 0.56) 100%)"
        className="z-0 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      />
      {style.showTopTrim && (
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-[2px] opacity-80 dark:opacity-70 pointer-events-none z-10"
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

      <div className="relative z-10 max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2">
        <p className="font-medium text-[#5B4B3E] dark:text-[#C4B9AE]">
          Vaultra. Brankas Tautan dan Catatan Kayu.
        </p>
        <button
          type="button"
          onClick={onOpenShortcuts}
          className="hidden md:inline-flex items-center gap-1.5 text-[#5B4B3E] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] transition-colors duration-100 cursor-pointer rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
        >
          <span>Pintasan keyboard</span>
          <kbd className={`px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#5B4B3E] dark:text-[#C4B9AE] ${style.kbd}`}>
            ?
          </kbd>
        </button>
      </div>
    </footer>
  );
}
