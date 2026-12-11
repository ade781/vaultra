import React from 'react';
import {
  Plus,
  Menu,
  Sun,
  Moon,
  LayoutGrid,
  BookmarkPlus,
  Users,
  Search,
} from 'lucide-react';
import VaultraLogo from '../ui/VaultraLogo';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';
import { useChromeVariant } from '../../hooks/useChromeVariant';

const VIEW_META = {
  dashboard: { title: 'Beranda Brankas', code: '01', icon: LayoutGrid },
  quicklinks: { title: 'Catatan Link', code: '02', icon: BookmarkPlus },
  admin: { title: 'Kelola Pengguna', code: '03', icon: Users },
};

const NAVBAR_VARIANT_STYLES = {
  atelier: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#F7F2EA] dark:bg-[#171311] border-b border-[#DFD3C3] dark:border-[#332B25]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-lg bg-[#EFE8DC] dark:bg-[#221D19] border border-[#DFD3C3] dark:border-[#332B25] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-xl bg-[#EFE8DC] hover:bg-[#E4D9C8] border border-[#C5B49F] text-[#5B4B3E] hover:text-[#1E1713] dark:bg-[#221D19] dark:hover:bg-[#29231F] dark:border-[#332B25] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC]',
    ctaBtn:
      'rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#171311] dark:border-[#F2D5A3]/70 shadow-sm',
    showBottomTrim: true,
    showDoubleRule: false,
    showZenLine: false,
  },
  floating: {
    wrapper: 'sticky top-0 z-30 px-2.5 sm:px-5 pt-2',
    header:
      'relative overflow-hidden max-w-6xl mx-auto rounded-2xl bg-[#FFFDF9] dark:bg-[#1D130D] border-[1.5px] border-[#C5AF91] dark:border-[#6E5137] shadow-[0_3px_0_#C8B49A,0_10px_24px_rgba(31,20,13,0.08)] dark:shadow-[inset_0_1px_0_rgba(226,181,116,0.32),0_14px_30px_rgba(0,0,0,0.48)]',
    inner: 'px-3 sm:px-5 h-14 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-full bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#C8B49A] dark:border-[#6E5137] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-full bg-[#F7F2EA] hover:bg-[#EFE6D8] border border-[#C8B49A] text-[#5A4332] hover:text-[#1F140D] dark:bg-[#261810] dark:hover:bg-[#312016] dark:border-[#5A4332] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0]',
    ctaBtn:
      'rounded-full bg-[#1F140D] hover:bg-[#332116] text-[#F7F2EA] border border-[#1F140D] dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#160E09] dark:border-[#F0CC92]',
    showBottomTrim: false,
    showDoubleRule: false,
    showZenLine: false,
  },
  swiss: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#F7F2EA] dark:bg-[#160E09] border-b-2 border-[#1F140D] dark:border-[#5A4332]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-none bg-[#FFFDF9] dark:bg-[#21150E] border border-[#1F140D]/40 dark:border-[#8E7458]/60 flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-none bg-[#FFFDF9] hover:bg-[#EFE6D8] border border-[#1F140D]/35 text-[#1F140D] dark:bg-[#21150E] dark:hover:bg-[#2B1C13] dark:border-[#5A4332] dark:text-[#F5EDE0]',
    ctaBtn:
      'rounded-none bg-[#8C5A1E] hover:bg-[#734816] text-[#FFFDF9] border border-[#613C11] dark:bg-[#8C5A1E] dark:hover:bg-[#A16A26] dark:text-[#FAF4EA] dark:border-[#E2B574] font-mono uppercase tracking-wider text-xs',
    showBottomTrim: false,
    showDoubleRule: false,
    showZenLine: false,
  },
  archival: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#EFE6D8] dark:bg-[#1B120C] border-b-[3px] border-double border-[#B89D7D] dark:border-[#8C5A1E]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-md bg-[#FFFDF9] dark:bg-[#2B1C13] border border-[#C8B49A] dark:border-[#E2B574]/60 shadow-[0_2px_0_#C8B49A] dark:shadow-[0_2px_0_#0D0704] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-lg bg-[#FFFDF9] hover:bg-[#F7F2EA] border border-[#C8B49A] shadow-[0_2px_0_#C8B49A] active:translate-y-[1px] text-[#1F140D] dark:bg-[#261810] dark:hover:bg-[#312016] dark:border-[#5A4332] dark:shadow-[0_2px_0_#0D0704] dark:text-[#E2B574]',
    ctaBtn:
      'rounded-lg bg-[#8C5A1E] hover:bg-[#764B18] text-[#FFFDF9] border border-[#6B4314] shadow-[0_2px_0_#5C380F] dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#160E09] dark:border-[#F2D5A3]',
    showBottomTrim: false,
    showDoubleRule: true,
    showZenLine: false,
  },
  zen: {
    wrapper: 'sticky top-0 z-30',
    header:
      'relative overflow-hidden bg-[#FAF6F0] dark:bg-[#140C08] border-b border-[#E5D9C8] dark:border-[#3D281B]',
    inner: 'max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2',
    iconBox:
      'w-8 h-8 rounded-[4px] bg-transparent border-[1.5px] border-[#8C5A1E] dark:border-[#E2B574] flex items-center justify-center shrink-0',
    actionBtn:
      'rounded-[4px] bg-transparent hover:bg-[#EFE6D8]/70 border border-[#C8B49A] text-[#5A4332] hover:text-[#1F140D] dark:hover:bg-[#24170F] dark:border-[#432D1F] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0]',
    ctaBtn:
      'rounded-[4px] bg-transparent hover:bg-[#8C5A1E] text-[#8C5A1E] hover:text-[#FFFDF9] border-[1.5px] border-[#8C5A1E] dark:text-[#E2B574] dark:border-[#E2B574] dark:hover:bg-[#E2B574] dark:hover:text-[#140C08]',
    showBottomTrim: false,
    showDoubleRule: false,
    showZenLine: true,
  },
};

