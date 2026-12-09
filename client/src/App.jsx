import React, { useState, useEffect, useCallback, useMemo, useRef, startTransition } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LoginPage from './components/LoginPage';
import QuickLinksPage from './components/QuickLinksPage';
import ItemCard from './components/ItemCard';
import ItemModal from './components/ItemModal';
import ItemDetailModal from './components/ItemDetailModal';
import EmptyState from './components/EmptyState';
import Toast from './components/Toast';
import ViewControls from './components/ViewControls';
import ShortcutsModal from './components/ShortcutsModal';

import * as api from './services/api';
import { useHashRoute } from './hooks/useHashRoute';
import { extractStandaloneUrl, suggestTitleFromUrl } from './utils/linkHelpers';
import { WOOD_MEDIA } from './utils/woodTextures';
import {
  Search,
  Plus,
  X,
  LayoutGrid,
  BookmarkPlus,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';

function sortByCreatedDesc(a, b) {
  const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
  const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
  return tb - ta;
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('vaultra_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage failures
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export default function App() {
  // Hash-synced Navigation View & Item Deep-link
  const { route, navigate, goBackOr } = useHashRoute();
  const currentView = route.view;

  // Theme State ('light' | 'dark'), respects prefers-color-scheme when unset
  const [theme, setTheme] = useState(getInitialTheme);

  // Auth State
  const [currentUser, setCurrentUser] = useState(null);

  // Data & Loading States
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Dashboard Search, Privacy Filter, Sort & View Mode States
  const [searchQuery, setSearchQuery] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState('all'); // 'all' | 'public' | 'private'
  const [sortBy, setSortBy] = useState(() => {
    try {
      const saved = localStorage.getItem('vaultra_sort');
      return saved === 'oldest' || saved === 'title' ? saved : 'newest';
    } catch {
      return 'newest';
    }
  });
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('vaultra_view') === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  const searchInputRef = useRef(null);
  const pendingDeletesRef = useRef(new Map());
  const gChordTimerRef = useRef(null);
  const gChordActiveRef = useRef(false);

  // Sidebar Mobile State
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);

  // Signal to focus QuickLinks capture input from mobile bottom bar '+'
  const [quickLinksFocusSignal, setQuickLinksFocusSignal] = useState(0);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Toast Notification State (supports unique id reset, optional Undo/action + custom duration)
  const [toast, setToast] = useState({
    id: 0,
    message: '',
    type: 'success',
    actionLabel: null,
    onAction: null,
    duration: 3000,
  });

  const showToast = useCallback((message, type = 'success', options = null) => {
    setToast({
      id: Date.now() + Math.random(),
      message,
      type,
      actionLabel: options?.actionLabel || null,
      onAction: options?.onAction || null,
      duration: options?.duration || 3000,
    });
  }, []);

  // Sync Theme Class & Dataset; listen to OS theme changes when user hasn't set an explicit preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = (e) => {
      try {
        const saved = localStorage.getItem('vaultra_theme');
        if (saved !== 'dark' && saved !== 'light') {
          setTheme(e.matches ? 'dark' : 'light');
        }
      } catch {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener('change', handleSystemChange);
    return () => mq.removeEventListener('change', handleSystemChange);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('vaultra_theme', next);
      } catch {
        // Ignore storage failures in private browsing
      }
      return next;
    });
  }, []);

  // Persist Sort & View Mode
  const handleSortChange = useCallback((nextSort) => {
    setSortBy(nextSort);
    try {
      localStorage.setItem('vaultra_sort', nextSort);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const handleViewModeChange = useCallback((nextMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem('vaultra_view', nextMode);
    } catch {
      // Ignore storage failures
    }
  }, []);

  // 1. Fetch items (stale-while-reload: keeps existing items visible during refresh)
  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getItems();
      const pendingIds = new Set(pendingDeletesRef.current.keys());
      const nextItems = Array.isArray(data)
        ? data.filter((it) => !pendingIds.has(it.id))
        : [];
      setItems(nextItems);
    } catch (err) {
      console.error('Error fetching items:', err);
      setError(err?.message || 'Gagal memuat tautan dari server. Pastikan backend server berjalan.');
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. Check Initial Auth
  useEffect(() => {
    const savedUser = api.getCurrentUser();
    if (savedUser) {
      setCurrentUser(savedUser);
      api
        .getMe()
        .then((user) => {
          setCurrentUser(user);
          if (user.isInitial && user.role === 'admin') {
            startTransition(() => {
              navigate('login', null, { replace: true });
            });
          }
        })
        .catch(() => {
          api.logout();
          setCurrentUser(null);
        });
    }
    loadItems();
  }, [loadItems, navigate]);

  // 3. Listen to 401 unauthorized session expiry
  useEffect(() => {
    const handleUnauthorized = () => {
      api.logout();
      startTransition(() => {
        setCurrentUser(null);
        setPrivacyFilter('all');
      });
      showToast('Sesi login telah berakhir. Silakan masuk kembali.', 'error');
      loadItems();
    };

    window.addEventListener('vaultra:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('vaultra:unauthorized', handleUnauthorized);
  }, [loadItems, showToast]);

  // Flush any pending optimistic deletes if the tab is closed before the 5s window expires
  useEffect(() => {
    const flushPendingDeletes = () => {
      pendingDeletesRef.current.forEach((entry, id) => {
        clearTimeout(entry.timerId);
        api.deleteItem(id).catch(() => {});
      });
      pendingDeletesRef.current.clear();
    };

    window.addEventListener('pagehide', flushPendingDeletes);
    return () => {
      window.removeEventListener('pagehide', flushPendingDeletes);
    };
  }, []);

  const clearActionToast = useCallback(() => {
    setToast((prev) =>
      prev.actionLabel
        ? {
            id: 0,
            message: '',
            type: 'success',
            actionLabel: null,
            onAction: null,
            duration: 3000,
          }
        : prev
    );
  }, []);

  // View Navigation
  const handleNavigateView = useCallback(
    (view) => {
      clearActionToast();
      startTransition(() => {
        navigate(view);
      });
    },
    [clearActionToast, navigate]
  );

  const handleNavigateLogin = useCallback(() => {
    clearActionToast();
    startTransition(() => {
      navigate('login');
    });
  }, [clearActionToast, navigate]);

  const handleNavigateDashboard = useCallback(() => {
    clearActionToast();
    startTransition(() => {
      navigate('dashboard');
    });
  }, [clearActionToast, navigate]);

  // Auth Handlers
  const handleLoginSuccess = (user, meta = null) => {
    startTransition(() => {
      setCurrentUser(user);
      navigate('dashboard', null, { replace: true });
    });
    if (meta?.isNewUser) {
      showToast(`Akun berhasil dibuat! Selamat datang, ${user.name || user.username}`, 'success');
    } else {
      const roleText = user.role === 'admin' ? 'Administrator' : 'Pengguna';
      showToast(`Selamat datang, ${user.name || user.username} (${roleText})`, 'success');
    }
    loadItems();
  };

  const handleLogout = () => {
    api.logout();
    startTransition(() => {
      setCurrentUser(null);
      setPrivacyFilter('all');
    });
    showToast('Anda telah keluar dari akun', 'success');
    loadItems();
  };

  // Open Add Modal
  const handleOpenAddModal = useCallback((prefill = null) => {
    setEditingItem(prefill);
    setIsModalOpen(true);
  }, []);

  // Contextual Mobile Bottom Bar '+' Action
  const handleMobileBottomAdd = () => {
    if (currentView === 'quicklinks') {
      setQuickLinksFocusSignal((prev) => prev + 1);
    } else {
      handleOpenAddModal(null);
    }
  };

  // Open Item Detail via hash route (#/item/:id)
  const handleSelectItem = useCallback(
    (clickedItem) => {
      if (!clickedItem?.id) return;
      navigate('dashboard', clickedItem.id);
    },
    [navigate]
  );

  const handleCloseDetailModal = useCallback(() => {
    goBackOr('dashboard');
  }, [goBackOr]);

  // Open Edit Modal from Pop-up
  const handleStartEdit = (item) => {
    navigate('dashboard', null, { replace: true });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  // Handle Save (Add or Edit)
  const handleSaveItem = async (formData, id) => {
    try {
      if (id) {
        const updated = await api.updateItem(id, formData);
        setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
        showToast('Tautan berhasil diperbarui', 'success');
        return updated;
      } else {
        const newItem = await api.createItem(formData);
        setItems((prev) => [newItem, ...prev]);
        showToast('Tautan berhasil ditambahkan ke brankas', 'success');
        return newItem;
      }
    } catch (err) {
      showToast(err?.message || 'Gagal menyimpan tautan ke brankas', 'error');
      throw err;
    }
  };

  // Handle Optimistic Delete Item with 5-second Undo window (consistent with QuickLinksPage)
  const handleDeleteItem = useCallback(
    (id) => {
      const targetItem = items.find((it) => it.id === id);
      if (!targetItem) return;

      // Cancel any existing pending delete for the same id
      const existing = pendingDeletesRef.current.get(id);
      if (existing) {
        clearTimeout(existing.timerId);
        pendingDeletesRef.current.delete(id);
      }

      setItems((prev) => prev.filter((it) => it.id !== id));

      const timerId = setTimeout(async () => {
        pendingDeletesRef.current.delete(id);
        try {
          await api.deleteItem(id);
        } catch (err) {
          setItems((prev) => {
            const withoutDup = prev.filter((it) => it.id !== targetItem.id);
            return [...withoutDup, targetItem].sort(sortByCreatedDesc);
          });
          showToast(err?.message || 'Gagal menghapus tautan dari server', 'error');
        }
      }, 5000);

      pendingDeletesRef.current.set(id, { timerId, item: targetItem });

      showToast('Tautan dihapus dari brankas', 'success', {
        actionLabel: 'Urungkan',
        duration: 5000,
        onAction: () => {
          const pending = pendingDeletesRef.current.get(id);
          if (!pending) return;
          clearTimeout(pending.timerId);
          pendingDeletesRef.current.delete(id);
          setItems((prev) => {
            const withoutDup = prev.filter((it) => it.id !== pending.item.id);
            return [...withoutDup, pending.item].sort(sortByCreatedDesc);
          });
          showToast('Penghapusan tautan dibatalkan', 'success');
        },
      });
    },
    [items, showToast]
  );

  // Selected item derived from hash route (#/item/:id)
  const selectedItemForPopup = useMemo(() => {
    if (route.itemId == null) return null;
    return items.find((it) => it.id === route.itemId) || null;
  }, [items, route.itemId]);

  // 4. Global keyboard shortcuts ('/', 'n', 'g b', 'g c', '?')
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (currentView === 'login' || isModalOpen || selectedItemForPopup || isShortcutsOpen) {
        return;
      }

      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;

      if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (searchQuery) {
          setSearchQuery('');
        } else {
          searchInputRef.current?.blur();
        }
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      // Handle second key of 'g b' / 'g c' chord
      if (gChordActiveRef.current) {
        gChordActiveRef.current = false;
        if (gChordTimerRef.current) {
          clearTimeout(gChordTimerRef.current);
          gChordTimerRef.current = null;
        }
        const lower = e.key.toLowerCase();
        if (lower === 'b') {
          e.preventDefault();
          handleNavigateView('dashboard');
          return;
        }
        if (lower === 'c') {
          e.preventDefault();
          handleNavigateView('quicklinks');
          return;
        }
      }

      if (e.key === '/' && currentView === 'dashboard') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'n' && currentView === 'dashboard') {
        e.preventDefault();
        handleOpenAddModal(null);
      } else if (e.key === '?') {
        e.preventDefault();
        setIsShortcutsOpen(true);
      } else if (e.key.toLowerCase() === 'g') {
        gChordActiveRef.current = true;
        if (gChordTimerRef.current) clearTimeout(gChordTimerRef.current);
        gChordTimerRef.current = setTimeout(() => {
          gChordActiveRef.current = false;
          gChordTimerRef.current = null;
        }, 1000);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (gChordTimerRef.current) clearTimeout(gChordTimerRef.current);
    };
  }, [
    currentView,
    isModalOpen,
    selectedItemForPopup,
    isShortcutsOpen,
    searchQuery,
    handleNavigateView,
    handleOpenAddModal,
  ]);

  // 5. Paste-to-add: Ctrl/Cmd+V a URL anywhere on dashboard when not typing
  useEffect(() => {
    const handlePaste = (e) => {
      if (currentView !== 'dashboard' || isModalOpen || selectedItemForPopup || isShortcutsOpen) {
        return;
      }
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;
      if (isTyping) return;

      const pastedText = e.clipboardData?.getData('text/plain');
      const extractedUrl = extractStandaloneUrl(pastedText);
      if (!extractedUrl) return;

      e.preventDefault();
      handleOpenAddModal({
        url: extractedUrl,
        title: suggestTitleFromUrl(extractedUrl),
      });
      showToast('URL terdeteksi dari papan klip — siap disimpan', 'success');
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [currentView, isModalOpen, selectedItemForPopup, isShortcutsOpen, handleOpenAddModal, showToast]);

  // Dashboard filtered & sorted items
  const hasPrivateItems = useMemo(() => items.some((it) => Boolean(it.isPrivate)), [items]);

  const cleanDashboardItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    const filtered = items.filter((item) => {
      if (privacyFilter === 'public' && item.isPrivate) return false;
      if (privacyFilter === 'private' && !item.isPrivate) return false;
      if (!q) return true;

      return (
        item.title?.toLowerCase().includes(q) ||
        item.url?.toLowerCase().includes(q) ||
        item.creator?.toLowerCase().includes(q) ||
        item.sourceEmail?.toLowerCase().includes(q) ||
        item.sharedWith?.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'oldest') {
      return [...filtered].sort((a, b) => {
        const ta = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
        return ta - tb;
      });
    }
    if (sortBy === 'title') {
      return [...filtered].sort((a, b) =>
        String(a?.title || '').localeCompare(String(b?.title || ''), 'id', { sensitivity: 'base' })
      );
    }
    return filtered;
  }, [items, searchQuery, privacyFilter, sortBy]);

  // Stale-while-reload indicators
  const showInitialSkeleton = loading && items.length === 0;
  const isRefreshing = loading && items.length > 0;

  // Empty state mode computation
  const emptyStateMode = searchQuery.trim() || privacyFilter !== 'all' ? 'search' : 'empty';

  const handleResetFilters = () => {
    setSearchQuery('');
    setPrivacyFilter('all');
  };

  const countLabel =
    searchQuery.trim() || privacyFilter !== 'all'
      ? `dari ${items.length} Tautan`
      : 'Tautan Tersimpan';

  // Render Login View if active
  if (currentView === 'login') {
    const initialAdminUser =
      currentUser?.isInitial && currentUser?.role === 'admin' ? currentUser : null;
    return (
      <LoginPage
        onBack={handleNavigateDashboard}
        onLoginSuccess={handleLoginSuccess}
        initialAdminUser={initialAdminUser}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F2EA] text-[#1F140D] dark:bg-[#160E09] dark:text-[#F5EDE0] flex flex-col md:flex-row relative">
      {/* Pure CSS Ambient Canvas Gradient (<250ms LCP in Light & Dark) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 vaultra-canvas"
      />

      {/* 1. Left Sidebar Navigation */}
      <Sidebar
        user={currentUser}
        currentView={currentView}
        onNavigateView={handleNavigateView}
        onNavigateLogin={handleNavigateLogin}
        onLogout={handleLogout}
        isOpenMobile={isSidebarMobileOpen}
        onCloseMobile={() => setIsSidebarMobileOpen(false)}
      />

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 z-10">
        {/* Sticky Top Navbar */}
        <Navbar
          onOpenAddModal={() => handleOpenAddModal(null)}
          onToggleSidebar={() => setIsSidebarMobileOpen(true)}
          currentView={currentView}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        {/* Dynamic Page Router */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:py-8">
          {/* View 1: Beranda Brankas */}
          {currentView === 'dashboard' && (
            <div className="space-y-4 sm:space-y-5">
              {/* Compact Woodcraft Atelier Header Strip (hidden on mobile < sm to save viewport height) */}
              <section
                className="hidden sm:block w-full rounded-2xl border border-[#8E7458]/60 dark:border-[#9E8264]/50 shadow-sm overflow-hidden relative"
                style={{
                  backgroundImage: `linear-gradient(95deg, rgba(31, 20, 13, 0.92) 0%, rgba(38, 24, 15, 0.80) 60%, rgba(38, 24, 15, 0.45) 100%), url(${WOOD_MEDIA.atelierBanner})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div
                  aria-hidden="true"
                  className="h-[2px] w-full pointer-events-none"
                  style={{
                    background: 'linear-gradient(90deg, #E2B574 0%, rgba(226, 181, 116, 0.25) 65%, transparent 100%)',
                  }}
                />

                <div className="px-6 py-5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="font-display text-2xl font-bold tracking-tight text-[#FAF4EA] leading-tight">
                      Brankas Utama Vaultra
                    </h1>
                    <p className="text-sm text-[#F3DEC0]/90 mt-1 leading-relaxed">
                      Simpan dan rapikan tautan web, Google Drive, serta akses berbagi Anda.
                    </p>
                  </div>

                  <span className="shrink-0 px-3 py-1.5 rounded-xl bg-[#1F140D]/80 border border-[#E2B574]/40 text-xs font-medium text-[#F3DEC0] inline-flex items-center gap-1.5">
                    {isRefreshing && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E2B574]" aria-label="Menyegarkan data" />
                    )}
                    <span className="font-mono font-semibold text-[#FAF4EA]">
                      {cleanDashboardItems.length}
                    </span>
                    <span>{countLabel}</span>
                  </span>
                </div>
              </section>

              {/* Fast Client-Side Search Bar, Privacy Filter & View Controls */}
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
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari judul tautan, URL, atau pembuat..."
                      className="w-full min-h-[46px] pl-10 pr-12 py-2 rounded-xl border border-[#8E7458] bg-[#FFFDF9] text-sm text-[#1F140D] placeholder-[#6D533E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus:border-[#8C5A1E] dark:border-[#9E8264] dark:bg-[#21150E] dark:text-[#F5EDE0] dark:placeholder-[#BBA289] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] shadow-xs transition-colors duration-100"
                    />
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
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
                            onClick={() => setPrivacyFilter(opt.id)}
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
                      onSortChange={handleSortChange}
                      viewMode={viewMode}
                      onViewModeChange={handleViewModeChange}
                    />
                  </div>
                </div>

                {/* Mobile Compact Count Strip (replaces hidden banner on < sm) */}
                <div className="sm:hidden flex items-center justify-between text-xs text-[#5A4332] dark:text-[#D6C3AE] px-0.5">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    {isRefreshing && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
                    )}
                    <span className="font-mono font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
                      {cleanDashboardItems.length}
                    </span>
                    <span>{countLabel}</span>
                  </span>
                </div>
              </div>

              {/* Error Alert (non-destructive: shows above existing grid if items are already loaded) */}
              {error && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F2] border border-[#9B2226]/35 text-[#9B2226] dark:bg-[#3B1517] dark:border-[#8C3B3F] dark:text-[#F8B4B4] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={loadItems}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white dark:bg-[#F8B4B4] dark:hover:bg-[#FCD2D2] dark:text-[#3B1517] text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2226] dark:focus-visible:ring-[#F8B4B4] transition-colors duration-100 cursor-pointer shrink-0 touch-manipulation"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Coba Lagi</span>
                  </button>
                </div>
              )}

              {/* Loading State (only when no cached items exist yet) */}
              {showInitialSkeleton && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#5A4332] dark:text-[#D6C3AE]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
                    <span>Memuat tautan brankas...</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-hidden="true">
                    {[1, 2, 3, 4, 5, 6].map((idx) => (
                      <div
                        key={idx}
                        className="h-44 rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] p-5 flex flex-col justify-between animate-pulse"
                      >
                        <div className="space-y-2.5">
                          <div className="h-4 bg-[#EFE6D8] dark:bg-[#2B1C13] rounded-md w-3/4" />
                          <div className="h-3 bg-[#EFE6D8] dark:bg-[#2B1C13] rounded-md w-1/2" />
                          <div className="h-10 bg-[#F7F2EA] dark:bg-[#160E09] rounded-xl w-full mt-2" />
                        </div>
                        <div className="h-3 bg-[#EFE6D8] dark:bg-[#2B1C13] rounded-md w-2/3" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!showInitialSkeleton && !error && cleanDashboardItems.length === 0 && (
                <EmptyState
                  mode={emptyStateMode}
                  searchQuery={searchQuery}
                  onResetFilter={handleResetFilters}
                  onOpenAddModal={() => handleOpenAddModal(null)}
                />
              )}

              {/* Links Grid or Compact List */}
              {!showInitialSkeleton && cleanDashboardItems.length > 0 && (
                <section aria-label="Daftar tautan brankas">
                  <div
                    className={
                      viewMode === 'list'
                        ? 'flex flex-col gap-2.5'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                    }
                  >
                    {cleanDashboardItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        variant={viewMode}
                        searchQuery={searchQuery}
                        onNotify={showToast}
                        onClick={handleSelectItem}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* View 2: Catatan Link */}
          {currentView === 'quicklinks' && (
            <QuickLinksPage
              showToast={showToast}
              focusCaptureSignal={quickLinksFocusSignal}
            />
          )}
        </main>

        {/* Footer (Extra mobile bottom margin so fixed bottom nav + safe area never overlaps) */}
        <footer className="border-t border-[#DDD0BE] dark:border-[#432D1F] bg-[#EFE6D8]/85 dark:bg-[#1B110B]/90 py-5 mb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mb-0 text-center text-xs text-[#5A4332] dark:text-[#D6C3AE] mt-auto relative">
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[2px] opacity-75"
            style={{
              background: 'linear-gradient(90deg, #8C5A1E 0%, #E2B574 50%, #8C5A1E 100%)',
            }}
          />
          <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2">
            <p className="font-medium text-[#5A4332] dark:text-[#D6C3AE]">
              Vaultra. Brankas Tautan dan Catatan Kayu.
            </p>
            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 text-[#6D533E] hover:text-[#1F140D] dark:text-[#BBA289] dark:hover:text-[#F5EDE0] transition-colors duration-100 cursor-pointer rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
            >
              <span>Pintasan keyboard</span>
              <kbd className="px-1.5 py-0.5 rounded border border-[#DDD0BE] dark:border-[#432D1F] bg-[#FFFDF9] dark:bg-[#21150E] font-mono text-[11px] font-semibold">
                ?
              </kbd>
            </button>
          </div>
        </footer>
      </div>

      {/* Consistent 3-Slot Mobile Bottom Navigation Bar (md:hidden, 48px touch targets + safe area) */}
      <nav
        aria-label="Navigasi cepat seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF9] dark:bg-[#21150E] border-t border-[#DDD0BE] dark:border-[#432D1F] shadow-[0_-4px_16px_rgba(31,20,13,0.08)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="px-3 py-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigateView('dashboard')}
            aria-current={currentView === 'dashboard' ? 'page' : undefined}
            className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
              currentView === 'dashboard'
                ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09]'
                : 'text-[#5A4332] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:bg-[#2B1C13]'
            }`}
          >
            <LayoutGrid
              className={`w-4 h-4 ${
                currentView === 'dashboard'
                  ? 'text-[#E2B574] dark:text-[#160E09]'
                  : 'text-[#8C5A1E] dark:text-[#E2B574]'
              }`}
            />
            <span>Beranda</span>
          </button>

          <button
            type="button"
            onClick={handleMobileBottomAdd}
            aria-label={
              currentView === 'quicklinks'
                ? 'Tambah catatan link baru'
                : 'Tambah tautan ke brankas'
            }
            title={
              currentView === 'quicklinks'
                ? 'Tambah catatan link baru'
                : 'Tambah tautan ke brankas'
            }
            className="min-w-[56px] min-h-[48px] px-4 rounded-2xl bg-[#8C5A1E] hover:bg-[#7A4E1D] text-white border border-[#E2B574]/70 dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] dark:text-[#160E09] dark:border-[#F3DEC0] shadow-sm active:scale-95 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FFFDF9] dark:focus-visible:ring-offset-[#21150E] transition-[transform,background-color,box-shadow] duration-150 cursor-pointer touch-manipulation"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => handleNavigateView('quicklinks')}
            aria-current={currentView === 'quicklinks' ? 'page' : undefined}
            className={`min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
              currentView === 'quicklinks'
                ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09]'
                : 'text-[#5A4332] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:bg-[#2B1C13]'
            }`}
          >
            <BookmarkPlus
              className={`w-4 h-4 ${
                currentView === 'quicklinks'
                  ? 'text-[#E2B574] dark:text-[#160E09]'
                  : 'text-[#8C5A1E] dark:text-[#E2B574]'
              }`}
            />
            <span>Catatan Link</span>
          </button>
        </div>
      </nav>

      {/* 3. Modal Form (Add & Edit Link) */}
      <ItemModal
        isOpen={isModalOpen}
        initialData={editingItem}
        currentUser={currentUser}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleSaveItem}
      />

      {/* 4. Pop-up Link Detail Modal (Hash-routed via #/item/:id) */}
      <ItemDetailModal
        isOpen={Boolean(selectedItemForPopup)}
        item={selectedItemForPopup}
        currentUser={currentUser}
        onClose={handleCloseDetailModal}
        onEdit={handleStartEdit}
        onDelete={handleDeleteItem}
        onError={(msg) => showToast(msg, 'error')}
      />

      {/* 5. Keyboard Shortcuts Dialog */}
      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      {/* 6. Toast Notification */}
      <Toast
        id={toast.id}
        message={toast.message}
        type={toast.type}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        duration={toast.duration}
        onClose={() =>
          setToast({
            id: 0,
            message: '',
            type: 'success',
            actionLabel: null,
            onAction: null,
            duration: 3000,
          })
        }
      />
    </div>
  );
}
