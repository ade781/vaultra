import React from 'react';
import { Plus, ClipboardPaste, Loader2, Globe, Lock } from 'lucide-react';

export default function QuickLinksCaptureBar({
  draft,
  onDraftChange,
  isSubmitting,
  isHighlighted,
  captureSectionRef,
  captureInputRef,
  onSubmit,
  onPaste,
  currentUser = null,
  isPrivate = false,
  onTogglePrivate,
  onNavigateLogin,
}) {
  return (
    <section
      ref={captureSectionRef}
      aria-label="Tambah catatan cepat"
      className={`rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] p-3 sm:p-4 transition-colors duration-200 ${
        isHighlighted
          ? 'border-[#9B5B22] dark:border-[#E2B574] vaultra-capture-pulse'
          : 'border-[#DFD5C6] dark:border-[#332B25]'
      }`}
    >
      <form onSubmit={onSubmit} className="flex items-stretch gap-1.5 sm:gap-2.5">
        <label htmlFor="quick-link-capture-input" className="sr-only">
          Tempel tautan atau tulis catatan teks
        </label>
        <input
          id="quick-link-capture-input"
          ref={captureInputRef}
          type="text"
          maxLength={5000}
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder="Tempel tautan atau tulis catatan..."
          autoComplete="off"
          className="flex-1 min-w-0 min-h-[46px] px-3 sm:px-4 py-2.5 rounded-xl bg-[#F3ECE2]/65 dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-sm text-[#1E1713] dark:text-[#F4F1EC] placeholder-[#746457] dark:placeholder-[#968B81] focus:bg-[#FFFDF9] dark:focus:bg-[#171311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] transition-colors duration-100"
        />
        {currentUser && onTogglePrivate && (
          <button
            type="button"
            onClick={onTogglePrivate}
            disabled={isSubmitting}
            aria-pressed={isPrivate}
            aria-label={isPrivate ? 'Visibilitas catatan: Privat' : 'Visibilitas catatan: Publik'}
            title={
              isPrivate
                ? 'Catatan Privat (hanya Anda yang bisa melihat)'
                : 'Catatan Publik (dapat dilihat semua orang)'
            }
            className={`min-w-[46px] min-h-[46px] px-3 sm:px-3.5 rounded-xl border font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation ${
              isPrivate
                ? 'bg-[#FDF0EC] hover:bg-[#F9E2DB] text-[#9A422B] border-[#E4B5A7] dark:bg-[#2C1B17] dark:hover:bg-[#38231E] dark:text-[#E59A84] dark:border-[#5D352A]'
                : 'bg-[#EFE9DF] hover:bg-[#E6D8C5] text-[#5B4D42] border-[#C5B6A2] dark:bg-[#29231F] dark:hover:bg-[#332B25] dark:text-[#C4B9AE] dark:border-[#463B33]'
            }`}
          >
            {isPrivate ? (
              <Lock className="w-4 h-4 shrink-0" />
            ) : (
              <Globe className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
            )}
            <span className="hidden sm:inline">{isPrivate ? 'Privat' : 'Publik'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onPaste}
          disabled={isSubmitting}
          aria-label="Tempel dari papan klip"
          title="Tempel dari papan klip"
          className="min-w-[46px] min-h-[46px] px-3 sm:px-4 rounded-xl bg-[#EFE9DF] hover:bg-[#E6D8C5] dark:bg-[#29231F] dark:hover:bg-[#332B25] disabled:opacity-45 disabled:cursor-not-allowed text-[#1E1713] dark:text-[#F4F1EC] border border-[#C5B6A2] dark:border-[#463B33] font-semibold text-sm inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
        >
          <ClipboardPaste className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
          <span className="hidden sm:inline">Tempel</span>
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !draft.trim()}
          aria-label="Tambah catatan"
          className="min-w-[46px] min-h-[46px] px-3.5 sm:px-5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 disabled:opacity-45 disabled:cursor-not-allowed font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
        >
          {isSubmitting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Plus className="w-5 h-5 stroke-[2.5]" />
          )}
          <span className="hidden sm:inline">Tambah</span>
        </button>
      </form>

      {!currentUser && (
        <p className="mt-2.5 text-[11px] sm:text-xs text-[#6B5B4D] dark:text-[#968B81] flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <Globe className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
          <span>
            Mode publik: catatan baru dapat dilihat semua orang. Untuk menyimpan catatan privat atau
            mengedit/menghapus catatan Anda,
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
    </section>
  );
}
