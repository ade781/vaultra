import React, { useState, useEffect, useCallback } from 'react';
import {
  LogIn,
  LogOut,
  ShieldCheck,
  Users,
  Crown,
  RefreshCw,
  X,
  LayoutGrid,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import VaultraLogo from './VaultraLogo';
import { WOOD_MEDIA } from '../utils/woodTextures';
import * as api from '../services/api';

const NAV_ITEMS = [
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
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userError, setUserError] = useState(null);
  const [isUsersOpen, setIsUsersOpen] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setLoadingUsers(true);
      setUserError(null);
      const res = await api.getUsers();
      if (Array.isArray(res)) {
        const sorted = [...res].sort((a, b) => {
          if (a.role === 'admin' && b.role !== 'admin') return -1;
          if (a.role !== 'admin' && b.role === 'admin') return 1;
          return (a.name || a.username).localeCompare(b.name || b.username);
        });
        setUsersList(sorted);
      } else {
        setUsersList([]);
      }
    } catch (err) {
      console.error('Error fetching users for sidebar:', err);
      setUserError('Gagal memuat daftar pengguna');
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers, user]);

  useEffect(() => {
    if (!isOpenMobile) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onCloseMobile) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpenMobile, onCloseMobile]);

  const handleNavClick = (viewId) => {
    if (onNavigateView) {
      onNavigateView(viewId);
    }
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const handleLoginClick = () => {
    if (onCloseMobile) {
      onCloseMobile();
    }
    if (onNavigateLogin) {
      onNavigateLogin();
    }
  };

  const handleLogoutClick = () => {
    if (onCloseMobile) {
      onCloseMobile();
    }
    if (onLogout) {
      onLogout();
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-[#1F140D]/60 dark:bg-black/75 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Navigasi utama Vaultra"
        className={`fixed md:sticky top-0 left-0 z-40 h-[100dvh] w-72 bg-[#F7F2EA] dark:bg-[#1B110B] border-r border-[#DDD0BE] dark:border-[#432D1F] flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Top Section: Brand Header, Navigation & Collapsible Users Accordion */}
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header with Smoked Walnut Plank */}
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
                <VaultraLogo variant="icon" size={38} />
                <div>
                  <span className="font-display text-lg font-bold tracking-tight text-[#FAF4EA] block leading-none">
                    Vaultra
                  </span>
                  <span className="text-[11px] font-medium text-[#F3DEC0] tracking-wider uppercase block mt-1">
                    Woodcraft Vault
                  </span>
                </div>
              </div>

              {/* Explicit Mobile Close Button (44x44px minimum) */}
              <button
                type="button"
                onClick={onCloseMobile}
                className="min-w-[44px] min-h-[44px] md:hidden rounded-xl text-[#FAF4EA] hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574]"
                aria-label="Tutup navigasi"
              >
                <X className="w-5 h-5 stroke-[2.2]" />
              </button>
            </div>

            {/* Brass Hairline Inlay */}
            <div
              className="mt-3.5 h-[1.5px] w-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #E2B574 0%, rgba(226, 181, 116, 0.25) 70%, transparent 100%)',
              }}
            />
          </div>

          {/* Navigation Menu Section (Strictly 2 Destinations) */}
          <div className="px-3 pt-4 pb-3 shrink-0 border-b border-[#DDD0BE] dark:border-[#432D1F]">
            <span className="text-xs font-medium text-[#6D533E] dark:text-[#BBA289] px-2.5 block mb-2">
              Menu Brankas
            </span>
            <nav className="space-y-1.5" aria-label="Menu utama">
              {NAV_ITEMS.map((item) => {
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

          {/* Section: Collapsible Daftar Pengguna Accordion Header */}
          <div className="px-3 pt-3 pb-1.5 flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsUsersOpen((prev) => !prev)}
              aria-expanded={isUsersOpen}
              aria-controls="sidebar-users-panel"
              className="flex-1 min-h-[44px] px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-[#1F140D] dark:text-[#F5EDE0] hover:bg-[#EFE6D8] dark:hover:bg-[#2B1C13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Users className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
                <span className="text-xs font-semibold truncate">
                  Daftar Pengguna
                </span>
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] text-[#5A4332] dark:text-[#D6C3AE] font-mono">
                  {usersList.length}
                </span>
                {isUsersOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#5A4332] dark:text-[#D6C3AE]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#5A4332] dark:text-[#D6C3AE]" />
                )}
              </span>
            </button>

            {isUsersOpen && (
              <button
                type="button"
                onClick={fetchUsers}
                className="min-w-[44px] min-h-[44px] shrink-0 rounded-xl text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#2B1C13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation"
                title="Perbarui daftar pengguna"
                aria-label="Perbarui daftar pengguna"
              >
                <RefreshCw
                  className={`w-4 h-4 ${
                    loadingUsers ? 'animate-spin text-[#8C5A1E] dark:text-[#E2B574]' : ''
                  }`}
                />
              </button>
            )}
          </div>

          {/* Section: Daftar Pengguna Scrollable Panel (Rendered Only When Expanded) */}
          {isUsersOpen && (
            <div
              id="sidebar-users-panel"
              className="flex-1 overflow-y-auto px-3.5 py-1.5 space-y-2 min-h-0"
            >
              {loadingUsers && usersList.length === 0 ? (
                <div className="space-y-2 py-2">
                  <p className="text-xs font-medium text-[#5A4332] dark:text-[#D6C3AE] px-1">
                    Memuat daftar pengguna...
                  </p>
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      aria-hidden="true"
                      className="h-12 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] animate-pulse"
                    />
                  ))}
                </div>
              ) : userError ? (
                <div className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#9B2226]/30 dark:border-[#8C3B3F] text-center my-2 space-y-2">
                  <p className="text-xs text-[#9B2226] dark:text-[#F8B4B4] font-medium">
                    {userError}
                  </p>
                  <button
                    type="button"
                    onClick={fetchUsers}
                    className="min-h-[44px] px-3 rounded-lg text-xs font-semibold text-[#9B2226] dark:text-[#F8B4B4] underline hover:bg-[#9B2226]/10 dark:hover:bg-white/10 cursor-pointer transition-colors duration-100"
                  >
                    Coba lagi
                  </button>
                </div>
              ) : usersList.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#6D533E] dark:text-[#BBA289] my-4">
                  Belum ada data pengguna terdaftar.
                </div>
              ) : (
                usersList.map((u) => {
                  const isAdmin = u.role === 'admin';

                  if (isAdmin) {
                    return (
                      <div
                        key={u.id}
                        className="p-2.5 rounded-xl bg-[#26180F] dark:bg-[#2B1C13] border border-[#8C5A1E] dark:border-[#E2B574]/55 shadow-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="relative shrink-0">
                            <div className="w-8 h-8 rounded-lg bg-[#472D1C] dark:bg-[#3A2517] border border-[#E2B574] flex items-center justify-center font-bold text-xs text-[#FAF4EA] uppercase">
                              {u.username ? u.username.slice(0, 2) : 'AD'}
                            </div>
                            <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E2B574] text-[#160E09] flex items-center justify-center shadow-xs">
                              <Crown className="w-2.5 h-2.5 stroke-[2.5]" />
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5 mb-0.5">
                              <span className="text-xs font-bold text-[#FAF4EA] dark:text-[#F5EDE0] truncate block">
                                {u.name || u.username}
                              </span>
                              <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-[#E2B574] text-[#160E09]">
                                Admin
                              </span>
                            </div>
                            <span className="text-[11px] text-[#F3DEC0] dark:text-[#D6C3AE] font-mono truncate block">
                              @{u.username}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={u.id}
                      className="p-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE6D8]/70 dark:bg-[#21150E] dark:hover:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] transition-colors duration-100 flex items-center gap-2.5"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#EFE6D8] dark:bg-[#2B1C13] text-[#1F140D] dark:text-[#F5EDE0] flex items-center justify-center font-bold text-[11px] uppercase shrink-0 border border-[#DDD0BE] dark:border-[#432D1F]">
                        {u.username ? u.username.slice(0, 2) : 'US'}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] truncate block">
                            {u.name || u.username}
                          </span>
                          <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-[#EFE6D8] dark:bg-[#2B1C13] text-[#5A4332] dark:text-[#D6C3AE]">
                            User
                          </span>
                        </div>
                        <span className="text-[11px] text-[#5A4332] dark:text-[#BBA289] font-mono truncate block">
                          @{u.username}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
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
