import React from 'react';
import { Archive, Plus, ShieldCheck, Search, LayoutGrid } from 'lucide-react';
import { WOOD_MEDIA } from '../utils/woodTextures';

export default function EmptyState({
  mode = 'empty',
  searchQuery = '',
  onResetFilter,
  onOpenAddModal,
}) {
  const isUrgent = mode === 'urgent';
  const isSearch = mode === 'search';

  const heading = isSearch
    ? 'Tidak Ada Kompartemen yang Cocok'
    : isUrgent
    ? 'Semua Masa Aktif Aman'
    : 'Brankas Kayu Masih Kosong';

  const description = isSearch
    ? `Tidak ditemukan item yang mengandung kata kunci "${searchQuery}". Coba kata kunci lain atau bersihkan pencarian.`
    : isUrgent
    ? 'Tidak ada nomor kartu atau dokumen yang kedaluwarsa atau mendekati batas aktif 7 hari saat ini.'
    : 'Belum ada kompartemen yang tersimpan di dalam brankas. Mulai simpan tautan penting, nomor kartu, dokumen, kredensial, atau catatan pribadi Anda.';

  return (
    <section className="rounded-2xl bg-[#FFFDF9] border border-[#DDD0BE] shadow-sm overflow-hidden">
      {/* Top Cedar Wood Trim */}
      <div
        className="h-2.5 w-full border-b border-[#472D1C]/30"
        style={{
          backgroundImage: `url(${WOOD_MEDIA.cedar})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="px-6 py-10 sm:px-10 sm:py-12 flex flex-col items-center text-center">
        {/* Woodcraft Atelier Showcase Photo Frame */}
        <div className="relative w-full max-w-md rounded-2xl overflow-hidden border border-[#8E7458]/60 shadow-sm mb-6 bg-[#26180F]">
          <img
            src={WOOD_MEDIA.atelierBanner}
            alt="Rak penyimpanan kayu atelier Vaultra"
            loading="lazy"
            decoding="async"
            className="w-full aspect-[16/7] object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1F140D]/65 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#26180F]/90 border border-[#E2B574]/50 text-[#FAF4EA] text-[11px] font-semibold">
            {isUrgent ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[#E2B574]" />
            ) : isSearch ? (
              <Search className="w-3.5 h-3.5 text-[#E2B574]" />
            ) : (
              <Archive className="w-3.5 h-3.5 text-[#E2B574]" />
            )}
            <span>
              {isUrgent
                ? 'Status Terpantau'
                : isSearch
                ? 'Hasil Pencarian Kosong'
                : 'Ruang Simpan Siap Dipakai'}
            </span>
          </div>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1F140D] tracking-tight mb-2">
          {heading}
        </h2>

        <p className="text-xs sm:text-sm text-[#5A4332] max-w-md mb-6 leading-relaxed">
          {description}
        </p>

        {isSearch || isUrgent ? (
          <button
            type="button"
            onClick={onResetFilter}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8C5A1E] shadow-xs transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-[#E2B574]"
          >
            <LayoutGrid className="w-4 h-4 text-[#E2B574]" />
            <span>
              {isSearch ? 'Bersihkan Pencarian' : 'Tampilkan Semua Kompartemen'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAddModal}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] border border-[#E2B574]/60 shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-[transform,box-shadow] duration-150 cursor-pointer touch-manipulation focus-visible:outline-[#E2B574]"
            style={{
              backgroundImage: `linear-gradient(rgba(38, 24, 15, 0.78), rgba(31, 20, 13, 0.90)), url(${WOOD_MEDIA.grainWalnut})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <Plus className="w-4 h-4 stroke-[2.5] text-[#E2B574]" />
            <span>Tambah ke Kompartemen</span>
          </button>
        )}
      </div>
    </section>
  );
}
