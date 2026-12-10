import React, { useState, useEffect, useCallback, useMemo, useRef, startTransition } from 'react';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import DashboardView from './components/vault/DashboardView';
import ItemModal from './components/vault/ItemModal';
import ItemDetailModal from './components/vault/ItemDetailModal';
import QuickLinksPage from './components/quicklinks/QuickLinksPage';
import LoginPage from './components/auth/LoginPage';
import AdminUsersPanel from './components/admin/AdminUsersPanel';
import Toast from './components/ui/Toast';
import ShortcutsModal from './components/ui/ShortcutsModal';

import * as api from './services/api';
import { useAppRoute } from './hooks/useAppRoute';
import { useTheme } from './hooks/useTheme';
import { useVaultItems } from './hooks/useVaultItems';
import { extractStandaloneUrl, suggestTitleFromUrl } from './utils/linkHelpers';
import { WOOD_MEDIA } from './utils/woodTextures';

const EMPTY_TOAST = {
  id: 0,
  message: '',
  type: 'success',
  actionLabel: null,
  onAction: null,
  duration: 3000,
};

export default function App() {
  const { route, navigate, goBackOr } = useAppRoute();
  const currentView = route.view;
  const { theme, toggleTheme } = useTheme();

  const [currentUser, setCurrentUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState('all');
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

  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);
  const [quickLinksFocusSignal, setQuickLinksFocusSignal] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [toast, setToast] = useState(EMPTY_TOAST);

  const searchInputRef = useRef(null);
  const gChordTimerRef = useRef(null);
  const gChordActiveRef = useRef(false);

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

  const clearActionToast = useCallback(() => {
    setToast((prev) => (prev.actionLabel ? EMPTY_TOAST : prev));
  }, []);

  const {
    items,
    totalItems,
    hasMore,
    loading,
    loadingMore,
    error,
    loadItems,
    loadMoreItems,
    saveItem,
    deleteItem,
  } = useVaultItems({ showToast });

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

  // Initial Auth & Items Fetch
  useEffect(() => {
    const savedUser = api.getCurrentUser();
    if (savedUser) {
      setCurrentUser(savedUser);
      api
        .getMe()
        .then((user) => {
          setCurrentUser(user);
          if (user.isInitial && user.role === 'admin') {
            startTransition(() => navigate('login', null, { replace: true }));
          }
        })
        .catch(() => {
          api.logout();
          setCurrentUser(null);
        });
    }
    loadItems();
  }, [loadItems, navigate]);

  // Listen to 401 session expiry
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

  const handleNavigateView = useCallback(
    (view) => {
      clearActionToast();
      startTransition(() => navigate(view));
    },
    [clearActionToast, navigate]
  );

  const handleNavigateLogin = useCallback(() => {
    clearActionToast();
    startTransition(() => navigate('login'));
  }, [clearActionToast, navigate]);

  const handleNavigateDashboard = useCallback(() => {
    clearActionToast();
    startTransition(() => navigate('dashboard'));
  }, [clearActionToast, navigate]);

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
      if (currentView === 'admin') {
        navigate('dashboard', null, { replace: true });
      }
    });
    showToast('Anda telah keluar dari akun', 'success');
    loadItems();
  };

  const handleOpenAddModal = useCallback((prefill = null) => {
    setEditingItem(prefill);
    setIsModalOpen(true);
  }, []);

  const handleMobileBottomAdd = () => {
    if (currentView === 'quicklinks') {
      setQuickLinksFocusSignal((prev) => prev + 1);
    } else {
      handleOpenAddModal(null);
    }
  };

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

  const handleStartEdit = (item) => {
    navigate('dashboard', null, { replace: true });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const selectedItemForPopup = useMemo(() => {
    if (route.itemId == null) return null;
    return items.find((it) => it.id === route.itemId) || null;
  }, [items, route.itemId]);

  // Global Keyboard Shortcuts ('/', 'n', 'g b', 'g c', '?')
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (currentView === 'login' || isModalOpen || selectedItemForPopup || isShortcutsOpen) return;

      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.activeElement?.isContentEditable;

      if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        if (searchQuery) setSearchQuery('');
        else searchInputRef.current?.blur();
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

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

  // Paste-to-Add URL shortcut on Dashboard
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

      const extractedUrl = extractStandaloneUrl(e.clipboardData?.getData('text/plain'));
      if (!extractedUrl) return;

      e.preventDefault();
      handleOpenAddModal({ url: extractedUrl, title: suggestTitleFromUrl(extractedUrl) });
      showToast('URL terdeteksi dari papan klip - siap disimpan', 'success');
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [
    currentView,
    isModalOpen,
    selectedItemForPopup,
    isShortcutsOpen,
    handleOpenAddModal,
    showToast,
  ]);

  const hasPrivateItems = useMemo(() => items.some((it) => Boolean(it.isPrivate)), [items]);

  const filteredItems = useMemo(() => {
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

  const handleResetFilters = () => {
    setSearchQuery('');
    setPrivacyFilter('all');
  };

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
    <div className="min-h-screen bg-[#F3EEE6] text-[#1E1713] dark:bg-[#0F1114] dark:text-[#F4F1EC] flex flex-col md:flex-row relative">
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 vaultra-canvas" />

      {/* Curated Woodcraft Backdrops (Light: Warm Linen Scrim | Dark: Obsidian Scrim) */}
      {theme === 'dark' ? (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              currentView === 'dashboard' ? 'opacity-32' : 'opacity-0'
            }`}
            style={{
              backgroundImage: `url(${WOOD_MEDIA.dashboardWalnut})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              currentView !== 'dashboard' ? 'opacity-38' : 'opacity-0'
            }`}
            style={{
              backgroundImage: `url(${WOOD_MEDIA.archiveStudy})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(15, 17, 20, 0.72) 0%, rgba(15, 17, 20, 0.80) 56%, rgba(11, 13, 16, 0.88) 100%)',
            }}
          />
        </div>
      ) : (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              currentView === 'dashboard' ? 'opacity-38' : 'opacity-0'
            }`}
            style={{
              backgroundImage: `url(${WOOD_MEDIA.lightDashboard})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            className={`absolute inset-0 transition-opacity duration-300 ${
              currentView !== 'dashboard' ? 'opacity-42' : 'opacity-0'
            }`}
            style={{
              backgroundImage: `url(${WOOD_MEDIA.lightArchive})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(243, 238, 230, 0.62) 0%, rgba(241, 235, 226, 0.68) 56%, rgba(235, 228, 217, 0.76) 100%)',
            }}
          />
        </div>
      )}

      <Sidebar
        user={currentUser}
        currentView={currentView}
        onNavigateView={handleNavigateView}
        onNavigateLogin={handleNavigateLogin}
        onLogout={handleLogout}
        isOpenMobile={isSidebarMobileOpen}
        onCloseMobile={() => setIsSidebarMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 z-10">
        <Navbar
          onOpenAddModal={() => handleOpenAddModal(null)}
          onToggleSidebar={() => setIsSidebarMobileOpen(true)}
          currentView={currentView}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:py-8">
          {currentView === 'dashboard' && (
            <DashboardView
              items={items}
              filteredItems={filteredItems}
              totalItems={totalItems}
              hasMore={hasMore}
              loading={loading}
              loadingMore={loadingMore}
              error={error}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchInputRef={searchInputRef}
              hasPrivateItems={hasPrivateItems}
              privacyFilter={privacyFilter}
              onPrivacyFilterChange={setPrivacyFilter}
              sortBy={sortBy}
              onSortChange={handleSortChange}
              viewMode={viewMode}
              onViewModeChange={handleViewModeChange}
              onRetry={loadItems}
              onLoadMore={loadMoreItems}
              onResetFilters={handleResetFilters}
              onOpenAddModal={handleOpenAddModal}
              onSelectItem={handleSelectItem}
              onNotify={showToast}
            />
          )}

          {currentView === 'quicklinks' && (
            <QuickLinksPage
              currentUser={currentUser}
              showToast={showToast}
              focusCaptureSignal={quickLinksFocusSignal}
              onNavigateLogin={handleNavigateLogin}
              onPromoteToVault={(prefill) => handleOpenAddModal(prefill)}
            />
          )}

          {currentView === 'admin' && (
            <AdminUsersPanel currentUser={currentUser} showToast={showToast} />
          )}
        </main>

        <footer className="border-t border-[#DFD5C6] dark:border-[#2A2E37] bg-[#EFE9DF]/90 dark:bg-[#15171B]/95 py-5 mb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mb-0 text-center text-xs text-[#5B4D42] dark:text-[#9E9B94] mt-auto relative">
          <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2">
            <p className="font-medium text-[#5B4D42] dark:text-[#9E9B94]">
              Vaultra. Brankas Tautan dan Catatan Kayu.
            </p>
            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 text-[#746457] hover:text-[#1E1713] dark:text-[#8C8984] dark:hover:text-[#F4F1EC] transition-colors duration-100 cursor-pointer rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
            >
              <span>Pintasan keyboard</span>
              <kbd className="px-1.5 py-0.5 rounded border border-[#DFD5C6] dark:border-[#2A2E37] bg-[#FFFDF9] dark:bg-[#1B1E24] font-mono text-[11px] font-semibold text-[#5B4D42] dark:text-[#B8B3AA]">
                ?
              </kbd>
            </button>
          </div>
        </footer>
      </div>

      <MobileBottomNav
        currentView={currentView}
        onNavigateView={handleNavigateView}
        onMobileAdd={handleMobileBottomAdd}
      />

      <ItemModal
        isOpen={isModalOpen}
        initialData={editingItem}
        currentUser={currentUser}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={saveItem}
      />

      <ItemDetailModal
        isOpen={Boolean(selectedItemForPopup)}
        item={selectedItemForPopup}
        currentUser={currentUser}
        onClose={handleCloseDetailModal}
        onEdit={handleStartEdit}
        onDelete={deleteItem}
        onError={(msg) => showToast(msg, 'error')}
      />

      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />

      <Toast
        id={toast.id}
        message={toast.message}
        type={toast.type}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        duration={toast.duration}
        onClose={() => setToast(EMPTY_TOAST)}
      />
    </div>
  );
}
