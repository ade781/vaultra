import React, { useEffect } from 'react';
import { Users, X, LayoutGrid, BookmarkPlus } from 'lucide-react';
import VaultraLogo from '../ui/VaultraLogo';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';
import { useChromeVariant } from '../../hooks/useChromeVariant';
import { SIDEBAR_VARIANT_STYLES } from './variants/sidebarVariants';
import SidebarUserFooter from './variants/SidebarUserFooter';

const BASE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Beranda Brankas', roman: 'I.', kbd: 'G B', icon: LayoutGrid },
  { id: 'quicklinks', label: 'Catatan Link', roman: 'II.', kbd: 'G C', icon: BookmarkPlus },
];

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

  const navItems =
    user?.role === 'admin'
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

          {style.showFloatingBrassFrame && (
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
                        {style.navIndicator === 'roman' ? (
                          <span
                            className={`font-mono text-[11px] shrink-0 ${
                              isActive ? style.activeIconClass : 'text-[#8E7458] dark:text-[#8E7458]'
                            }`}
                          >
                            {item.roman}
                          </span>
                        ) : style.navIndicator === 'dot' ? (
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isActive ? 'bg-[#8C5A1E] dark:bg-[#E2B574]' : 'bg-transparent'
                            }`}
                          />
                        ) : (
                          <IconComp
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? style.activeIconClass : 'text-[#746457] dark:text-[#968B81]'
                            }`}
                          />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>

                      {style.showShortcutKbd && (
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

          <SidebarUserFooter
            user={user}
            footerBoxClass={style.footerBox}
            onOpenAccountSettings={onOpenAccountSettings ? handleAccountSettingsClick : null}
            onLogin={handleLoginClick}
            onLogout={handleLogoutClick}
          />
        </div>
      </aside>
    </>
  );
}
