import React from 'react';
import { LayoutGrid, List, ArrowUpDown, ChevronDown } from 'lucide-react';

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
          className="w-3.5 h-3.5 text-[#746457] dark:text-[#968B81] absolute left-3 pointer-events-none"
        />
        <label htmlFor="vault-sort-select" className="sr-only">
          Urutkan tautan
        </label>
        <select
          id="vault-sort-select"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="appearance-none min-h-[44px] pl-8 pr-8 py-1.5 rounded-xl bg-[#EFE9DF] dark:bg-[#201B18] border border-[#D8CBB8] dark:border-[#332B25] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] hover:bg-[#E6D8C5]/75 dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
        >
          <option value="newest">Terbaru</option>
          <option value="oldest">Terlama</option>
          <option value="title">A-Z</option>
        </select>
        <ChevronDown
          aria-hidden="true"
          className="w-3.5 h-3.5 text-[#746457] dark:text-[#968B81] absolute right-2.5 pointer-events-none"
        />
      </div>

      {/* Grid / List View Segmented Toggle */}
      <div
        role="group"
        aria-label="Mode tampilan daftar"
        className="inline-flex items-center p-0.5 rounded-xl bg-[#EFE9DF] dark:bg-[#171311] border border-[#D8CBB8] dark:border-[#332B25] shrink-0"
      >
        <button
          type="button"
          onClick={() => onViewModeChange('grid')}
          aria-pressed={viewMode === 'grid'}
          title="Tampilan Grid"
          aria-label="Tampilan Grid"
          className={`min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-[10px] inline-flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] ${
            viewMode === 'grid'
              ? 'bg-[#E6D8C5] text-[#5C3410] border border-[#C9A882]/80 dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#E2B574]/45 shadow-xs'
              : 'border border-transparent text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#FFFDF9]/80 dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#201B18]'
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
          className={`min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] rounded-[10px] inline-flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] ${
            viewMode === 'list'
              ? 'bg-[#E6D8C5] text-[#5C3410] border border-[#C9A882]/80 dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#E2B574]/45 shadow-xs'
              : 'border border-transparent text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#FFFDF9]/80 dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#201B18]'
          }`}
        >
          <List className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
