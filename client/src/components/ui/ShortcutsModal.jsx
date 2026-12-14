import React, { useEffect, useRef } from 'react';
import { X, Keyboard } from 'lucide-react';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Buka Command Palette untuk cari tautan dan aksi cepat' },
  { keys: ['/'], desc: 'Fokus ke kolom pencarian brankas' },
  { keys: ['n'], desc: 'Tambah tautan baru ke brankas' },
  { keys: ['Ctrl / ⌘', 'V'], desc: 'Tempel URL langsung untuk menambah tautan' },
  { keys: ['g', 'b'], desc: 'Pindah ke Beranda Brankas' },
  { keys: ['g', 'c'], desc: 'Pindah ke Catatan Link' },
  { keys: ['?'], desc: 'Buka atau tutup panduan pintasan ini' },
  { keys: ['Esc'], desc: 'Tutup dialog atau bersihkan pencarian' },
];

export default function ShortcutsModal({ isOpen, onClose }) {
  const { backdrops } = useWoodBackdrop();
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);

  useModalBehavior({ isOpen, onClose, containerRef: dialogRef });

  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => closeBtnRef.current?.focus());
    const handleKeyDown = (e) => {
      if (e.key === '?') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1713]/55 dark:bg-[#0A0806]/78"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-2xl dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_24px_48px_-12px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="relative h-1.5 w-full overflow-hidden pointer-events-none"
        >
          <div
            className="absolute inset-0 border-b border-[#C5B49F]/55 opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(246, 238, 226, 0.25), rgba(226, 205, 178, 0.25)), url(${backdrops.pageHeaderLight})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            className="absolute inset-0 border-b border-[#E2B574]/30 opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(24, 17, 12, 0.35), rgba(16, 11, 8, 0.35)), url(${backdrops.pageHeaderDark})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        </div>
        <div className="relative px-5 py-4 border-b border-[#DFD5C6] dark:border-[#332B25] bg-[#FAF6EF] dark:bg-[#171311] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EFE9DF] dark:bg-[#29231F] border border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-center text-[#9B5B22] dark:text-[#E2B574]">
              <Keyboard className="w-4 h-4" />
            </div>
            <h2
              id="shortcuts-modal-title"
              className="font-display text-base font-bold text-[#1E1713] dark:text-[#F4F1EC]"
            >
              Pintasan Keyboard
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan pintasan"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] cursor-pointer transition-colors duration-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="p-4 sm:p-5 divide-y divide-[#ECE4D8] dark:divide-[#332B25]">
          {SHORTCUTS.map((item, idx) => (
            <li
              key={idx}
              className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs sm:text-sm"
            >
              <span className="text-[#5B4D42] dark:text-[#C4B9AE]">{item.desc}</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                {item.keys.map((k, kIdx) => (
                  <React.Fragment key={kIdx}>
                    {kIdx > 0 && (
                      <span className="text-[11px] text-[#746457] dark:text-[#968B81]">+</span>
                    )}
                    <kbd className="px-2 py-0.5 rounded-md border border-[#D8CBB8] dark:border-[#463B33] bg-[#F3ECE2] dark:bg-[#14110F] text-[11px] font-mono font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
                      {k}
                    </kbd>
                  </React.Fragment>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
