import React from 'react';
import { Search, X, AlertCircle, Loader2, RefreshCw, ChevronDown, Globe } from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import ItemCard from './ItemCard';
import ViewControls from './ViewControls';
import EmptyState from './EmptyState';
import WoodcraftLoader from '../ui/WoodcraftLoader';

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
  groups = [],
  groupFilterId = '',
  onGroupFilterChange = null,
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
  cardStyleNum = '01',
  currentUser = null,
  onNavigateLogin = null,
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
      />

      {!currentUser && (
        <p className="px-3.5 py-2.5 rounded-xl bg-[#FAF6EF] dark:bg-[#1A1512] border border-[#DFD5C6] dark:border-[#332B25] text-[11px] sm:text-xs text-[#5B4D42] dark:text-[#C4B9AE] flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <Globe className="w-3.5 h-3.5 text-[#1F5E3F] dark:text-[#6CC496] shrink-0" aria-hidden="true" />
          <span>
            Mode publik: tautan yang Anda simpan tampil untuk semua orang. Untuk menyimpan tautan
            privat atau mengelola item Anda,
          </span>
          {onNavigateLogin ? (
            <button
              type="button"
              onClick={onNavigateLogin}
              className="font-semibold text-[#9B5B22] hover:underline dark:text-[#E2B574] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] rounded"
            >
              masuk ke akun
            </button>
          ) : (
            <span>masuk ke akun.</span>
          )}
        </p>
      )}

      {/* Search Bar, Privacy Filter & View Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#746457] dark:text-[#968B81] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              className="w-full min-h-[46px] pl-10 pr-12 py-2 rounded-xl border border-[#C5B6A2] bg-[#FFFDF9] text-sm text-[#1E1713] placeholder-[#746457] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] focus:border-[#9B5B22] dark:border-[#463B33] dark:bg-[#201B18] dark:text-[#F4F1EC] dark:placeholder-[#968B81] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] shadow-xs transition-colors duration-100"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 rounded-lg text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
                aria-label="Bersihkan pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="hidden md:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md border border-[#DFD5C6] dark:border-[#332B25] bg-[#EFE9DF] dark:bg-[#171311] text-[11px] font-mono font-semibold text-[#746457] dark:text-[#968B81] pointer-events-none select-none"
              >
                /
              </kbd>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
            {(hasPrivateItems || groups.length > 0) && (
              <div
                role="group"
                aria-label="Filter visibilitas tautan"
                className="inline-flex items-center p-0.5 rounded-xl bg-[#EFE9DF] dark:bg-[#171311] border border-[#D8CBB8] dark:border-[#332B25] shrink-0"
              >
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'public', label: 'Publik' },
                  ...(hasPrivateItems ? [{ id: 'private', label: 'Privat' }] : []),
                  ...(groups.length > 0 ? [{ id: 'group', label: 'Grup' }] : []),
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onGroupFilterChange?.('');
                      onPrivacyFilterChange(opt.id);
                    }}
                    aria-pressed={!groupFilterId && privacyFilter === opt.id}
                    className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] ${
                      !groupFilterId && privacyFilter === opt.id
                        ? 'bg-[#E6D8C5] text-[#5C3410] border border-[#C9A882]/80 dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#E2B574]/45 shadow-xs'
                        : 'border border-transparent text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#FFFDF9]/80 dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#201B18]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {groups.length > 0 && onGroupFilterChange && (
              <select
                value={groupFilterId}
                onChange={(e) => onGroupFilterChange(e.target.value)}
                aria-label="Filter tautan berdasarkan grup"
                className="min-h-[44px] sm:min-h-[38px] px-3 rounded-xl border border-[#C5B6A2] dark:border-[#463B33] bg-[#FFFDF9] dark:bg-[#201B18] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] cursor-pointer"
              >
                <option value="">Semua Grup</option>
                {groups.map((g) => (
                  <option key={g.id} value={String(g.id)}>
                    Grup: {g.name}
                  </option>
                ))}
              </select>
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
        <div className="sm:hidden flex items-center justify-between text-xs text-[#5B4D42] dark:text-[#C4B9AE] px-0.5">
          <span className="inline-flex items-center gap-1.5 font-medium">
            {isRefreshing && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
            )}
            <span className="font-mono font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
              {isFiltered ? filteredItems.length : totalItems || items.length}
            </span>
            <span>{countLabel}</span>
          </span>
        </div>
      </div>

      {/* Non-destructive Error Banner */}
      {error && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F2] border border-[#E4A5A8] text-[#9B2226] dark:bg-[#2D1719] dark:border-[#6B2C30] dark:text-[#F5A8AB] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white dark:bg-[#F5A8AB] dark:hover:bg-[#F9C6C8] dark:text-[#2D1719] text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2226] dark:focus-visible:ring-[#F5A8AB] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Woodcraft Minute-Rotated Loading Stage */}
      {showInitialSkeleton && (
        <WoodcraftLoader size="md" label="Memuat tautan brankas..." className="py-10" />
      )}

      {/* Empty State */}
      {!showInitialSkeleton && !error && filteredItems.length === 0 && (
        <div className="space-y-4">
          <EmptyState
            mode={emptyStateMode}
            searchQuery={searchQuery}
            onResetFilter={onResetFilters}
            onOpenAddModal={() => onOpenAddModal(null)}
          />
          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE9DF] dark:bg-[#201B18] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
                    <span>Memuat tautan lainnya...</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                    <span>
                      Muat Lebih Banyak ({items.length} / {totalItems})
                    </span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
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
                cardStyleNum={cardStyleNum}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE9DF] dark:bg-[#201B18] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
                    <span>Memuat tautan lainnya...</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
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
