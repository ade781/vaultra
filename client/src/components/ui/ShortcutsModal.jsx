import React, { useEffect, useRef } from 'react';
import { X, Keyboard } from 'lucide-react';

const SHORTCUTS = [
  { keys: ['/'], desc: 'Fokus ke kolom pencarian brankas' },
  { keys: ['n'], desc: 'Tambah tautan baru ke brankas' },
  { keys: ['Ctrl / ⌘', 'V'], desc: 'Tempel URL langsung untuk menambah tautan' },
  { keys: ['g', 'b'], desc: 'Pindah ke Beranda Brankas' },
  { keys: ['g', 'c'], desc: 'Pindah ke Catatan Link' },
  { keys: ['?'], desc: 'Buka atau tutup panduan pintasan ini' },
  { keys: ['Esc'], desc: 'Tutup dialog atau bersihkan pencarian' },
];

export default function ShortcutsModal({ isOpen, onClose }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => closeBtnRef.current?.focus());
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === '?') {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F140D]/65 dark:bg-[#0A0503]/78"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#DDD0BE] dark:border-[#432D1F] bg-[#F7F2EA] dark:bg-[#2B1C13] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EFE6D8] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] flex items-center justify-center text-[#8C5A1E] dark:text-[#E2B574]">
              <Keyboard className="w-4 h-4" />
            </div>
            <h2
              id="shortcuts-modal-title"
              className="font-display text-base font-bold text-[#1F140D] dark:text-[#F5EDE0]"
            >
              Pintasan Keyboard
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan pintasan"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="p-4 sm:p-5 divide-y divide-[#EFE6D8] dark:divide-[#2B1C13]">
          {SHORTCUTS.map((item, idx) => (
            <li
              key={idx}
              className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs sm:text-sm"
            >
              <span className="text-[#5A4332] dark:text-[#D6C3AE]">{item.desc}</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                {item.keys.map((k, kIdx) => (
                  <React.Fragment key={kIdx}>
                    {kIdx > 0 && (
                      <span className="text-[11px] text-[#6D533E] dark:text-[#BBA289]">+</span>
                    )}
                    <kbd className="px-2 py-0.5 rounded-md border border-[#DDD0BE] dark:border-[#432D1F] bg-[#F7F2EA] dark:bg-[#2B1C13] text-[11px] font-mono font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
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
