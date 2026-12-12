import React from 'react';
import { LogIn, LogOut, ShieldCheck, Crown, Settings } from 'lucide-react';

function UserIdentity({ user }) {
  const isAdmin = user.role === 'admin';
  return (
    <>
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0 ${
          isAdmin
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
          {isAdmin ? (
            <Crown className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5 text-[#3B648C] dark:text-[#7AA7D4] shrink-0" />
          )}
        </div>
        <span className="text-[11px] text-[#746457] dark:text-[#968B81] font-mono truncate block">
          @{user.username}
        </span>
      </div>
    </>
  );
}

export default function SidebarUserFooter({
  user,
  footerBoxClass,
  onOpenAccountSettings,
  onLogin,
  onLogout,
}) {
  return (
    <div className="relative z-10 p-3 border-t border-[#DFD3C3]/85 dark:border-[#332B25]/85 bg-[#EFE8DC]/60 dark:bg-[#14100E]/70 touch-manipulation shrink-0">
      {user ? (
        <div
          className={`flex items-center gap-1.5 p-2 bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD3C3] dark:border-[#332B25] ${footerBoxClass}`}
        >
          {onOpenAccountSettings ? (
            <button
              type="button"
              onClick={onOpenAccountSettings}
              title="Buka Pengaturan Akun & Backup"
              className="flex items-center gap-2.5 min-w-0 flex-1 min-h-[44px] px-1 rounded-lg text-left hover:bg-[#F3ECE2] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
            >
              <UserIdentity user={user} />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0 flex-1 px-1">
              <UserIdentity user={user} />
            </div>
          )}

          {onOpenAccountSettings && (
            <button
              type="button"
              onClick={onOpenAccountSettings}
              title="Pengaturan Akun & Backup"
              aria-label="Pengaturan Akun dan Backup"
              className="min-w-[38px] min-h-[38px] shrink-0 rounded-lg flex items-center justify-center text-[#746457] hover:bg-[#EFE8DC] hover:text-[#9B5B22] dark:text-[#968B81] dark:hover:bg-[#29231F] dark:hover:text-[#E2B574] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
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
          onClick={onLogin}
          className={`w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#171311] dark:border-[#F2D5A3]/70 shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#EFE8DC] dark:focus-visible:ring-offset-[#171311] ${footerBoxClass}`}
        >
          <LogIn className="w-4 h-4 stroke-[2.2]" />
          <span>Masuk ke Akun</span>
        </button>
      )}
    </div>
  );
}
