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
import { WOOD_MEDIA } from '../../utils/woodTextures';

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
          className="fixed inset-0 z-40 bg-[#1F140D]/60 dark:bg-black/75 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigasi utama Vaultra"
        className={`fixed md:sticky top-0 left-0 z-40 h-[100dvh] w-68 bg-[#F7F2EA] dark:bg-[#1B110B] border-r border-[#DDD0BE] dark:border-[#432D1F] flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div
            className="p-4 sm:p-5 border-b border-[#472D1C]/60 dark:border-[#432D1F] relative overflow-hidden shrink-0"
            style={{
              backgroundImage: `linear-gradient(rgba(38, 24, 15, 0.84), rgba(31, 20, 13, 0.92)), url(${WOOD_MEDIA.grainWalnut})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-3">
                <VaultraLogo variant="icon" size={36} />
                <div>
                  <span className="font-display text-lg font-bold tracking-tight text-[#FAF4EA] block leading-none">
                    Vaultra
                  </span>
                  <span className="text-[11px] font-medium text-[#F3DEC0] tracking-wider uppercase block mt-1">
                    Woodcraft Vault
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onCloseMobile}
                className="min-w-[44px] min-h-[44px] md:hidden rounded-xl text-[#FAF4EA] hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574]"
                aria-label="Tutup navigasi"
              >
                <X className="w-5 h-5 stroke-[2.2]" />
              </button>
            </div>

            <div
              className="mt-3.5 h-[1.5px] w-full rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, #E2B574 0%, rgba(226, 181, 116, 0.25) 70%, transparent 100%)',
              }}
            />
          </div>

          {/* Primary Navigation (Clean, zero duplicate user-list clutter) */}
          <div className="px-3 py-4 flex-1 overflow-y-auto">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D533E] dark:text-[#BBA289] px-3 block mb-2">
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
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
                      isActive
                        ? 'bg-[#26180F] text-[#FAF4EA] border border-[#8C5A1E] dark:bg-[#2B1C13] dark:text-[#F5EDE0] dark:border-[#E2B574]/60 shadow-xs'
                        : 'text-[#5A4332] hover:bg-[#EFE6D8] hover:text-[#1F140D] dark:text-[#D6C3AE] dark:hover:bg-[#2B1C13] dark:hover:text-[#F5EDE0] border border-transparent'
                    }`}
                  >
                    <IconComp
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? 'text-[#E2B574]'
                          : 'text-[#8C5A1E] dark:text-[#E2B574]/85'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Section: Active User Session / Login Button */}
        <div className="p-3.5 border-t border-[#DDD0BE] dark:border-[#432D1F] bg-[#EFE6D8] dark:bg-[#21150E] touch-manipulation shrink-0">
          {user ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F]">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
                    user.role === 'admin'
                      ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09]'
                      : 'bg-[#472D1C] text-[#FAF4EA] dark:bg-[#3A2517] dark:text-[#F5EDE0]'
                  }`}
                >
                  {user.username ? user.username.slice(0, 2) : 'US'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#1F140D] dark:text-[#F5EDE0] truncate block">
                      {user.name || user.username}
                    </span>
                    {user.role === 'admin' ? (
                      <Crown className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] text-[#5A4332] dark:text-[#D6C3AE] font-mono truncate block">
                    @{user.username}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogoutClick}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#1F140D] bg-[#FFFDF9] hover:bg-[#F7F2EA] border border-[#8E7458] dark:text-[#F5EDE0] dark:bg-[#2B1C13] dark:hover:bg-[#3A2517] dark:border-[#9E8264] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
              >
                <LogOut className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574]" />
                <span>Keluar Akun</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLoginClick}
              className="relative w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#26180F] dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] dark:text-[#160E09] overflow-hidden border border-[#E2B574]/60 dark:border-[#F3DEC0] shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#EFE6D8] dark:focus-visible:ring-offset-[#21150E]"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 dark:hidden bg-cover bg-center pointer-events-none"
                style={{
                  backgroundImage: `linear-gradient(rgba(38, 24, 15, 0.78), rgba(31, 20, 13, 0.90)), url(${WOOD_MEDIA.oak})`,
                }}
              />
              <LogIn className="relative z-10 w-4 h-4 stroke-[2.2] text-[#E2B574] dark:text-[#160E09]" />
              <span className="relative z-10">Masuk ke Akun</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
