import React from 'react';
import { LayoutGrid, BookmarkPlus, Plus } from 'lucide-react';

export default function MobileBottomNav({ currentView, onNavigateView, onMobileAdd }) {
  return (
    <nav
      aria-label="Navigasi cepat seluler"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F7F3EC] dark:bg-[#15171B] border-t border-[#DFD5C6] dark:border-[#2A2E37] shadow-[0_-4px_16px_rgba(30,23,19,0.06)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="px-3 py-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigateView('dashboard')}
          aria-current={currentView === 'dashboard' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'dashboard'
              ? 'bg-[#E9DCCB] text-[#663A12] border border-[#C9A882]/80 dark:bg-[#21252E] dark:text-[#F4F1EC] dark:border-[#E2B574]/45'
              : 'text-[#5B4D42] hover:bg-[#EFE9DF] hover:text-[#1E1713] dark:text-[#A9A6A0] dark:hover:bg-[#1E2129] dark:hover:text-[#F4F1EC] border border-transparent'
          }`}
        >
          <LayoutGrid
            className={`w-4 h-4 ${
              currentView === 'dashboard'
                ? 'text-[#9B5B22] dark:text-[#E2B574]'
                : 'text-[#746457] dark:text-[#8C8984]'
            }`}
          />
          <span>Beranda</span>
        </button>

        <button
          type="button"
          onClick={onMobileAdd}
          aria-label={
            currentView === 'quicklinks'
              ? 'Tambah catatan link baru'
              : 'Tambah tautan ke brankas'
          }
          title={
            currentView === 'quicklinks'
              ? 'Tambah catatan link baru'
              : 'Tambah tautan ke brankas'
          }
          className="min-w-[56px] min-h-[48px] px-4 rounded-2xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#121316] dark:border-[#F2D5A3]/70 shadow-sm active:scale-95 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#F7F3EC] dark:focus-visible:ring-offset-[#15171B] transition-[transform,background-color,box-shadow] duration-150 cursor-pointer touch-manipulation"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('quicklinks')}
          aria-current={currentView === 'quicklinks' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'quicklinks'
              ? 'bg-[#E9DCCB] text-[#663A12] border border-[#C9A882]/80 dark:bg-[#21252E] dark:text-[#F4F1EC] dark:border-[#E2B574]/45'
              : 'text-[#5B4D42] hover:bg-[#EFE9DF] hover:text-[#1E1713] dark:text-[#A9A6A0] dark:hover:bg-[#1E2129] dark:hover:text-[#F4F1EC] border border-transparent'
          }`}
        >
          <BookmarkPlus
            className={`w-4 h-4 ${
              currentView === 'quicklinks'
                ? 'text-[#9B5B22] dark:text-[#E2B574]'
                : 'text-[#746457] dark:text-[#8C8984]'
            }`}
          />
          <span>Catatan Link</span>
        </button>
      </div>
    </nav>
  );
}
