import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  X,
  Plus,
  LayoutGrid,
  BookmarkPlus,
  Users,
  Settings,
  Sun,
  Moon,
  Keyboard,
} from 'lucide-react';
import { copyToClipboardSafe } from '../../utils/clipboardHelper';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';
import CommandPaletteResults from './CommandPaletteResults';

const MAX_LINK_RESULTS = 8;

export default function CommandPalette({
  isOpen,
  onClose,
  items = [],
  currentUser = null,
  currentView = 'dashboard',
  theme = 'light',
  onSelectItem,
  onCopyItemUrl,
  onNavigateView,
  onOpenAddModal,
  onOpenAccountSettings,
  onToggleTheme,
  onOpenShortcuts,
}) {
  const { backdrops } = useWoodBackdrop();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const copyTimerRef = useRef(null);

  useModalBehavior({ isOpen, onClose, containerRef: dialogRef });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    setCopiedId(null);

    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [isOpen]);

  const trimmedQuery = query.trim().toLowerCase();

  const matchedLinks = useMemo(() => {
    const safeItems = Array.isArray(items) ? items : [];
    if (!trimmedQuery) {
      return safeItems.slice(0, MAX_LINK_RESULTS);
    }

    const matches = [];
    for (const item of safeItems) {
      const hayTitle = String(item?.title || '').toLowerCase();
      const hayUrl = String(item?.url || '').toLowerCase();
      const hayCreator = String(item?.creator || '').toLowerCase();
      const hayEmail = String(item?.sourceEmail || '').toLowerCase();

      if (
        hayTitle.includes(trimmedQuery) ||
        hayUrl.includes(trimmedQuery) ||
        hayCreator.includes(trimmedQuery) ||
        hayEmail.includes(trimmedQuery)
      ) {
        matches.push(item);
        if (matches.length >= MAX_LINK_RESULTS) break;
      }
    }
    return matches;
  }, [items, trimmedQuery]);

  const matchedActions = useMemo(() => {
    const isDark = theme === 'dark';
    const baseActions = [
      {
        id: 'add-link',
        label: 'Tambah Tautan Baru',
        hint: 'Simpan link baru ke brankas',
        keywords: 'tambah baru add create link tautan',
        icon: Plus,
        run: () => onOpenAddModal?.(),
      },
      {
        id: 'nav-dashboard',
        label: 'Buka Beranda Brankas',
        hint: 'Lihat semua tautan tersimpan',
        keywords: 'beranda brankas dashboard home utama',
        icon: LayoutGrid,
        active: currentView === 'dashboard',
        run: () => onNavigateView?.('dashboard'),
      },
      {
        id: 'nav-quicklinks',
        label: 'Buka Catatan Link',
        hint: 'Catatan teks dan tautan cepat',
        keywords: 'catatan quicklinks notes teks memo',
        icon: BookmarkPlus,
        active: currentView === 'quicklinks',
        run: () => onNavigateView?.('quicklinks'),
      },
      ...(currentUser?.role === 'admin'
        ? [
            {
              id: 'nav-admin',
              label: 'Kelola Pengguna',
              hint: 'Panel admin untuk manajemen akun',
              keywords: 'admin kelola pengguna user akun',
              icon: Users,
              active: currentView === 'admin',
              run: () => onNavigateView?.('admin'),
            },
          ]
        : []),
      {
        id: 'account-settings',
        label: 'Pengaturan Akun & Backup',
        hint: currentUser
          ? 'Profil, sandi, ekspor JSON, dan impor bookmark'
          : 'Perlu masuk — profil, sandi, ekspor JSON & impor bookmark',
        keywords: 'pengaturan akun profil sandi password backup ekspor impor json html',
        icon: Settings,
        run: () => onOpenAccountSettings?.(),
      },
      {
        id: 'toggle-theme',
        label: isDark ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap',
        hint: isDark ? 'Gunakan tema Linen Hangat' : 'Gunakan tema Kayu Gelap',
        keywords: 'tema theme mode gelap terang dark light warna',
        icon: isDark ? Sun : Moon,
        run: () => onToggleTheme?.(),
      },
      {
        id: 'open-shortcuts',
        label: 'Pintasan Keyboard',
        hint: 'Lihat semua shortcut navigasi cepat',
        keywords: 'pintasan keyboard shortcut bantuan help',
        icon: Keyboard,
        run: () => onOpenShortcuts?.(),
      },
    ];

    if (!trimmedQuery) return baseActions;

    return baseActions.filter((action) => {
      const hay = `${action.label} ${action.hint} ${action.keywords}`.toLowerCase();
      return hay.includes(trimmedQuery);
    });
  }, [
    theme,
    currentView,
    currentUser,
    trimmedQuery,
    onOpenAddModal,
    onNavigateView,
    onOpenAccountSettings,
    onToggleTheme,
    onOpenShortcuts,
  ]);

  const flatEntries = useMemo(() => {
    const entries = [];
    for (const item of matchedLinks) {
      entries.push({ type: 'link', key: `link-${item.id ?? item.url}`, item });
    }
    for (const action of matchedActions) {
      entries.push({ type: 'action', key: `action-${action.id}`, action });
    }
    return entries;
  }, [matchedLinks, matchedActions]);

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmedQuery]);

  useEffect(() => {
    if (activeIndex >= flatEntries.length && flatEntries.length > 0) {
      setActiveIndex(flatEntries.length - 1);
    }
  }, [activeIndex, flatEntries.length]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = listRef.current?.querySelector(`[data-palette-index="${activeIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen]);

  const executeEntry = useCallback(
    (entry) => {
      if (!entry) return;
      if (entry.type === 'link') {
        onSelectItem?.(entry.item);
        onClose?.();
      } else if (entry.type === 'action') {
        onClose?.();
        entry.action.run?.();
      }
    },
    [onSelectItem, onClose]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (flatEntries.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % flatEntries.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeEntry(flatEntries[activeIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, flatEntries, activeIndex, executeEntry]);

  const handleQuickCopy = async (e, item) => {
    e.stopPropagation();
    if (!item?.url) return;

    if (typeof onCopyItemUrl === 'function') {
      await onCopyItemUrl(item);
    } else {
      await copyToClipboardSafe(item.url);
    }

    const targetId = item.id ?? item.url;
    setCopiedId(targetId);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedId((curr) => (curr === targetId ? null : curr));
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4 bg-[#1E1713]/55 dark:bg-[#0A0806]/78"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette Vaultra"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD3C3] dark:border-[#332B25] shadow-2xl dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_24px_48px_-12px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[80dvh]"
      >
        {/* Seamless Woodcraft Crown Strip (Honey Oak Light | Oiled Walnut Dark) */}
        <div
          aria-hidden="true"
          className="relative h-1.5 w-full shrink-0 overflow-hidden pointer-events-none"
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

        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 border-b border-[#DFD3C3] dark:border-[#332B25] bg-[#FAF6EF] dark:bg-[#171311] shrink-0">
          <Search className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574] shrink-0 ml-1" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tautan brankas atau jalankan aksi cepat..."
            aria-label="Cari tautan brankas atau jalankan aksi cepat"
            className="w-full min-h-[44px] bg-transparent text-sm text-[#1E1713] dark:text-[#F4F1EC] placeholder-[#746457] dark:placeholder-[#968B81] focus-visible:outline-none transition-colors duration-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Bersihkan pencarian"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#746457] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#968B81] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Command Palette"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0 sm:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <CommandPaletteResults
          listRef={listRef}
          flatEntries={flatEntries}
          matchedLinks={matchedLinks}
          matchedActions={matchedActions}
          activeIndex={activeIndex}
          onSetActiveIndex={setActiveIndex}
          onExecuteEntry={executeEntry}
          onQuickCopy={handleQuickCopy}
          copiedId={copiedId}
          query={query}
        />

        {/* Footer Keyboard Hints */}
        <div className="px-4 py-2.5 border-t border-[#DFD3C3] dark:border-[#332B25] bg-[#FAF6EF] dark:bg-[#171311] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#746457] dark:text-[#968B81] shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border border-[#D8CBB8] dark:border-[#463B33] bg-[#FFFDF9] dark:bg-[#14110F] font-mono text-[10px] font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
                ↑↓
              </kbd>
              <span>Pilih</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border border-[#D8CBB8] dark:border-[#463B33] bg-[#FFFDF9] dark:bg-[#14110F] font-mono text-[10px] font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
                Enter
              </kbd>
              <span>Buka</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border border-[#D8CBB8] dark:border-[#463B33] bg-[#FFFDF9] dark:bg-[#14110F] font-mono text-[10px] font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
                Esc
              </kbd>
              <span>Tutup</span>
            </span>
          </div>
          <span className="font-mono text-[11px]">
            {flatEntries.length} item tersedia
          </span>
        </div>
      </div>
    </div>
  );
}
