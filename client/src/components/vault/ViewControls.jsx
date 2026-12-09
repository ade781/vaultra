import React from 'react';
import { LayoutGrid, List, ArrowUpDown } from 'lucide-react';

export default function ViewControls({
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
}) {
  return (
    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      {/* Sort Select */}
      <div className="relative inline-flex items-center">
        <ArrowUpDown
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[#6D533E] dark:text-[#BBA289] absolute left-3 pointer-events-none"
        />
        <label htmlFor="vault-sort-select" className="sr-only">
          Urutkan tautan
        </label>
        <select
          id="vault-sort-select"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="min-h-[44px] pl-8 pr-7 py-1.5 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#8E7458]/75 dark:border-[#9E8264]/75 text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] hover:bg-[#E7DAC6] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
        >
          <option value="newest">Terbaru</option>
          <option value="oldest">Terlama</option>
          <option value="title">A–Z</option>
        </select>
      </div>

      {/* Grid / List View Segmented Toggle */}
      <div
        role="group"
        aria-label="Mode tampilan daftar"
        className="inline-flex items-center p-0.5 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#8E7458]/75 dark:border-[#9E8264]/75 shrink-0"
      >
        <button
          type="button"
          onClick={() => onViewModeChange('grid')}
          aria-pressed={viewMode === 'grid'}
          title="Tampilan Grid"
          aria-label="Tampilan Grid"
          className={`min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-[10px] inline-flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] ${
            viewMode === 'grid'
              ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09] shadow-xs'
              : 'text-[#5A4332] hover:text-[#1F140D] hover:bg-[#FFFDF9]/80 dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#21150E]/80'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onViewModeChange('list')}
          aria-pressed={viewMode === 'list'}
          title="Tampilan Daftar Ringkas"
          aria-label="Tampilan Daftar Ringkas"
          className={`min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-[10px] inline-flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] ${
            viewMode === 'list'
              ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09] shadow-xs'
              : 'text-[#5A4332] hover:text-[#1F140D] hover:bg-[#FFFDF9]/80 dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#21150E]/80'
          }`}
        >
          <List className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
