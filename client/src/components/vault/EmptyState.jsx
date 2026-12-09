import React from 'react';
import { Archive, Plus, Search, LayoutGrid } from 'lucide-react';
import { WOOD_MEDIA } from '../../utils/woodTextures';

export default function EmptyState({
  mode = 'empty',
  searchQuery = '',
  onResetFilter,
  onOpenAddModal,
}) {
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
    <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] shadow-sm overflow-hidden">
      {/* Top Cedar Wood Trim */}
      <div
        className="h-2.5 w-full border-b border-[#472D1C]/30 dark:border-[#432D1F]"
        style={{
          backgroundImage: `url(${WOOD_MEDIA.cedar})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="px-6 py-10 sm:px-10 sm:py-12 flex flex-col items-center text-center">
        {/* Woodcraft Atelier Showcase Photo Frame */}
        <div className="relative w-full max-w-md rounded-2xl overflow-hidden border border-[#8E7458]/60 dark:border-[#9E8264]/50 shadow-sm mb-6 bg-[#26180F] dark:bg-[#160E09]">
          <img
            src={WOOD_MEDIA.atelierBanner}
            alt="Rak penyimpanan kayu atelier Vaultra"
            loading="lazy"
            decoding="async"
            className="w-full aspect-[16/7] object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1F140D]/70 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#26180F]/90 dark:bg-[#160E09]/90 border border-[#E2B574]/50 text-[#FAF4EA] text-[11px] font-semibold">
            {isSearch ? (
              <Search className="w-3.5 h-3.5 text-[#E2B574]" />
            ) : (
              <Archive className="w-3.5 h-3.5 text-[#E2B574]" />
            )}
            <span>
              {isSearch ? 'Hasil Pencarian Kosong' : 'Ruang Simpan Siap Dipakai'}
            </span>
          </div>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F140D] dark:text-[#F5EDE0] tracking-tight mb-2">
          {heading}
        </h2>

        <p className="text-xs sm:text-sm text-[#5A4332] dark:text-[#D6C3AE] max-w-md mb-6 leading-relaxed">
          {description}
        </p>

        {isSearch ? (
          <button
            type="button"
            onClick={onResetFilter}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8C5A1E] dark:text-[#160E09] dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] dark:border-[#F3DEC0] shadow-xs transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
          >
            <LayoutGrid className="w-4 h-4 text-[#E2B574] dark:text-[#160E09]" />
            <span>Bersihkan Pencarian</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="relative overflow-hidden min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#26180F] dark:text-[#160E09] dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] border border-[#E2B574]/60 dark:border-[#F3DEC0] shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574]"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 dark:hidden bg-cover bg-center pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(rgba(38, 24, 15, 0.78), rgba(31, 20, 13, 0.90)), url(${WOOD_MEDIA.grainWalnut})`,
              }}
            />
            <Plus className="relative z-10 w-4 h-4 stroke-[2.5] text-[#E2B574] dark:text-[#160E09]" />
            <span className="relative z-10">Tambah Tautan Baru</span>
          </button>
        )}
      </div>
    </section>
  );
}
