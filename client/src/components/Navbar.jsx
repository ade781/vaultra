import React, { useState, useEffect } from 'react';
import {
  Plus,
  Menu,
  Shield,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import VaultraLogo from './VaultraLogo';
import { WOOD_MEDIA } from '../utils/woodTextures';
import { isSoundMuted, toggleSoundMute } from '../utils/soundHelper';

const TOP_NAV_LINKS = [
  { id: 'dashboard', label: 'Beranda' },
  { id: 'quicklinks', label: 'Catatan Link' },
];

export default function Navbar({
  onOpenAddModal,
  onToggleSidebar,
  totalItems = 0,
  isPrivacyMode = false,
  onTogglePrivacyMode,
  currentView = 'dashboard',
  onNavigateView,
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

  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9] border-b border-[#DDD0BE] shadow-xs">
      {/* Subtle Cedar Wood Bottom Accent Strip (position: sticky acts as containing block) */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-1 opacity-85 pointer-events-none"
        style={{
          backgroundImage: `url(${WOOD_MEDIA.cedar})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Left: Mobile Sidebar Toggle & Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="min-w-[44px] min-h-[44px] -ml-1.5 rounded-xl text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] md:hidden flex items-center justify-center cursor-pointer transition-colors duration-100 touch-manipulation"
            aria-label="Buka menu navigasi"
          >
            <Menu className="w-5 h-5 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateView && onNavigateView('dashboard')}
            className="min-h-[44px] flex items-center gap-2.5 rounded-xl px-1 cursor-pointer text-left"
          >
            <VaultraLogo variant="icon" size={36} />
            <div className="hidden sm:block">
              <span className="font-display text-base font-bold tracking-tight text-[#1F140D] block leading-tight">
                Vaultra
              </span>
              <span className="text-[10px] font-semibold text-[#6D533E] tracking-wider uppercase block">
                Woodcraft Vault
              </span>
            </div>
          </button>
        </div>

        {/* Center: Desktop Navigation Pills (2 Destinations) */}
        {onNavigateView && (
          <nav
            aria-label="Navigasi halaman"
            className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#EFE6D8] border border-[#DDD0BE]"
          >
            {TOP_NAV_LINKS.map((link) => {
              const isActive = currentView === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onNavigateView(link.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-100 cursor-pointer ${
                    isActive
                      ? 'bg-[#26180F] text-[#FAF4EA] shadow-xs focus-visible:outline-[#E2B574]'
                      : 'text-[#5A4332] hover:text-[#1F140D] hover:bg-[#FFFDF9]/80'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Right: Sound Toggle, Privacy Shield, Item Counter & Add Button */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={!isMuted}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#EFE6D8] hover:bg-[#DDD0BE]/80 text-[#5A4332] hover:text-[#1F140D] border border-[#8E7458]/70 transition-colors duration-100 cursor-pointer touch-manipulation"
            title={
              isMuted
                ? 'Efek suara nonaktif (Klik untuk aktifkan)'
                : 'Efek suara aktif (Klik untuk bisukan)'
            }
            aria-label={isMuted ? 'Aktifkan efek suara' : 'Bisukan efek suara'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#5A4332]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#8C5A1E]" />
            )}
          </button>

          {onTogglePrivacyMode && (
            <button
              type="button"
              onClick={onTogglePrivacyMode}
              aria-pressed={isPrivacyMode}
              className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-semibold border transition-colors duration-100 cursor-pointer touch-manipulation ${
                isPrivacyMode
                  ? 'bg-[#26180F] text-[#FAF4EA] border-[#8C5A1E] focus-visible:outline-[#E2B574]'
                  : 'bg-[#EFE6D8] hover:bg-[#DDD0BE]/80 text-[#1F140D] border-[#8E7458]/70'
              }`}
              title={
                isPrivacyMode
                  ? 'Privacy Shield Aktif (Sensor nomor kartu dan data rahasia)'
                  : 'Aktifkan Privacy Shield'
              }
              aria-label={
                isPrivacyMode
                  ? 'Nonaktifkan Privacy Shield'
                  : 'Aktifkan Privacy Shield'
              }
            >
              {isPrivacyMode ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#E2B574] stroke-[2.2]" />
                  <span className="hidden sm:inline">Shield Aktif</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 text-[#8C5A1E]" />
                  <span className="hidden sm:inline">Privasi</span>
                </>
              )}
            </button>
          )}

          <div className="hidden lg:flex items-center px-3 py-2 rounded-xl bg-[#EFE6D8] border border-[#DDD0BE] text-xs font-medium text-[#5A4332]">
            <span className="font-mono font-semibold text-[#1F140D] mr-1.5">
              {totalItems}
            </span>
            <span>Kompartemen</span>
          </div>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] overflow-hidden border border-[#E2B574]/60 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow] duration-150 cursor-pointer touch-manipulation focus-visible:outline-[#E2B574]"
            style={{
              backgroundImage: `linear-gradient(rgba(38, 24, 15, 0.78), rgba(31, 20, 13, 0.90)), url(${WOOD_MEDIA.grainWalnut})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <Plus className="w-4 h-4 stroke-[2.5] text-[#E2B574]" />
            <span className="whitespace-nowrap">Tambah Item</span>
          </button>
        </div>
      </div>
    </header>
  );
}
