import React from 'react';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';
import { WOOD_MEDIA } from '../../utils/woodTextures';

export default function AppFooter({ backdrops, onOpenShortcuts }) {
  return (
    <footer className="relative overflow-hidden border-t border-[#DFD3C3] dark:border-[#332B25] bg-[#EFE8DC] dark:bg-[#171311] py-5 mb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mb-0 text-center text-xs text-[#5B4B3E] dark:text-[#C4B9AE] mt-auto">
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
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[2px] opacity-80 dark:opacity-70 pointer-events-none z-10"
        style={{
          backgroundImage: `url(${WOOD_MEDIA.cedar})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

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
          <kbd className="px-1.5 py-0.5 rounded border border-[#DFD3C3] dark:border-[#332B25] bg-[#FFFDF9] dark:bg-[#201B18] font-mono text-[11px] font-semibold text-[#5B4B3E] dark:text-[#C4B9AE]">
            ?
          </kbd>
        </button>
      </div>
    </footer>
  );
}
