import React from 'react';
import { Archive, Plus, Search, LayoutGrid } from 'lucide-react';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';

export default function EmptyState({
  mode = 'empty',
  searchQuery = '',
  onResetFilter,
  onOpenAddModal,
}) {
  const { backdrops } = useWoodBackdrop();
  const isSearch = mode === 'search';

  const heading = isSearch
    ? 'Tidak Ada Tautan yang Cocok'
    : 'Brankas Tautan Masih Kosong';

  const trimmedQuery = String(searchQuery || '').trim();
  const description = isSearch
    ? trimmedQuery
      ? `Tidak ditemukan tautan yang mengandung kata kunci "${trimmedQuery}". Coba kata kunci lain atau bersihkan filter.`
      : 'Tidak ada tautan yang cocok dengan filter visibilitas saat ini. Atur ulang filter untuk melihat semua tautan.'
    : 'Mulai simpan tautan web atau Google Drive penting Anda ke dalam brankas.';

  return (
    <section className="relative rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] overflow-hidden">
      {/* Seamless Wood Crown Strip */}
      <div
        aria-hidden="true"
        className="relative h-2 w-full overflow-hidden pointer-events-none"
      >
        <div
          className="absolute inset-0 border-b border-[#D8C5AD]/70 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            backgroundColor: '#C9A477',
            backgroundImage: `linear-gradient(90deg, rgba(250, 243, 232, 0.14), rgba(155, 91, 34, 0.14)), url(${backdrops.pageHeaderLight})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div
          className="absolute inset-0 border-b border-[#463B33]/80 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            backgroundColor: '#3B281B',
            backgroundImage: `linear-gradient(90deg, rgba(24, 18, 14, 0.2), rgba(226, 181, 116, 0.14)), url(${backdrops.pageHeaderDark})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      </div>

      <div className="px-6 py-10 sm:px-10 sm:py-14 flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#F3ECE2] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-center text-[#9B5B22] dark:text-[#E2B574] mb-4 shadow-xs">
          {isSearch ? (
            <Search className="w-6 h-6" />
          ) : (
            <Archive className="w-6 h-6" />
          )}
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFE9DF] dark:bg-[#29231F] border border-[#DFD5C6] dark:border-[#463B33] text-[11px] font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-3">
          {isSearch ? 'Hasil Pencarian Kosong' : 'Ruang Simpan Siap Dipakai'}
        </span>

        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E1713] dark:text-[#F4F1EC] tracking-tight mb-2">
          {heading}
        </h2>

        <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE] max-w-md mb-6 leading-relaxed">
          {description}
        </p>

        {isSearch ? (
          <button
            type="button"
            onClick={onResetFilter}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 shadow-xs transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Bersihkan Pencarian</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Tambah Tautan Baru</span>
          </button>
        )}
      </div>
    </section>
  );
}
