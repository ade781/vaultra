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

import * as api from './services/api';
import { WOOD_MEDIA } from './utils/woodTextures';
import {
  Search,
  Plus,
  X,
  LayoutGrid,
  List,
  BookmarkPlus,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';

export default function App() {
  // Navigation View: 'dashboard' | 'quicklinks' | 'login'
  const [currentView, setCurrentView] = useState('dashboard');

  // Theme State ('light' | 'dark')
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('vaultra_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  // Dashboard View Mode ('grid' | 'list')
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('vaultra_view_mode') === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  // Auth State
  const [currentUser, setCurrentUser] = useState(null);

  // Data & Loading States
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Dashboard Search & Privacy Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState('all'); // 'all' | 'public' | 'private'
  const searchInputRef = useRef(null);

  // Sidebar Mobile State
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);

  // Signal to focus QuickLinks capture input from mobile bottom bar '+'
  const [quickLinksFocusSignal, setQuickLinksFocusSignal] = useState(0);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItemForPopup, setSelectedItemForPopup] = useState(null);

  // Toast Notification State (supports optional Undo/action + custom duration)
  const [toast, setToast] = useState({
    message: '',
    type: 'success',
    actionLabel: null,
    onAction: null,
    duration: 3000,
  });

  const showToast = useCallback((message, type = 'success', options = null) => {
    setToast({
      message,
      type,
      actionLabel: options?.actionLabel || null,
      onAction: options?.onAction || null,
      duration: options?.duration || 3000,
    });
  }, []);

  // Sync Theme Class, Dataset & LocalStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('vaultra_theme', theme);
    } catch {
      // Ignore storage failures in private browsing
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleChangeViewMode = useCallback((nextMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem('vaultra_view_mode', nextMode);
    } catch {
      // Ignore storage failures
    }
  }, []);

  // 1. Fetch items
  const loadItems = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getItems();
      setItems(Array.isArray(data) ? data : []);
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
              setCurrentView('login');
            });
          }
        })
        .catch(() => {
          api.logout();
          setCurrentUser(null);
        });
    }
    loadItems();
  }, [loadItems]);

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

  const clearActionToast = useCallback(() => {
    setToast((prev) =>
      prev.actionLabel
        ? {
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
  const handleNavigateView = (view) => {
    clearActionToast();
    startTransition(() => {
      setCurrentView(view);
    });
  };

  const handleNavigateLogin = () => {
    clearActionToast();
    startTransition(() => {
      setCurrentView('login');
    });
  };

  const handleNavigateDashboard = () => {
    clearActionToast();
    startTransition(() => {
      setCurrentView('dashboard');
    });
  };

  // Auth Handlers
  const handleLoginSuccess = (user, meta = null) => {
    startTransition(() => {
      setCurrentUser(user);
      setCurrentView('dashboard');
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
    setItems([]);
    showToast('Anda telah keluar dari akun', 'success');
    loadItems();
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  // Contextual Mobile Bottom Bar '+' Action
  const handleMobileBottomAdd = () => {
    if (currentView === 'quicklinks') {
      setQuickLinksFocusSignal((prev) => prev + 1);
    } else {
      handleOpenAddModal();
    }
  };

  // Open Edit Modal from Pop-up
  const handleStartEdit = (item) => {
    setSelectedItemForPopup(null);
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

  // Handle Delete Item
  const handleDeleteItem = async (id) => {
    try {
      await api.deleteItem(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
      showToast('Tautan berhasil dihapus dari brankas', 'success');
    } catch (err) {
      showToast(err?.message || 'Gagal menghapus tautan', 'error');
      throw err;
    }
  };

  // 4. Keyboard shortcut '/' to focus search on dashboard
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (currentView !== 'dashboard' || isModalOpen || selectedItemForPopup) return;
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (searchQuery) {
          setSearchQuery('');
        } else {
          searchInputRef.current?.blur();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentView, isModalOpen, selectedItemForPopup, searchQuery]);

  // Dashboard filtered items (fast client-side search + privacy filter)
  const hasPrivateItems = useMemo(() => items.some((it) => Boolean(it.isPrivate)), [items]);

  const cleanDashboardItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return items.filter((item) => {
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
  }, [items, searchQuery, privacyFilter]);

  // Empty state mode computation
  const emptyStateMode = searchQuery.trim() || privacyFilter !== 'all' ? 'search' : 'empty';

  const handleResetFilters = () => {
    setSearchQuery('');
    setPrivacyFilter('all');
  };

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
          onOpenAddModal={handleOpenAddModal}
          onToggleSidebar={() => setIsSidebarMobileOpen(true)}
          currentView={currentView}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        {/* Dynamic Page Router */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:py-8">
          {/* View 1: Beranda Brankas */}
          {currentView === 'dashboard' && (
            <div className="space-y-5">
              {/* Compact Woodcraft Atelier Header Strip */}
              <section
                className="w-full rounded-2xl border border-[#8E7458]/60 dark:border-[#9E8264]/50 shadow-sm overflow-hidden relative"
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

                <div className="px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#FAF4EA] leading-tight">
                      Brankas Utama Vaultra
                    </h1>
                    <p className="text-xs sm:text-sm text-[#F3DEC0]/90 mt-1 leading-relaxed">
                      Simpan dan rapikan tautan web, Google Drive, serta akses berbagi Anda.
                    </p>
                  </div>

                  <span className="self-start sm:self-center shrink-0 px-3 py-1.5 rounded-xl bg-[#1F140D]/80 border border-[#E2B574]/40 text-xs font-medium text-[#F3DEC0] inline-flex items-center gap-1.5">
                    <span className="font-mono font-semibold text-[#FAF4EA]">
                      {cleanDashboardItems.length}
                    </span>
                    <span>
                      {searchQuery.trim() || privacyFilter !== 'all'
                        ? `dari ${items.length} Tautan`
                        : 'Tautan Tersimpan'}
                    </span>
                  </span>
                </div>
              </section>

              {/* Fast Client-Side Search Bar, Privacy Filter & Grid/List View Toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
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
                    placeholder="Cari judul tautan, URL, atau pembuat... (tekan /)"
                    className="w-full min-h-[46px] pl-10 pr-12 py-2 rounded-xl border border-[#8E7458] bg-[#FFFDF9] text-sm text-[#1F140D] placeholder-[#6D533E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus:border-[#8C5A1E] dark:border-[#9E8264] dark:bg-[#21150E] dark:text-[#F5EDE0] dark:placeholder-[#BBA289] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] shadow-xs transition-colors duration-100"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 rounded-lg text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#2B1C13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
                      aria-label="Bersihkan pencarian"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 flex-wrap">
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
                          className={`min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-[10px] text-xs font-semibold transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] ${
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

                  {/* Grid / List View Segmented Control */}
                  <div
                    role="group"
                    aria-label="Mode tampilan brankas"
                    className="inline-flex items-center p-0.5 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#8E7458]/75 dark:border-[#9E8264]/75 shrink-0 ml-auto sm:ml-0"
                  >
                    <button
                      type="button"
                      onClick={() => handleChangeViewMode('grid')}
                      aria-pressed={viewMode === 'grid'}
                      aria-label="Tampilan Grid"
                      title="Tampilan Grid"
                      className={`min-w-[44px] min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
                        viewMode === 'grid'
                          ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09] shadow-xs'
                          : 'text-[#5A4332] hover:text-[#1F140D] hover:bg-[#FFFDF9]/80 dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#21150E]/80'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4 shrink-0" />
                      <span className="hidden sm:inline">Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChangeViewMode('list')}
                      aria-pressed={viewMode === 'list'}
                      aria-label="Tampilan Daftar"
                      title="Tampilan Daftar"
                      className={`min-w-[44px] min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation ${
                        viewMode === 'list'
                          ? 'bg-[#26180F] text-[#FAF4EA] dark:bg-[#E2B574] dark:text-[#160E09] shadow-xs'
                          : 'text-[#5A4332] hover:text-[#1F140D] hover:bg-[#FFFDF9]/80 dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#21150E]/80'
                      }`}
                    >
                      <List className="w-4 h-4 shrink-0" />
                      <span className="hidden sm:inline">Daftar</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Error Alert */}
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

              {/* Loading State */}
              {loading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#5A4332] dark:text-[#D6C3AE]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E] dark:text-[#E2B574]" />
                    <span>Memuat tautan brankas...</span>
                  </div>
                  {viewMode === 'list' ? (
                    <div className="flex flex-col gap-2.5" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((idx) => (
                        <div
                          key={idx}
                          className="h-16 rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] px-4 flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <div className="w-9 h-9 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] shrink-0" />
                            <div className="space-y-2 flex-1 max-w-md">
                              <div className="h-3.5 bg-[#EFE6D8] dark:bg-[#2B1C13] rounded-md w-2/3" />
                              <div className="h-3 bg-[#F7F2EA] dark:bg-[#160E09] rounded-md w-1/3" />
                            </div>
                          </div>
                          <div className="h-7 w-20 bg-[#EFE6D8] dark:bg-[#2B1C13] rounded-lg shrink-0" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-hidden="true">
                      {[1, 2, 3, 4, 5, 6].map((idx) => (
                        <div
                          key={idx}
                          className="h-44 rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] p-5 flex flex-col justify-between"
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
                  )}
                </div>
              )}

              {/* Empty State */}
              {!loading && !error && cleanDashboardItems.length === 0 && (
                <EmptyState
                  mode={emptyStateMode}
                  searchQuery={searchQuery}
                  onResetFilter={handleResetFilters}
                  onOpenAddModal={handleOpenAddModal}
                />
              )}

              {/* Links Grid / List */}
              {!loading && !error && cleanDashboardItems.length > 0 && (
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
                        viewMode={viewMode}
                        onNotify={showToast}
                        onClick={(clickedItem) => setSelectedItemForPopup(clickedItem)}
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
          <div className="max-w-6xl mx-auto px-4">
            <p className="font-medium text-[#5A4332] dark:text-[#D6C3AE]">
              Vaultra. Brankas Tautan dan Catatan Kayu.
            </p>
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

      {/* 4. Pop-up Link Detail Modal */}
      <ItemDetailModal
        isOpen={Boolean(selectedItemForPopup)}
        item={selectedItemForPopup}
        currentUser={currentUser}
        onClose={() => setSelectedItemForPopup(null)}
        onEdit={handleStartEdit}
        onDelete={handleDeleteItem}
        onError={(msg) => showToast(msg, 'error')}
      />

      {/* 5. Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        duration={toast.duration}
        onClose={() =>
          setToast({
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
