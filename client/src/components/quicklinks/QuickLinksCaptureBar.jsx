import React, { useState, useEffect, useRef } from 'react';
import { Plus, ClipboardPaste, Loader2, Globe, Lock } from 'lucide-react';

/**
 * Self-contained single-line capture bar.
 * Keeps `draft` state local so typing never re-renders the ledger list below (INP < 16ms).
 */
export default function QuickLinksCaptureBar({
  onCreateEntry,
  showToast,
  focusCaptureSignal = 0,
  currentUser = null,
  onNavigateLogin,
}) {
  const [draft, setDraft] = useState('');
  const [isPrivateDraft, setIsPrivateDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isHighlighted, setIsHighlighted] = useState(false);

  const captureSectionRef = useRef(null);
  const captureInputRef = useRef(null);

  useEffect(() => {
    if (!currentUser) setIsPrivateDraft(false);
  }, [currentUser]);

  useEffect(() => {
    if (!focusCaptureSignal) return;
    captureSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setIsHighlighted(true);
    const focusTimer = setTimeout(() => captureInputRef.current?.focus(), 120);
    const pulseTimer = setTimeout(() => setIsHighlighted(false), 1000);
    return () => {
      clearTimeout(focusTimer);
      clearTimeout(pulseTimer);
    };
  }, [focusCaptureSignal]);

  const handlePaste = async () => {
    if (isSubmitting) return;
    try {
      if (!navigator?.clipboard?.readText) throw new Error('Clipboard API unsupported');
      const rawText = await navigator.clipboard.readText();
      const pasted = String(rawText || '').trim();
      if (!pasted) {
        showToast?.('Papan klip kosong', 'error');
        captureInputRef.current?.focus();
        return;
      }

      setDraft((prev) => {
        const existing = prev.trim();
        return (existing ? `${existing} ${pasted}` : pasted).slice(0, 5000);
      });
      requestAnimationFrame(() => captureInputRef.current?.focus());
    } catch {
      showToast?.('Izin papan klip ditolak. Gunakan Ctrl+V atau tempel manual.', 'error');
      captureInputRef.current?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await onCreateEntry(cleaned, Boolean(currentUser && isPrivateDraft));
      setDraft('');
      captureInputRef.current?.focus();
    } catch (err) {
      showToast?.(err.message || 'Gagal menyimpan catatan', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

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
      <form onSubmit={handleSubmit} className="flex items-stretch gap-1.5 sm:gap-2.5">
        <label htmlFor="quick-link-capture-input" className="sr-only">
          Tempel tautan atau tulis catatan teks
        </label>
        <input
          id="quick-link-capture-input"
          ref={captureInputRef}
          type="text"
          maxLength={5000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Tempel tautan atau tulis catatan..."
          autoComplete="off"
          className="flex-1 min-w-0 min-h-[46px] px-3 sm:px-4 py-2.5 rounded-xl bg-[#F3ECE2]/65 dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-sm text-[#1E1713] dark:text-[#F4F1EC] placeholder-[#746457] dark:placeholder-[#968B81] focus:bg-[#FFFDF9] dark:focus:bg-[#171311] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] transition-colors duration-100"
        />
        {currentUser && (
          <button
            type="button"
            onClick={() => setIsPrivateDraft((prev) => !prev)}
            disabled={isSubmitting}
            aria-pressed={isPrivateDraft}
            aria-label={isPrivateDraft ? 'Visibilitas catatan: Privat' : 'Visibilitas catatan: Publik'}
            title={
              isPrivateDraft
                ? 'Catatan Privat (hanya Anda yang bisa melihat)'
                : 'Catatan Publik (dapat dilihat semua orang)'
            }
            className={`min-w-[46px] min-h-[46px] px-3 sm:px-3.5 rounded-xl border font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation ${
              isPrivateDraft
                ? 'bg-[#FDF0EC] hover:bg-[#F9E2DB] text-[#9A422B] border-[#E4B5A7] dark:bg-[#2C1B17] dark:hover:bg-[#38231E] dark:text-[#E59A84] dark:border-[#5D352A]'
                : 'bg-[#EFE9DF] hover:bg-[#E6D8C5] text-[#5B4D42] border-[#C5B6A2] dark:bg-[#29231F] dark:hover:bg-[#332B25] dark:text-[#C4B9AE] dark:border-[#463B33]'
            }`}
          >
            {isPrivateDraft ? (
              <Lock className="w-4 h-4 shrink-0" />
            ) : (
              <Globe className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
            )}
            <span className="hidden sm:inline">{isPrivateDraft ? 'Privat' : 'Publik'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={handlePaste}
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
