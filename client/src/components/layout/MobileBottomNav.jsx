import React from 'react';
import { LayoutGrid, BookmarkPlus, Plus } from 'lucide-react';
import { WOOD_MEDIA } from '../../utils/woodTextures';

export default function MobileBottomNav({ currentView, onNavigateView, onMobileAdd }) {
  return (
    <nav
      aria-label="Navigasi cepat seluler"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 overflow-hidden bg-[#F7F2EA] dark:bg-[#171311] border-t border-[#DFD3C3] dark:border-[#332B25] shadow-[0_-4px_16px_rgba(30,23,19,0.06)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.48)] pb-[env(safe-area-inset-bottom)]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-0 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(247, 242, 234, 0.36) 0%, rgba(244, 237, 226, 0.26) 50%, rgba(247, 242, 234, 0.36) 100%), url(${WOOD_MEDIA.navbarLight})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-0 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(20, 15, 12, 0.36) 0%, rgba(18, 14, 11, 0.26) 50%, rgba(20, 15, 12, 0.36) 100%), url(${WOOD_MEDIA.navbarDark})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-[2px] opacity-85 dark:opacity-75 pointer-events-none z-10"
        style={{
          backgroundImage: `url(${WOOD_MEDIA.cedar})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="relative z-10 px-3 py-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigateView('dashboard')}
          aria-current={currentView === 'dashboard' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'dashboard'
              ? 'bg-[#E5D6C0] text-[#5C3410] border border-[#C5A47E]/85 dark:bg-[#27211C] dark:text-[#F4F1EC] dark:border-[#E2B574]/45'
              : 'text-[#5B4B3E] hover:bg-[#EFE8DC] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:bg-[#221D19] dark:hover:text-[#F4F1EC] border border-transparent'
          }`}
        >
          <LayoutGrid
            className={`w-4 h-4 ${
              currentView === 'dashboard'
                ? 'text-[#9B5B22] dark:text-[#E2B574]'
                : 'text-[#746457] dark:text-[#968B81]'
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
          className="min-w-[56px] min-h-[48px] px-4 rounded-2xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#171311] dark:border-[#F2D5A3]/70 shadow-sm active:scale-95 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#F7F2EA] dark:focus-visible:ring-offset-[#171311] transition-[transform,background-color,box-shadow] duration-150 cursor-pointer touch-manipulation"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('quicklinks')}
          aria-current={currentView === 'quicklinks' ? 'page' : undefined}
          className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
            currentView === 'quicklinks'
              ? 'bg-[#E5D6C0] text-[#5C3410] border border-[#C5A47E]/85 dark:bg-[#27211C] dark:text-[#F4F1EC] dark:border-[#E2B574]/45'
              : 'text-[#5B4B3E] hover:bg-[#EFE8DC] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:bg-[#221D19] dark:hover:text-[#F4F1EC] border border-transparent'
          }`}
        >
          <BookmarkPlus
            className={`w-4 h-4 ${
              currentView === 'quicklinks'
                ? 'text-[#9B5B22] dark:text-[#E2B574]'
                : 'text-[#746457] dark:text-[#968B81]'
            }`}
          />
          <span>Catatan Link</span>
        </button>
      </div>
    </nav>
  );
}
