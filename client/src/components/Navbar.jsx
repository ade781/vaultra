import React, { useState, useEffect } from 'react';
import {
  Plus,
  Menu,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  LayoutGrid,
  BookmarkPlus,
} from 'lucide-react';
import VaultraLogo from './VaultraLogo';
import { WOOD_MEDIA } from '../utils/woodTextures';
import { isSoundMuted, toggleSoundMute } from '../utils/soundHelper';

export default function Navbar({
  onOpenAddModal,
  onToggleSidebar,
  totalItems = 0,
  currentView = 'dashboard',
  theme = 'light',
  onToggleTheme,
}) {
  const [isMuted, setIsMuted] = useState(() => isSoundMuted());

  useEffect(() => {
    const handleMuteChange = (e) => {
      if (e.detail && typeof e.detail.muted === 'boolean') {
        setIsMuted(e.detail.muted);
      } else {
        setIsMuted(isSoundMuted());
      }
    };
    window.addEventListener('vaultra:sound-mute-changed', handleMuteChange);
    return () => window.removeEventListener('vaultra:sound-mute-changed', handleMuteChange);
  }, []);

  const handleToggleSound = () => {
    const nextMuted = toggleSoundMute();
    setIsMuted(nextMuted);
  };

  const isDark = theme === 'dark';
  const isQuickLinks = currentView === 'quicklinks';
  const SectionIcon = isQuickLinks ? BookmarkPlus : LayoutGrid;
  const sectionTitle = isQuickLinks ? 'Catatan Link' : 'Beranda Brankas';
  const sectionCaption = isQuickLinks
    ? 'Tautan cepat & catatan harian'
    : 'Penyimpanan tautan pribadi';

  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9] dark:bg-[#21150E] border-b border-[#DDD0BE] dark:border-[#432D1F] shadow-xs">
      {/* Subtle Cedar Wood Bottom Accent Strip (position: sticky acts as containing block) */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-1 opacity-85 dark:opacity-65 pointer-events-none"
        style={{
          backgroundImage: `url(${WOOD_MEDIA.cedar})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Left: Mobile Sidebar Toggle + Contextual Brand / Section Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="min-w-[44px] min-h-[44px] -ml-1.5 rounded-xl text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#2B1C13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] md:hidden flex items-center justify-center cursor-pointer transition-colors duration-100 touch-manipulation shrink-0"
            aria-label="Buka menu navigasi"
          >
            <Menu className="w-5 h-5 stroke-[2.2]" />
          </button>

          {/* Mobile Contextual Brand */}
          <div className="flex md:hidden items-center gap-2 min-w-0">
            <VaultraLogo variant="icon" size={32} />
            <span className="font-display text-base font-bold tracking-tight text-[#1F140D] dark:text-[#F5EDE0] truncate">
              Vaultra
            </span>
          </div>

          {/* Desktop Active Section Context (Zero Duplicate Nav Links) */}
          <div className="hidden md:flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] flex items-center justify-center shrink-0">
              <SectionIcon className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574]" />
            </div>
            <div className="min-w-0">
              <span className="font-display text-sm lg:text-base font-bold tracking-tight text-[#1F140D] dark:text-[#F5EDE0] block leading-tight truncate">
                {sectionTitle}
              </span>
              <span className="hidden lg:block text-[11px] font-medium text-[#6D533E] dark:text-[#BBA289] leading-tight truncate">
                {sectionCaption}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Theme Toggle, Sound Toggle, Link Counter & Add Link Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-pressed={isDark}
              title={isDark ? 'Mode Kertas Hangat' : 'Mode Walnut Gelap'}
              aria-label={isDark ? 'Beralih ke Mode Kertas Hangat' : 'Beralih ke Mode Walnut Gelap'}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#EFE6D8] hover:bg-[#DDD0BE]/80 text-[#5A4332] hover:text-[#1F140D] border border-[#8E7458]/70 dark:bg-[#2B1C13] dark:hover:bg-[#3A2517] dark:text-[#E2B574] dark:hover:text-[#F5EDE0] dark:border-[#9E8264]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-[#E2B574]" />
              ) : (
                <Moon className="w-4 h-4 text-[#8C5A1E]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={!isMuted}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#EFE6D8] hover:bg-[#DDD0BE]/80 text-[#5A4332] hover:text-[#1F140D] border border-[#8E7458]/70 dark:bg-[#2B1C13] dark:hover:bg-[#3A2517] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:border-[#9E8264]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
            title={
              isMuted
                ? 'Efek suara nonaktif (Klik untuk aktifkan)'
                : 'Efek suara aktif (Klik untuk bisukan)'
            }
            aria-label={isMuted ? 'Aktifkan efek suara' : 'Bisukan efek suara'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#5A4332] dark:text-[#BBA289]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574]" />
            )}
          </button>

          <div
            className="hidden sm:flex items-center min-h-[44px] px-2.5 lg:px-3 py-2 rounded-xl bg-[#EFE6D8] border border-[#DDD0BE] text-xs font-medium text-[#5A4332] dark:bg-[#2B1C13] dark:border-[#432D1F] dark:text-[#D6C3AE]"
            title={`${totalItems} Tautan tersimpan`}
          >
            <span className="font-mono font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
              {totalItems}
            </span>
            <span className="hidden lg:inline ml-1.5">Tautan</span>
          </div>

          <button
            type="button"
            onClick={onOpenAddModal}
            aria-label="Tambah tautan ke brankas"
            className="relative min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 lg:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#26180F] dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] dark:text-[#160E09] overflow-hidden border border-[#E2B574]/60 dark:border-[#F3DEC0] shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FFFDF9] dark:focus-visible:ring-offset-[#21150E]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 dark:hidden bg-cover bg-center pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(rgba(38, 24, 15, 0.78), rgba(31, 20, 13, 0.90)), url(${WOOD_MEDIA.grainWalnut})`,
              }}
            />
            <Plus className="relative z-10 w-4 h-4 stroke-[2.5] text-[#E2B574] dark:text-[#160E09]" />
            <span className="relative z-10 hidden sm:inline whitespace-nowrap">
              Tambah Tautan
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
