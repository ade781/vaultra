import React from 'react';
import { LayoutGrid, BookmarkPlus, Plus } from 'lucide-react';

export default function MobileBottomNav({ currentView, onNavigateView, onMobileAdd }) {
  return (
    <nav
      aria-label="Navigasi cepat seluler"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF9] dark:bg-[#21150E] border-t border-[#DDD0BE] dark:border-[#432D1F] shadow-[0_-4px_16px_rgba(31,20,13,0.08)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="px-3 py-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigateView('dashboard')}
          aria-current={currentView === 'dashboard' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'dashboard'
              ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09]'
              : 'text-[#5A4332] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:bg-[#2B1C13]'
          }`}
        >
          <LayoutGrid
            className={`w-4 h-4 ${
              currentView === 'dashboard'
                ? 'text-[#E2B574] dark:text-[#160E09]'
                : 'text-[#8C5A1E] dark:text-[#E2B574]'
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
          className="min-w-[56px] min-h-[48px] px-4 rounded-2xl bg-[#8C5A1E] hover:bg-[#7A4E1D] text-white border border-[#E2B574]/70 dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] dark:text-[#160E09] dark:border-[#F3DEC0] shadow-sm active:scale-95 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FFFDF9] dark:focus-visible:ring-offset-[#21150E] transition-[transform,background-color,box-shadow] duration-150 cursor-pointer touch-manipulation"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('quicklinks')}
          aria-current={currentView === 'quicklinks' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'quicklinks'
              ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09]'
              : 'text-[#5A4332] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:bg-[#2B1C13]'
          }`}
        >
          <BookmarkPlus
            className={`w-4 h-4 ${
              currentView === 'quicklinks'
                ? 'text-[#E2B574] dark:text-[#160E09]'
                : 'text-[#8C5A1E] dark:text-[#E2B574]'
            }`}
          />
          <span>Catatan Link</span>
        </button>
      </div>
    </nav>
  );
}
