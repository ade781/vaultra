import React, { useEffect } from 'react';
import {
  LogIn,
  LogOut,
  ShieldCheck,
  Users,
  Crown,
  X,
  LayoutGrid,
  BookmarkPlus,
  Settings,
} from 'lucide-react';
import VaultraLogo from '../ui/VaultraLogo';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';
import { useChromeVariant } from '../../hooks/useChromeVariant';

const BASE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Beranda Brankas', roman: 'I.', kbd: 'G B', icon: LayoutGrid },
  { id: 'quicklinks', label: 'Catatan Link', roman: 'II.', kbd: 'G C', icon: BookmarkPlus },
];

const SIDEBAR_VARIANT_STYLES = {
  atelier: {
    aside:
      'bg-[#EFE8DC] dark:bg-[#171311] border-r border-[#DFD3C3] dark:border-[#332B25]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-xl bg-[#E5D6C0] text-[#5C3410] border border-[#C5A47E]/85 dark:bg-[#27211C] dark:text-[#F4F1EC] dark:border-[#E2B574]/45 shadow-xs',
    navItemIdle:
      'rounded-xl text-[#5B4B3E] hover:bg-[#E5DBCC] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:bg-[#221D19] dark:hover:text-[#F4F1EC] border border-transparent',
    footerBox: 'rounded-xl',
  },
  floating: {
    aside: 'bg-transparent border-r-0 p-2.5',
    innerShell:
      'relative overflow-hidden flex flex-col justify-between h-full w-full rounded-2xl bg-[#FFFDF9] dark:bg-[#1C120C] border-[1.5px] border-[#C8B49A] dark:border-[#5A4332] shadow-[4px_4px_0_#D8C7B0] dark:shadow-[0_20px_40px_rgba(0,0,0,0.55)]',
    navItemActive:
      'rounded-xl bg-[#EFE6D8] text-[#1F140D] border border-[#C8B49A] dark:bg-[#E2B574]/16 dark:text-[#F5EDE0] dark:border-[#E2B574]/50',
    navItemIdle:
      'rounded-xl text-[#5A4332] hover:bg-[#F7F2EA] hover:text-[#1F140D] dark:text-[#BBA289] dark:hover:bg-[#261810] dark:hover:text-[#F5EDE0] border border-transparent',
    footerBox: 'rounded-xl',
  },
  swiss: {
    aside:
      'bg-[#F7F2EA] dark:bg-[#160E09] border-r-2 border-[#1F140D] dark:border-[#5A4332]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-none bg-[#8C5A1E] text-[#FFFDF9] border border-[#613C11] dark:bg-[#2B1C13] dark:text-[#F5EDE0] dark:border-[#E2B574]',
    navItemIdle:
      'rounded-none text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#BBA289] dark:hover:bg-[#21150E] dark:hover:text-[#F5EDE0] border border-transparent border-b-[#DDD0BE] dark:border-b-[#2E1E14]',
    footerBox: 'rounded-none',
  },
  archival: {
    aside:
      'bg-[#EFE6D8] dark:bg-[#170F0A] border-r-[3px] border-double border-[#B89D7D] dark:border-[#8C5A1E]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-lg bg-[#FFFDF9] text-[#1F140D] border-b-2 border-[#8C5A1E] dark:bg-[#24170F] dark:text-[#F5EDE0] dark:border-[#E2B574] shadow-xs',
    navItemIdle:
      'rounded-lg text-[#5A4332] hover:bg-[#F7F2EA]/75 hover:text-[#1F140D] dark:text-[#D6C3AE] dark:hover:bg-[#21150E] border-b border-dashed border-[#C8B49A]/80 dark:border-[#3A2619]',
    footerBox: 'rounded-lg',
  },
  zen: {
    aside:
      'bg-[#FBF8F3] dark:bg-[#140C08] border-r-[5px] border-[#D9C3A3] dark:border-[#3D281B]',
    innerShell: 'flex flex-col justify-between h-full w-full',
    navItemActive:
      'rounded-[4px] bg-transparent text-[#1F140D] dark:text-[#F5EDE0] border-b border-[#8C5A1E] dark:border-[#E2B574]',
    navItemIdle:
      'rounded-[4px] text-[#6D533E] hover:text-[#1F140D] dark:text-[#BBA289] dark:hover:text-[#F5EDE0] border-b border-[#EAE0D1] dark:border-[#2B1C13]',
    footerBox: 'rounded-md',
  },
};

