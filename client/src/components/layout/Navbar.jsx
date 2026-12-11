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
import { WOOD_MEDIA } from '../../utils/woodTextures';

const VIEW_META = {
  dashboard: { title: 'Beranda Brankas', icon: LayoutGrid },
  quicklinks: { title: 'Catatan Link', icon: BookmarkPlus },
  admin: { title: 'Kelola Pengguna', icon: Users },
};

export default function Navbar({
  onOpenAddModal,
  onToggleSidebar,
  currentView = 'dashboard',
  theme = 'light',
  onToggleTheme,
  onOpenCommandPalette,
}) {
  const isDark = theme === 'dark';
  const meta = VIEW_META[currentView] || VIEW_META.dashboard;
  const SectionIcon = meta.icon;

  return (
    <header className="sticky top-0 z-30 overflow-hidden bg-[#F7F2EA] dark:bg-[#171311] border-b border-[#DFD3C3] dark:border-[#332B25]">
      {/* Panoramic Horizontal Woodcraft Beam Backdrop (Light & Dark) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-0 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(247, 242, 234, 0.36) 0%, rgba(244, 237, 226, 0.26) 50%, rgba(247, 242, 234, 0.36) 100%), url(${WOOD_MEDIA.navbarLight})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-0 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(20, 15, 12, 0.34) 0%, rgba(18, 14, 11, 0.24) 50%, rgba(20, 15, 12, 0.34) 100%), url(${WOOD_MEDIA.navbarDark})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2">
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
            <div className="w-8 h-8 rounded-lg bg-[#EFE8DC] dark:bg-[#221D19] border border-[#DFD3C3] dark:border-[#332B25] flex items-center justify-center shrink-0">
              <SectionIcon className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
            </div>
            <span className="font-display text-sm lg:text-base font-bold tracking-tight text-[#1E1713] dark:text-[#F4F1EC] truncate">
              {meta.title}
            </span>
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
              className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#EFE8DC] hover:bg-[#E4D9C8] border border-[#C5B49F] text-[#5B4B3E] hover:text-[#1E1713] dark:bg-[#221D19] dark:hover:bg-[#29231F] dark:border-[#332B25] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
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
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#EFE8DC] hover:bg-[#E4D9C8] border border-[#C5B49F] text-[#5B4B3E] hover:text-[#1E1713] dark:bg-[#221D19] dark:hover:bg-[#29231F] dark:border-[#332B25] dark:text-[#E2B574] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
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
              className="hidden md:inline-flex min-w-[44px] min-h-[44px] items-center justify-center gap-1.5 px-3.5 lg:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#171311] dark:border-[#F2D5A3]/70 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#F7F2EA] dark:focus-visible:ring-offset-[#171311]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="whitespace-nowrap">Tambah Tautan</span>
            </button>
          )}
        </div>
      </div>

      {/* Refined 2px Wood-Joinery Bottom Trim */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-[2px] opacity-85 dark:opacity-75 pointer-events-none"
        style={{
          backgroundImage: `url(${WOOD_MEDIA.cedar})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    </header>
  );
}
