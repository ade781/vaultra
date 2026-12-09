import React from 'react';
import { Search, X, AlertCircle, Loader2, RefreshCw, ChevronDown } from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import ItemCard from './ItemCard';
import ViewControls from './ViewControls';
import EmptyState from './EmptyState';
import { WOOD_MEDIA } from '../../utils/woodTextures';

export default function DashboardView({
  items,
  filteredItems,
  totalItems,
  hasMore,
  loading,
  loadingMore,
  error,
  searchQuery,
  onSearchChange,
  searchInputRef,
  hasPrivateItems,
  privacyFilter,
  onPrivacyFilterChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  onRetry,
  onLoadMore,
  onResetFilters,
  onOpenAddModal,
  onSelectItem,
  onNotify,
}) {
  const showInitialSkeleton = loading && items.length === 0;
  const isRefreshing = loading && items.length > 0;
  const isFiltered = Boolean(searchQuery.trim() || privacyFilter !== 'all');
  const emptyStateMode = isFiltered ? 'search' : 'empty';
  const countLabel = isFiltered
    ? `dari ${totalItems || items.length} Tautan`
    : 'Tautan Tersimpan';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Brankas Utama Vaultra"
        description="Simpan dan rapikan tautan web, Google Drive, serta akses berbagi Anda."
        count={isFiltered ? filteredItems.length : totalItems || items.length}
        countLabel={countLabel}
        isRefreshing={isRefreshing}
        texture={WOOD_MEDIA.atelierBanner}
      />

      {/* Search Bar, Privacy Filter & View Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6D533E] dark:text-[#BBA289] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="vault-search-input" className="sr-only">
              Cari tautan di brankas
            </label>
            <input
              ref={searchInputRef}
              id="vault-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari judul tautan, URL, atau pembuat..."
              className="w-full min-h-[46px] pl-10 pr-12 py-2 rounded-xl border border-[#8E7458] bg-[#FFFDF9] text-sm text-[#1F140D] placeholder-[#6D533E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus:border-[#8C5A1E] dark:border-[#9E8264] dark:bg-[#21150E] dark:text-[#F5EDE0] dark:placeholder-[#BBA289] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] shadow-xs transition-colors duration-100"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 rounded-lg text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#2B1C13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
                aria-label="Bersihkan pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="hidden md:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md border border-[#DDD0BE] dark:border-[#432D1F] bg-[#F7F2EA] dark:bg-[#2B1C13] text-[11px] font-mono font-semibold text-[#6D533E] dark:text-[#BBA289] pointer-events-none select-none"
              >
                /
              </kbd>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
            {hasPrivateItems && (
              <div
                role="group"
                aria-label="Filter visibilitas tautan"
                className="inline-flex items-center p-0.5 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#8E7458]/75 dark:border-[#9E8264]/75 shrink-0"
              >
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'public', label: 'Publik' },
                  { id: 'private', label: 'Privat' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPrivacyFilterChange(opt.id)}
                    aria-pressed={privacyFilter === opt.id}
                    className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] ${
                      privacyFilter === opt.id
                        ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09] shadow-xs'
                        : 'text-[#5A4332] hover:text-[#1F140D] hover:bg-[#FFFDF9]/80 dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#21150E]/80'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <ViewControls
              sortBy={sortBy}
              onSortChange={onSortChange}
              viewMode={viewMode}
              onViewModeChange={onViewModeChange}
            />
          </div>
        </div>

        {/* Mobile Compact Count Strip */}
        <div className="sm:hidden flex items-center justify-between text-xs text-[#5A4332] dark:text-[#D6C3AE] px-0.5">
          <span className="inline-flex items-center gap-1.5 font-medium">
            {isRefreshing && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
            )}
            <span className="font-mono font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
              {isFiltered ? filteredItems.length : totalItems || items.length}
            </span>
            <span>{countLabel}</span>
          </span>
        </div>
      </div>

      {/* Non-destructive Error Banner */}
      {error && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F2] border border-[#9B2226]/35 text-[#9B2226] dark:bg-[#3B1517] dark:border-[#8C3B3F] dark:text-[#F8B4B4] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white dark:bg-[#F8B4B4] dark:hover:bg-[#FCD2D2] dark:text-[#3B1517] text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2226] dark:focus-visible:ring-[#F8B4B4] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Geometry-matched Initial Skeleton */}
      {showInitialSkeleton && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#5A4332] dark:text-[#D6C3AE]">
            <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
            <span>Memuat tautan brankas...</span>
          </div>
          <div
            className={
              viewMode === 'list'
                ? 'flex flex-col gap-2.5'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
            }
            aria-hidden="true"
          >
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className={
                  viewMode === 'list'
                    ? 'h-16 rounded-xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] px-4 flex items-center gap-3'
                    : 'h-44 rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] p-5 flex flex-col justify-between'
                }
              >
                <div className="space-y-2.5 flex-1">
                  <div className="h-4 bg-[#EFE6D8] dark:bg-[#2B1C13] rounded-md w-3/4" />
                  <div className="h-3 bg-[#EFE6D8] dark:bg-[#2B1C13] rounded-md w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!showInitialSkeleton && !error && filteredItems.length === 0 && (
        <EmptyState
          mode={emptyStateMode}
          searchQuery={searchQuery}
          onResetFilter={onResetFilters}
          onOpenAddModal={() => onOpenAddModal(null)}
        />
      )}

      {/* Links Grid or Compact List */}
      {!showInitialSkeleton && filteredItems.length > 0 && (
        <section aria-label="Daftar tautan brankas" className="space-y-5">
          <div
            className={
              viewMode === 'list'
                ? 'flex flex-col gap-2.5'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
            }
          >
            {filteredItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                variant={viewMode}
                searchQuery={searchQuery}
                onNotify={onNotify}
                onClick={onSelectItem}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE6D8] dark:bg-[#21150E] dark:hover:bg-[#2B1C13] border border-[#8E7458] dark:border-[#9E8264] text-xs sm:text-sm font-semibold text-[#1F140D] dark:text-[#F5EDE0] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
                    <span>Memuat tautan lainnya...</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574]" />
                    <span>Muat Lebih Banyak ({items.length} / {totalItems})</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
