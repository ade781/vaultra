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
} from 'lucide-react';
import VaultraLogo from '../ui/VaultraLogo';

const BASE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Beranda Brankas', icon: LayoutGrid },
  { id: 'quicklinks', label: 'Catatan Link', icon: BookmarkPlus },
];

export default function Sidebar({
  user,
  currentView = 'dashboard',
  onNavigateView,
  onNavigateLogin,
  onLogout,
  isOpenMobile,
  onCloseMobile,
}) {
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
    ? [...BASE_NAV_ITEMS, { id: 'admin', label: 'Kelola Pengguna', icon: Users }]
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
        className={`fixed md:sticky top-0 left-0 z-40 h-[100dvh] w-68 bg-[#EFE9DF] dark:bg-[#15171B] border-r border-[#DFD5C6] dark:border-[#2A2E37] flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header (Light-Native & Obsidian-Native) */}
          <div className="p-4 sm:p-5 bg-[#EFE9DF] dark:bg-[#15171B] border-b border-[#DFD5C6] dark:border-[#2A2E37] shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <VaultraLogo variant="icon" size={36} />
                <div>
                  <span className="font-display text-lg font-bold tracking-tight text-[#1E1713] dark:text-[#F4F1EC] block leading-none">
                    Vaultra
                  </span>
                  <span className="text-[11px] font-medium text-[#8A5522] dark:text-[#E2B574]/90 tracking-wider uppercase block mt-1">
                    Woodcraft Vault
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onCloseMobile}
                className="min-w-[44px] min-h-[44px] md:hidden rounded-xl text-[#5B4D42] hover:bg-[#E7DFD2] hover:text-[#1E1713] dark:text-[#B8B3AA] dark:hover:bg-[#1E2129] dark:hover:text-[#F4F1EC] flex items-center justify-center cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
                aria-label="Tutup navigasi"
              >
                <X className="w-5 h-5 stroke-[2.2]" />
              </button>
            </div>

            <div
              aria-hidden="true"
              className="mt-3.5 h-[1.5px] w-full rounded-full bg-gradient-to-r from-[#9B5B22]/60 via-[#9B5B22]/20 to-transparent dark:from-[#E2B574]/65 dark:via-[#7AA7D4]/25 dark:to-transparent"
            />
          </div>

          {/* Primary Navigation (Clean, zero duplicate user-list clutter) */}
          <div className="px-3 py-4 flex-1 overflow-y-auto">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#746457] dark:text-[#8C8984] px-3 block mb-2">
              Ruang Kerja
            </span>
            <nav className="space-y-1" aria-label="Menu utama">
              {navItems.map((item) => {
                const IconComp = item.icon;
                const isActive = currentView === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
                      isActive
                        ? 'bg-[#E6D8C5] text-[#5C3410] border border-[#C9A882]/80 dark:bg-[#21252E] dark:text-[#F4F1EC] dark:border-[#E2B574]/45 shadow-xs'
                        : 'text-[#5B4D42] hover:bg-[#E7DFD2] hover:text-[#1E1713] dark:text-[#A9A6A0] dark:hover:bg-[#1E2129] dark:hover:text-[#F4F1EC] border border-transparent'
                    }`}
                  >
                    <IconComp
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? 'text-[#9B5B22] dark:text-[#E2B574]'
                          : 'text-[#746457] dark:text-[#8C8984]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Section: Compact Unified User Row / Login Button */}
        <div className="p-3 border-t border-[#DFD5C6] dark:border-[#2A2E37] bg-[#EFE9DF] dark:bg-[#15171B] touch-manipulation shrink-0">
          {user ? (
            <div className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FAF6EF] dark:bg-[#1B1E24] border border-[#DFD5C6] dark:border-[#2A2E37]">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                  user.role === 'admin'
                    ? 'bg-[#EADBC8] text-[#6E3E14] dark:bg-[#2B241A] dark:text-[#E2B574]'
                    : 'bg-[#E5EEF6] text-[#335A82] dark:bg-[#1D2836] dark:text-[#7AA7D4]'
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
                <span className="text-[11px] text-[#746457] dark:text-[#8C8984] font-mono truncate block">
                  @{user.username}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogoutClick}
                title="Keluar Akun"
                aria-label="Keluar Akun"
                className="min-w-[44px] min-h-[44px] md:min-w-[40px] md:min-h-[40px] shrink-0 rounded-lg flex items-center justify-center text-[#746457] hover:bg-[#F8EAE6] hover:text-[#9B2226] dark:text-[#8C8984] dark:hover:bg-[#341A1C] dark:hover:text-[#F29B9B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLoginClick}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#121316] dark:border-[#F2D5A3]/70 shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#EFE9DF] dark:focus-visible:ring-offset-[#15171B]"
            >
              <LogIn className="w-4 h-4 stroke-[2.2]" />
              <span>Masuk ke Akun</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