export default function Navbar({
  onOpenAddModal,
  onToggleSidebar,
  currentView = 'dashboard',
  theme = 'light',
  onToggleTheme,
  onOpenCommandPalette,
}) {
  const { backdrops } = useWoodBackdrop();
  const { variantId } = useChromeVariant();
  const style = NAVBAR_VARIANT_STYLES[variantId] || NAVBAR_VARIANT_STYLES.atelier;
  const isDark = theme === 'dark';
  const meta = VIEW_META[currentView] || VIEW_META.dashboard;
  const SectionIcon = meta.icon;

  return (
    <div className={style.wrapper} data-chrome-variant={variantId}>
      <header className={style.header}>
        {/* Panoramic Horizontal Woodcraft Beam Backdrop (Light & Dark, 1-min synchronized rotation) */}
        <CrossFadeWoodLayer
          imageUrl={backdrops.chromeLight}
          overlayGradient="linear-gradient(90deg, rgba(247, 242, 234, 0.42) 0%, rgba(244, 237, 226, 0.30) 50%, rgba(247, 242, 234, 0.42) 100%)"
          className="z-0 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />
        <CrossFadeWoodLayer
          imageUrl={backdrops.chromeDark}
          overlayGradient="linear-gradient(90deg, rgba(20, 15, 12, 0.40) 0%, rgba(18, 14, 11, 0.28) 50%, rgba(20, 15, 12, 0.40) 100%)"
          className="z-0 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />

        <div className={`relative z-10 ${style.inner}`}>
          {/* Left: Mobile Drawer Toggle + Clean Active Page Context */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              className="min-w-[44px] min-h-[44px] -ml-1.5 rounded-xl text-[#5B4B3E] hover:text-[#1E1713] hover:bg-[#EAE1D3] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#221D19] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] md:hidden flex items-center justify-center cursor-pointer transition-colors duration-100 touch-manipulation shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="flex md:hidden items-center gap-2 min-w-0">
              <VaultraLogo variant="icon" size={32} className="shrink-0" />
              <div className="min-w-0">
                <span className="font-display text-sm font-bold tracking-tight text-[#1E1713] dark:text-[#F4F1EC] block leading-tight truncate">
                  Vaultra
                </span>
                <span className="text-[11px] font-medium text-[#746457] dark:text-[#968B81] block leading-tight truncate">
                  {meta.title}
                </span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2.5 min-w-0">
              <div className={style.iconBox}>
                <SectionIcon className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
              </div>
              {variantId === 'swiss' || variantId === 'archival' ? (
                <span className="font-mono text-[11px] font-semibold text-[#8C5A1E] dark:text-[#E2B574] tracking-wider">
                  {meta.code} /
                </span>
              ) : null}
              <span className="font-display text-sm lg:text-base font-bold tracking-tight text-[#1E1713] dark:text-[#F4F1EC] truncate">
                {meta.title}
              </span>
              {variantId === 'zen' && (
                <span className="hidden lg:inline-block font-mono text-[10px] uppercase tracking-[0.16em] text-[#746457] dark:text-[#968B81] pl-2 border-l border-[#D4C4AE] dark:border-[#432D1F]">
                  Vaultra Atelier
                </span>
              )}
            </div>
          </div>

          {/* Right: Command Palette, Theme Toggle & Contextual Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Pencarian dan aksi cepat (Ctrl+K)"
                aria-label="Buka Command Palette"
                className={`min-w-[44px] min-h-[44px] px-2.5 sm:px-3 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${style.actionBtn}`}
              >
                <Search className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md border border-[#D4C5B1] dark:border-[#463B33] bg-[#FFFDF9] dark:bg-[#14110F] font-mono text-[11px] font-semibold text-[#5B4B3E] dark:text-[#C4B9AE]">
                  Ctrl K
                </kbd>
              </button>
            )}

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-pressed={isDark}
                title={isDark ? 'Mode Linen Hangat' : 'Mode Kayu Gelap'}
                aria-label={isDark ? 'Beralih ke Mode Linen Hangat' : 'Beralih ke Mode Kayu Gelap'}
                className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${style.actionBtn}`}
              >
                <span className="relative w-4 h-4 block">
                  <Sun
                    aria-hidden="true"
                    className={`w-4 h-4 text-[#E2B574] absolute inset-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isDark ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-75'
                    }`}
                  />
                  <Moon
                    aria-hidden="true"
                    className={`w-4 h-4 text-[#5B4B3E] absolute inset-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isDark ? 'opacity-0 rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'
                    }`}
                  />
                </span>
              </button>
            )}

            {currentView === 'dashboard' && (
              <button
                type="button"
                onClick={onOpenAddModal}
                aria-label="Tambah tautan ke brankas"
                className={`hidden md:inline-flex min-w-[44px] min-h-[44px] items-center justify-center gap-1.5 px-3.5 lg:px-4 py-2 text-xs sm:text-sm font-semibold hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color,color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#F7F2EA] dark:focus-visible:ring-offset-[#171311] ${style.ctaBtn}`}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span className="whitespace-nowrap">Tambah Tautan</span>
              </button>
            )}
          </div>
        </div>

        {/* Variant-specific decorative bottom accents */}
        {style.showBottomTrim && (
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[2px] opacity-85 dark:opacity-75 pointer-events-none"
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
            className="absolute left-6 right-6 bottom-1 h-px pointer-events-none bg-gradient-to-r from-transparent via-[#8C5A1E]/45 dark:via-[#E2B574]/45 to-transparent"
          />
        )}
      </header>
    </div>
  );
}