export default function Sidebar({
  user,
  currentView = 'dashboard',
  onNavigateView,
  onNavigateLogin,
  onLogout,
  onOpenAccountSettings,
  isOpenMobile,
  onCloseMobile,
}) {
  const { backdrops } = useWoodBackdrop();
  const { variantId } = useChromeVariant();
  const style = SIDEBAR_VARIANT_STYLES[variantId] || SIDEBAR_VARIANT_STYLES.atelier;

  useEffect(() => {
    if (!isOpenMobile) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onCloseMobile) onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpenMobile, onCloseMobile]);

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin
    ? [...BASE_NAV_ITEMS, { id: 'admin', label: 'Kelola Pengguna', roman: 'III.', kbd: 'ADM', icon: Users }]
    : BASE_NAV_ITEMS;

  const handleNavClick = (viewId) => {
    onNavigateView?.(viewId);
    onCloseMobile?.();
  };

  const handleLoginClick = () => {
    onCloseMobile?.();
    onNavigateLogin?.();
  };

  const handleLogoutClick = () => {
    onCloseMobile?.();
    onLogout?.();
  };

  const handleAccountSettingsClick = () => {
    onCloseMobile?.();
    onOpenAccountSettings?.();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-[#1E1713]/50 dark:bg-black/75 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigasi utama Vaultra"
        data-chrome-variant={variantId}
        className={`fixed md:sticky top-0 left-0 z-40 h-[100dvh] w-68 overflow-hidden flex flex-col transition-transform duration-200 ease-in-out ${style.aside} ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className={`relative ${style.innerShell}`}>
          {/* Portrait Vertical Woodcraft Rail Backdrop (Light & Dark, 1-min synchronized rotation) */}
          <CrossFadeWoodLayer
            imageUrl={backdrops.sidebarLight}
            overlayGradient="linear-gradient(180deg, rgba(244, 237, 226, 0.42) 0%, rgba(236, 227, 212, 0.52) 100%)"
            className="z-0 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          <CrossFadeWoodLayer
            imageUrl={backdrops.sidebarDark}
            overlayGradient="linear-gradient(180deg, rgba(20, 15, 12, 0.40) 0%, rgba(16, 12, 10, 0.58) 100%)"
            className="z-0 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />

          {/* Floating Monolith Inner Hairline Brass Frame (Dark Mode only) */}
          {variantId === 'floating' && (
            <div
              aria-hidden="true"
              className="hidden dark:block absolute inset-2.5 rounded-xl border border-[#E2B574]/18 pointer-events-none z-20"
            />
          )}

          <div className="relative z-10 flex flex-col min-h-0 flex-1">
            {/* Brand Header */}
            <div className="relative overflow-hidden p-4 sm:p-5 bg-[#EFE8DC]/90 dark:bg-[#171311]/90 border-b border-[#DFD3C3] dark:border-[#332B25] shrink-0">
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  backgroundImage: `linear-gradient(135deg, rgba(247, 238, 224, 0.56), rgba(232, 214, 188, 0.42)), url(${WOOD_MEDIA.honeyOakBanner})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  backgroundImage: `linear-gradient(135deg, rgba(24, 17, 12, 0.58), rgba(16, 11, 8, 0.72)), url(${WOOD_MEDIA.walnutSeamlessBanner})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <VaultraLogo variant="icon" size={36} />
                  <div>
                    <span className="font-display text-lg font-bold tracking-tight text-[#1E1713] dark:text-[#F4F1EC] block leading-none">
                      Vaultra
                    </span>
                    <span className="text-[11px] font-semibold text-[#7A4616] dark:text-[#E2B574] tracking-wider uppercase block mt-1">
                      Woodcraft Vault
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="min-w-[44px] min-h-[44px] md:hidden rounded-xl text-[#4B3C30] hover:bg-[#FFFDF9]/55 hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:bg-[#29231F]/80 dark:hover:text-[#F4F1EC] flex items-center justify-center cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
                  aria-label="Tutup navigasi"
                >
                  <X className="w-5 h-5 stroke-[2.2]" />
                </button>
              </div>

              <div
                aria-hidden="true"
                className="relative z-10 mt-3.5 h-[1.5px] w-full rounded-full bg-gradient-to-r from-[#9B5B22]/65 via-[#9B5B22]/22 to-transparent dark:from-[#E2B574]/70 dark:via-[#7AA7D4]/28 dark:to-transparent"
              />
            </div>

            {/* Primary Navigation */}
            <div className="px-3 py-4 flex-1 overflow-y-auto">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B5B4D] dark:text-[#968B81] px-3 block mb-2.5">
                Ruang Kerja
              </span>
              <nav className="space-y-1.5" aria-label="Menu utama">
                {navItems.map((item) => {
                  const IconComp = item.icon;
                  const isActive = currentView === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full min-h-[44px] flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
                        isActive ? style.navItemActive : style.navItemIdle
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {variantId === 'archival' ? (
                          <span
                            className={`font-mono text-[11px] shrink-0 ${
                              isActive
                                ? 'text-[#8C5A1E] dark:text-[#E2B574]'
                                : 'text-[#8E7458] dark:text-[#8E7458]'
                            }`}
                          >
                            {item.roman}
                          </span>
                        ) : variantId === 'zen' ? (
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isActive ? 'bg-[#8C5A1E] dark:bg-[#E2B574]' : 'bg-transparent'
                            }`}
                          />
                        ) : (
                          <IconComp
                            className={`w-4 h-4 shrink-0 ${
                              isActive
                                ? variantId === 'swiss'
                                  ? 'text-[#FFFDF9] dark:text-[#E2B574]'
                                  : 'text-[#9B5B22] dark:text-[#E2B574]'
                                : 'text-[#746457] dark:text-[#968B81]'
                            }`}
                          />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>

                      {variantId === 'swiss' && (
                        <kbd
                          className={`font-mono text-[10px] px-1.5 py-0.5 shrink-0 ${
                            isActive
                              ? 'bg-[#1F140D]/20 text-[#FFFDF9] dark:bg-[#140C08] dark:text-[#E2B574]'
                              : 'bg-[#EFE6D8] text-[#6D533E] dark:bg-[#140C08] dark:text-[#8E7458]'
                          }`}
                        >
                          {item.kbd}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Bottom Section: Compact Unified User Row / Login Button */}
          <div className="relative z-10 p-3 border-t border-[#DFD3C3]/85 dark:border-[#332B25]/85 bg-[#EFE8DC]/60 dark:bg-[#14100E]/70 touch-manipulation shrink-0">
            {user ? (
              <div
                className={`flex items-center gap-1.5 p-2 bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD3C3] dark:border-[#332B25] ${style.footerBox}`}
              >
                {onOpenAccountSettings ? (
                  <button
                    type="button"
                    onClick={handleAccountSettingsClick}
                    title="Buka Pengaturan Akun & Backup"
                    className="flex items-center gap-2.5 min-w-0 flex-1 min-h-[44px] px-1 rounded-lg text-left hover:bg-[#F3ECE2] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                        user.role === 'admin'
                          ? 'bg-[#EADBC8] text-[#6E3E14] dark:bg-[#2F251B] dark:text-[#E2B574]'
                          : 'bg-[#E5EEF6] text-[#335A82] dark:bg-[#1D2835] dark:text-[#7AA7D4]'
                      }`}
                    >
                      {user.username ? user.username.slice(0, 2) : 'US'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#1E1713] dark:text-[#F4F1EC] truncate block">
                          {user.name || user.username}
                        </span>
                        {user.role === 'admin' ? (
                          <Crown className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#3B648C] dark:text-[#7AA7D4] shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-[#746457] dark:text-[#968B81] font-mono truncate block">
                        @{user.username}
                      </span>
                    </div>
                  </button>
                ) : (
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 px-1">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                        user.role === 'admin'
                          ? 'bg-[#EADBC8] text-[#6E3E14] dark:bg-[#2F251B] dark:text-[#E2B574]'
                          : 'bg-[#E5EEF6] text-[#335A82] dark:bg-[#1D2835] dark:text-[#7AA7D4]'
                      }`}
                    >
                      {user.username ? user.username.slice(0, 2) : 'US'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[#1E1713] dark:text-[#F4F1EC] truncate block">
                          {user.name || user.username}
                        </span>
                        {user.role === 'admin' ? (
                          <Crown className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#3B648C] dark:text-[#7AA7D4] shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-[#746457] dark:text-[#968B81] font-mono truncate block">
                        @{user.username}
                      </span>
                    </div>
                  </div>
                )}

                {onOpenAccountSettings && (
                  <button
                    type="button"
                    onClick={handleAccountSettingsClick}
                    title="Pengaturan Akun & Backup"
                    aria-label="Pengaturan Akun dan Backup"
                    className="min-w-[38px] min-h-[38px] shrink-0 rounded-lg flex items-center justify-center text-[#746457] hover:bg-[#EFE8DC] hover:text-[#9B5B22] dark:text-[#968B81] dark:hover:bg-[#29231F] dark:hover:text-[#E2B574] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLogoutClick}
                  title="Keluar Akun"
                  aria-label="Keluar Akun"
                  className="min-w-[38px] min-h-[38px] shrink-0 rounded-lg flex items-center justify-center text-[#746457] hover:bg-[#F8EAE6] hover:text-[#9B2226] dark:text-[#968B81] dark:hover:bg-[#381E1C] dark:hover:text-[#E59A84] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleLoginClick}
                className={`w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#171311] dark:border-[#F2D5A3]/70 shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#EFE8DC] dark:focus-visible:ring-offset-[#171311] ${style.footerBox}`}
              >
                <LogIn className="w-4 h-4 stroke-[2.2]" />
                <span>Masuk ke Akun</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
