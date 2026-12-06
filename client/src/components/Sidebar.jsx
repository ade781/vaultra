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

  const handleNavClick = (viewId) => {
    if (onNavigateView) {
      onNavigateView(viewId);
    }
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-[#1F140D]/60 md:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Navigasi utama Vaultra"
        className={`fixed md:sticky top-0 left-0 z-40 h-[100dvh] w-72 bg-[#F7F2EA] border-r border-[#DDD0BE] flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Top Section: Brand Header, Navigation & Users */}
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header with Smoked Walnut Plank */}
          <div
            className="p-4 sm:p-5 border-b border-[#472D1C]/60 relative overflow-hidden shrink-0"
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
                className="min-w-[44px] min-h-[44px] md:hidden rounded-xl text-[#FAF4EA] hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors duration-100 focus-visible:outline-[#E2B574]"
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
          <div className="px-3 pt-4 pb-3 shrink-0 border-b border-[#DDD0BE]">
            <span className="text-[11px] font-semibold text-[#6D533E] uppercase tracking-wider px-2.5 block mb-2">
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
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-100 cursor-pointer touch-manipulation ${
                      isActive
                        ? 'bg-[#26180F] text-[#FAF4EA] border border-[#8C5A1E] shadow-xs focus-visible:outline-[#E2B574]'
                        : 'text-[#5A4332] hover:bg-[#EFE6D8] hover:text-[#1F140D] border border-transparent'
                    }`}
                  >
                    <IconComp
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#E2B574]' : 'text-[#8C5A1E]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Section: Daftar Pengguna Header */}
          <div className="px-4 pt-3 pb-1.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#8C5A1E]" />
              <h3 className="text-xs font-bold text-[#1F140D] uppercase tracking-wider">
                Daftar Pengguna
              </h3>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EFE6D8] border border-[#DDD0BE] text-[#5A4332] font-mono">
                {usersList.length}
              </span>
              <button
                type="button"
                onClick={fetchUsers}
                className="min-w-[44px] min-h-[44px] rounded-xl text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation"
                title="Perbarui daftar pengguna"
                aria-label="Perbarui daftar pengguna"
              >
                <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin text-[#8C5A1E]' : ''}`} />
              </button>
            </div>
          </div>

          {/* Section: Daftar Pengguna Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-3.5 py-1.5 space-y-2 min-h-0">
            {loadingUsers && usersList.length === 0 ? (
              <div className="space-y-2 py-2">
                <p className="text-xs font-medium text-[#5A4332] px-1">
                  Memuat daftar pengguna...
                </p>
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    aria-hidden="true"
                    className="h-12 rounded-xl bg-[#EFE6D8] border border-[#DDD0BE]"
                  />
                ))}
              </div>
            ) : userError ? (
              <div className="p-3 rounded-xl bg-[#FDF2F2] border border-[#9B2226]/30 text-center my-2 space-y-2">
                <p className="text-xs text-[#9B2226] font-medium">{userError}</p>
                <button
                  type="button"
                  onClick={fetchUsers}
                  className="min-h-[44px] px-3 rounded-lg text-xs font-semibold text-[#9B2226] underline hover:bg-[#9B2226]/10 cursor-pointer transition-colors duration-100"
                >
                  Coba lagi
                </button>
              </div>
            ) : usersList.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#6D533E] my-4">
                Belum ada data pengguna terdaftar.
              </div>
            ) : (
              usersList.map((u) => {
                const isAdmin = u.role === 'admin';

                if (isAdmin) {
                  return (
                    <div
                      key={u.id}
                      className="p-2.5 rounded-xl bg-[#26180F] border border-[#8C5A1E] shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="relative shrink-0">
                          <div className="w-8 h-8 rounded-lg bg-[#472D1C] border border-[#E2B574] flex items-center justify-center font-bold text-xs text-[#FAF4EA] uppercase">
                            {u.username ? u.username.slice(0, 2) : 'AD'}
                          </div>
                          <div className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E2B574] text-[#1F140D] flex items-center justify-center shadow-xs">
                            <Crown className="w-2.5 h-2.5 stroke-[2.5]" />
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5 mb-0.5">
                            <span className="text-xs font-bold text-[#FAF4EA] truncate block">
                              {u.name || u.username}
                            </span>
                            <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-[#E2B574] text-[#1F140D]">
                              Admin
                            </span>
                          </div>
                          <span className="text-[11px] text-[#F3DEC0] font-mono truncate block">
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
                    className="p-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE6D8]/70 border border-[#DDD0BE] transition-colors duration-100 flex items-center gap-2.5"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#EFE6D8] text-[#1F140D] flex items-center justify-center font-bold text-[11px] uppercase shrink-0 border border-[#DDD0BE]">
                      {u.username ? u.username.slice(0, 2) : 'US'}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-[#1F140D] truncate block">
                          {u.name || u.username}
                        </span>
                        <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded bg-[#EFE6D8] text-[#5A4332]">
                          User
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5A4332] font-mono truncate block">
                        @{u.username}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom Section: Active User Session / Login Button */}
        <div className="p-3.5 border-t border-[#DDD0BE] bg-[#EFE6D8] touch-manipulation shrink-0">
          {user ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#FFFDF9] border border-[#DDD0BE]">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase text-[#FAF4EA] shrink-0 ${
                    user.role === 'admin' ? 'bg-[#26180F]' : 'bg-[#472D1C]'
                  }`}
                >
                  {user.username ? user.username.slice(0, 2) : 'US'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#1F140D] truncate block">
                      {user.name || user.username}
                    </span>
                    {user.role === 'admin' ? (
                      <Crown className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] text-[#5A4332] font-mono truncate block">
                    @{user.username}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#1F140D] bg-[#FFFDF9] hover:bg-[#F7F2EA] border border-[#8E7458] transition-colors duration-100 cursor-pointer touch-manipulation"
              >
                <LogOut className="w-4 h-4 text-[#8C5A1E]" />
                <span>Keluar Akun</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onNavigateLogin}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] overflow-hidden border border-[#E2B574]/60 shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow] duration-150 cursor-pointer touch-manipulation focus-visible:outline-[#E2B574]"
              style={{
                backgroundImage: `linear-gradient(rgba(38, 24, 15, 0.78), rgba(31, 20, 13, 0.90)), url(${WOOD_MEDIA.oak})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              <LogIn className="w-4 h-4 stroke-[2.2] text-[#E2B574]" />
              <span>Masuk ke Akun</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
