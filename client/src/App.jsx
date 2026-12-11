import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  startTransition,
  Suspense,
} from 'react';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ErrorBoundary from './components/layout/ErrorBoundary';
import DashboardView from './components/vault/DashboardView';
import Toast from './components/ui/Toast';
import WoodcraftLoader from './components/ui/WoodcraftLoader';

import * as api from './services/api';
import { useAppRoute } from './hooks/useAppRoute';
import { useTheme } from './hooks/useTheme';
import { useVaultItems } from './hooks/useVaultItems';
import {
  extractStandaloneUrl,
  extractFirstUrlInText,
  suggestTitleFromUrl,
} from './utils/linkHelpers';
import { copyToClipboardSafe } from './utils/clipboardHelper';
import { WOOD_MEDIA } from './utils/woodTextures';
import lazyWithRetry from './utils/lazyWithRetry';

const LoginPage = lazyWithRetry(() => import('./components/auth/LoginPage'), 'LoginPage');
const QuickLinksPage = lazyWithRetry(
  () => import('./components/quicklinks/QuickLinksPage'),
  'QuickLinksPage'
);
const AdminUsersPanel = lazyWithRetry(
  () => import('./components/admin/AdminUsersPanel'),
  'AdminUsersPanel'
);
const ItemModal = lazyWithRetry(() => import('./components/vault/ItemModal'), 'ItemModal');
const ItemDetailModal = lazyWithRetry(
  () => import('./components/vault/ItemDetailModal'),
  'ItemDetailModal'
);
const ShortcutsModal = lazyWithRetry(
  () => import('./components/ui/ShortcutsModal'),
  'ShortcutsModal'
);
const AccountSettingsModal = lazyWithRetry(
  () => import('./components/ui/AccountSettingsModal'),
  'AccountSettingsModal'
);
const CommandPalette = lazyWithRetry(
  () => import('./components/ui/CommandPalette'),
  'CommandPalette'
);

function PageFallback({ fullScreen = false }) {
  return (
    <WoodcraftLoader
      fullScreen={fullScreen}
      size={fullScreen ? 'lg' : 'md'}
      label="Memuat ruang kerja..."
      className={fullScreen ? '' : 'min-h-[52vh]'}
    />
  );
}

function ModalFallback() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1713]/55 dark:bg-[#0A0806]/78">
      <WoodcraftLoader size="sm" label="Memuat jendela..." />
    </div>
  );
}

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
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [accountSettingsTab, setAccountSettingsTab] = useState('profile');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [deepLinkedItem, setDeepLinkedItem] = useState(null);
  const [toast, setToast] = useState(EMPTY_TOAST);

  const searchInputRef = useRef(null);
  const gChordTimerRef = useRef(null);
  const gChordActiveRef = useRef(false);
  const closingItemIdRef = useRef(null);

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
    serverHasAnyPrivate,
    loading,
    loadingMore,
    error,
    loadItems,
    loadMoreItems,
    saveItem,
    deleteItem,
    flushPendingDeletesNow,
    purgePrivateItemsFromState,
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
    if (savedUser?.isInitial && savedUser?.role === 'admin') {
      setCurrentUser(savedUser);
      startTransition(() => navigate('login', null, { replace: true }));
      api
        .getMe()
        .then((user) => {
          setCurrentUser(user);
          if (!(user.isInitial && user.role === 'admin')) {
            loadItems();
          }
        })
        .catch(() => {
          api.logout();
          setCurrentUser(null);
          purgePrivateItemsFromState();
          loadItems();
        });
      return;
    }

    if (savedUser) {
      setCurrentUser(savedUser);
      api
        .getMe()
        .then((user) => {
          setCurrentUser(user);
          if (user.isInitial && user.role === 'admin') {
            purgePrivateItemsFromState();
            startTransition(() => navigate('login', null, { replace: true }));
          }
        })
        .catch(() => {
          api.logout();
          setCurrentUser(null);
          purgePrivateItemsFromState();
          loadItems();
        });
    }
    loadItems();
  }, [loadItems, navigate, purgePrivateItemsFromState]);

  // Listen to 401 session expiry
  useEffect(() => {
    const handleUnauthorized = () => {
      api.logout();
      purgePrivateItemsFromState();
      setDeepLinkedItem((prev) => (prev?.isPrivate ? null : prev));
      startTransition(() => {
        setCurrentUser(null);
        setPrivacyFilter('all');
        if (currentView === 'admin') {
          navigate('dashboard', null, { replace: true });
        }
      });
      showToast('Sesi login telah berakhir. Silakan masuk kembali.', 'error');
      loadItems();
    };
    window.addEventListener('vaultra:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('vaultra:unauthorized', handleUnauthorized);
  }, [currentView, loadItems, navigate, purgePrivateItemsFromState, showToast]);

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
    if (!api.getCurrentUser() && currentUser) {
      setCurrentUser(null);
      purgePrivateItemsFromState();
      loadItems();
    }
    startTransition(() => navigate('dashboard'));
  }, [clearActionToast, currentUser, loadItems, navigate, purgePrivateItemsFromState]);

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
    flushPendingDeletesNow();
    api.logout();
    purgePrivateItemsFromState();
    setDeepLinkedItem((prev) => (prev?.isPrivate ? null : prev));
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

  const handleOpenAccountSettings = useCallback(
    (tab = 'profile') => {
      setAccountSettingsTab(currentUser ? tab : 'backup');
      setIsAccountSettingsOpen(true);
    },
    [currentUser]
  );

  const handleUserUpdated = useCallback(
    (updatedUser) => {
      if (!updatedUser) return;
      setCurrentUser(updatedUser);
      setDeepLinkedItem((prev) =>
        prev && prev.ownerId != null && prev.ownerId === updatedUser.id
          ? { ...prev, creator: updatedUser.name || updatedUser.username }
          : prev
      );
      loadItems();
    },
    [loadItems]
  );

  const handleImportItems = useCallback(
    async (parsedItems, guestCreator = '') => {
      if (!Array.isArray(parsedItems) || parsedItems.length === 0) {
        return { importedCount: 0, failedCount: 0 };
      }

      const resolvedGuestCreator = String(guestCreator || parsedItems[0]?.creator || '').trim();
      const batchPayload = parsedItems.map((it) => {
        const isPrivate = Boolean(currentUser && it.isPrivate);
        const payload = {
          title: it.title,
          url: it.url,
          isPrivate,
          sharedWith: isPrivate ? it.sharedWith || null : null,
          sourceEmail: it.sourceEmail || null,
        };
        if (!currentUser) {
          payload.creator = it.creator || resolvedGuestCreator;
        }
        return payload;
      });

      let importedCount = 0;
      let failedCount = 0;

      try {
        const res = await api.importItems(batchPayload, resolvedGuestCreator);
        importedCount =
          typeof res?.importedCount === 'number' ? res.importedCount : batchPayload.length;
        failedCount = typeof res?.failedCount === 'number' ? res.failedCount : 0;
      } catch (batchErr) {
        if (batchErr?.status === 404) {
          for (const payload of batchPayload) {
            try {
              await api.createItem(payload);
              importedCount += 1;
            } catch {
              failedCount += 1;
            }
          }
        } else {
          showToast(batchErr?.message || 'Gagal mengimpor tautan ke brankas', 'error');
          throw batchErr;
        }
      }

      await loadItems();

      if (importedCount > 0 && failedCount === 0) {
        showToast(`${importedCount} tautan berhasil diimpor ke brankas`, 'success');
      } else if (importedCount > 0 && failedCount > 0) {
        showToast(
          `${importedCount} tautan berhasil diimpor, ${failedCount} gagal diproses`,
          'success'
        );
      } else if (failedCount > 0) {
        showToast('Gagal mengimpor tautan ke brankas', 'error');
        throw new Error('Gagal mengimpor tautan ke brankas.');
      }

      return { importedCount, failedCount };
    },
    [currentUser, loadItems, showToast]
  );

  const handleCopyItemUrl = useCallback(
    async (item) => {
      if (!item?.url) return false;
      const copied = await copyToClipboardSafe(item.url);
      if (copied) {
        showToast('Tautan tersalin', 'success');
      } else {
        showToast('Gagal menyalin tautan', 'error');
      }
      return copied;
    },
    [showToast]
  );

  // PWA Web Share Target (?share_url=...&share_text=...&share_title=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawShareUrl = params.get('share_url') || '';
    const rawShareText = params.get('share_text') || '';
    const rawShareTitle = (params.get('share_title') || '').trim();

    if (!rawShareUrl && !rawShareText && !rawShareTitle) return;

    const sharedUrl =
      extractStandaloneUrl(rawShareUrl) ||
      extractFirstUrlInText(rawShareUrl) ||
      extractStandaloneUrl(rawShareText) ||
      extractFirstUrlInText(rawShareText);

    params.delete('share_url');
    params.delete('share_text');
    params.delete('share_title');
    const remainingSearch = params.toString();
    const nextUrl = `${window.location.pathname}${remainingSearch ? `?${remainingSearch}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);

    if (sharedUrl) {
      handleOpenAddModal({
        title: rawShareTitle || suggestTitleFromUrl(sharedUrl),
        url: sharedUrl,
      });
      showToast('Tautan diterima dari menu berbagi - siap disimpan', 'success');
    }
  }, [handleOpenAddModal, showToast]);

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
      closingItemIdRef.current = null;
      navigate('dashboard', clickedItem.id);
    },
    [navigate]
  );

  const handleCloseDetailModal = useCallback(() => {
    closingItemIdRef.current = route.itemId;
    setDeepLinkedItem(null);
    goBackOr('dashboard');
  }, [goBackOr, route.itemId]);

  const handleStartEdit = (item) => {
    closingItemIdRef.current = route.itemId;
    setDeepLinkedItem(null);
    navigate('dashboard', null, { replace: true });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const localMatchedItem = useMemo(() => {
    if (route.itemId == null) return null;
    return items.find((it) => it.id === route.itemId) || null;
  }, [items, route.itemId]);

  // Direct /item/:id deep-link fallback when item is outside currently loaded page
  useEffect(() => {
    if (route.itemId == null) {
      closingItemIdRef.current = null;
      setDeepLinkedItem(null);
      return;
    }

    if (closingItemIdRef.current != null && closingItemIdRef.current !== route.itemId) {
      closingItemIdRef.current = null;
    }

    if (
      localMatchedItem ||
      closingItemIdRef.current === route.itemId ||
      currentView === 'login' ||
      (currentUser?.isInitial && currentUser?.role === 'admin')
    ) {
      return;
    }

    if (deepLinkedItem?.id === route.itemId) {
      return;
    }

    let cancelled = false;
    api
      .getItemById(route.itemId)
      .then((fetched) => {
        if (!cancelled && fetched && typeof fetched === 'object') {
          setDeepLinkedItem(fetched);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setDeepLinkedItem(null);
        if (err?.status === 403 || err?.status === 404) {
          showToast(
            err?.message || 'Tautan tidak ditemukan atau Anda tidak memiliki akses.',
            'error'
          );
          navigate('dashboard', null, { replace: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    currentUser,
    currentView,
    deepLinkedItem?.id,
    localMatchedItem,
    navigate,
    route.itemId,
    showToast,
  ]);

  const selectedItemForPopup =
    localMatchedItem || (deepLinkedItem?.id === route.itemId ? deepLinkedItem : null);

  const handleSaveItemModal = useCallback(
    async (formData, id) => {
      const saved = await saveItem(formData, id);
      if (saved && id && deepLinkedItem?.id === id) {
        setDeepLinkedItem(saved);
      }
      return saved;
    },
    [deepLinkedItem?.id, saveItem]
  );

  const handleDeleteDetailItem = useCallback(
    (id) => {
      closingItemIdRef.current = id;
      const fallback = selectedItemForPopup?.id === id ? selectedItemForPopup : null;
      setDeepLinkedItem(null);
      deleteItem(id, fallback);
    },
    [deleteItem, selectedItemForPopup]
  );

  // Global Keyboard Shortcuts ('Ctrl+K', '/', 'n', 'g b', 'g c', '?')
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (currentView === 'login') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (
        isModalOpen ||
        selectedItemForPopup ||
        isShortcutsOpen ||
        isCommandPaletteOpen ||
        isAccountSettingsOpen
      ) {
        return;
      }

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
    isCommandPaletteOpen,
    isAccountSettingsOpen,
    searchQuery,
    handleNavigateView,
    handleOpenAddModal,
  ]);

  // Paste-to-Add URL shortcut on Dashboard
  useEffect(() => {
    const handlePaste = (e) => {
      if (
        currentView !== 'dashboard' ||
        isModalOpen ||
        selectedItemForPopup ||
        isShortcutsOpen ||
        isCommandPaletteOpen ||
        isAccountSettingsOpen
      ) {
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
    isCommandPaletteOpen,
    isAccountSettingsOpen,
    handleOpenAddModal,
    showToast,
  ]);

  const hasPrivateItems = useMemo(
    () => Boolean(serverHasAnyPrivate || items.some((it) => Boolean(it.isPrivate))),
    [items, serverHasAnyPrivate]
  );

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
      <Suspense fallback={<PageFallback fullScreen />}>
        <LoginPage
          onBack={handleNavigateDashboard}
          onLoginSuccess={handleLoginSuccess}
          initialAdminUser={initialAdminUser}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3EEE6] text-[#1E1713] dark:bg-[#110E0C] dark:text-[#F4F1EC] flex flex-col md:flex-row relative">
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 vaultra-canvas" />

      {/* Curated Woodcraft Backdrops (Light: Warm Honey Oak | Dark: Smoked Walnut) - 1000ms Cross-Fade */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            currentView === 'dashboard' ? 'opacity-75' : 'opacity-0'
          }`}
          style={{
            backgroundImage: `url(${WOOD_MEDIA.dashboardWalnut})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            currentView !== 'dashboard' ? 'opacity-78' : 'opacity-0'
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
              'linear-gradient(180deg, rgba(16, 11, 8, 0.28) 0%, rgba(14, 10, 7, 0.42) 55%, rgba(10, 7, 5, 0.66) 100%)',
          }}
        />
      </div>

      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            currentView === 'dashboard' ? 'opacity-76' : 'opacity-0'
          }`}
          style={{
            backgroundImage: `url(${WOOD_MEDIA.lightDashboard})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div
          className={`absolute inset-0 transition-opacity duration-300 ${
            currentView !== 'dashboard' ? 'opacity-80' : 'opacity-0'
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
              'linear-gradient(180deg, rgba(242, 234, 222, 0.18) 0%, rgba(238, 229, 215, 0.26) 55%, rgba(230, 219, 203, 0.36) 100%)',
          }}
        />
      </div>

      <Sidebar
        user={currentUser}
        currentView={currentView}
        onNavigateView={handleNavigateView}
        onNavigateLogin={handleNavigateLogin}
        onLogout={handleLogout}
        onOpenAccountSettings={() => handleOpenAccountSettings(currentUser ? 'profile' : 'backup')}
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
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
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
            <Suspense fallback={<PageFallback />}>
              <QuickLinksPage
                currentUser={currentUser}
                showToast={showToast}
                focusCaptureSignal={quickLinksFocusSignal}
                onNavigateLogin={handleNavigateLogin}
                onPromoteToVault={(prefill) => handleOpenAddModal(prefill)}
              />
            </Suspense>
          )}

          {currentView === 'admin' && (
            <Suspense fallback={<PageFallback />}>
              <AdminUsersPanel currentUser={currentUser} showToast={showToast} />
            </Suspense>
          )}
        </main>

        <footer className="relative overflow-hidden border-t border-[#DFD3C3] dark:border-[#332B25] bg-[#EFE8DC] dark:bg-[#171311] py-5 mb-[calc(4.5rem+env(safe-area-inset-bottom))] md:mb-0 text-center text-xs text-[#5B4B3E] dark:text-[#C4B9AE] mt-auto">
          {/* Panoramic Woodcraft Beam Backdrop matching Navbar */}
          <div
            aria-hidden="true"
            className="opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] absolute inset-0 pointer-events-none z-0"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(247, 242, 234, 0.38) 0%, rgba(244, 237, 226, 0.28) 50%, rgba(247, 242, 234, 0.38) 100%), url(${WOOD_MEDIA.navbarLight})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            aria-hidden="true"
            className="opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] absolute inset-0 pointer-events-none z-0"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(20, 15, 12, 0.38) 0%, rgba(18, 14, 11, 0.28) 50%, rgba(20, 15, 12, 0.38) 100%), url(${WOOD_MEDIA.navbarDark})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[2px] opacity-80 dark:opacity-70 pointer-events-none z-10"
            style={{
              backgroundImage: `url(${WOOD_MEDIA.cedar})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />

          <div className="relative z-10 max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2">
            <p className="font-medium text-[#5B4B3E] dark:text-[#C4B9AE]">
              Vaultra. Brankas Tautan dan Catatan Kayu.
            </p>
            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 text-[#5B4B3E] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] transition-colors duration-100 cursor-pointer rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
            >
              <span>Pintasan keyboard</span>
              <kbd className="px-1.5 py-0.5 rounded border border-[#DFD3C3] dark:border-[#332B25] bg-[#FFFDF9] dark:bg-[#201B18] font-mono text-[11px] font-semibold text-[#5B4B3E] dark:text-[#C4B9AE]">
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

      {isModalOpen && (
        <ErrorBoundary
          modal
          onClose={() => {
            setIsModalOpen(false);
            setEditingItem(null);
          }}
        >
          <Suspense fallback={<ModalFallback />}>
            <ItemModal
              isOpen={isModalOpen}
              initialData={editingItem}
              currentUser={currentUser}
              onClose={() => {
                setIsModalOpen(false);
                setEditingItem(null);
              }}
              onSubmit={handleSaveItemModal}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {Boolean(selectedItemForPopup) && (
        <ErrorBoundary modal onClose={handleCloseDetailModal}>
          <Suspense fallback={<ModalFallback />}>
            <ItemDetailModal
              isOpen={Boolean(selectedItemForPopup)}
              item={selectedItemForPopup}
              currentUser={currentUser}
              onClose={handleCloseDetailModal}
              onEdit={handleStartEdit}
              onDelete={handleDeleteDetailItem}
              onError={(msg) => showToast(msg, 'error')}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {isShortcutsOpen && (
        <ErrorBoundary modal onClose={() => setIsShortcutsOpen(false)}>
          <Suspense fallback={<ModalFallback />}>
            <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {isAccountSettingsOpen && (
        <ErrorBoundary modal onClose={() => setIsAccountSettingsOpen(false)}>
          <Suspense fallback={<ModalFallback />}>
            <AccountSettingsModal
              isOpen={isAccountSettingsOpen}
              onClose={() => setIsAccountSettingsOpen(false)}
              currentUser={currentUser}
              items={items}
              totalItems={totalItems}
              onUserUpdated={handleUserUpdated}
              onImportItems={handleImportItems}
              showToast={showToast}
              initialTab={accountSettingsTab}
            />
          </Suspense>
        </ErrorBoundary>
      )}

      {isCommandPaletteOpen && (
        <ErrorBoundary modal onClose={() => setIsCommandPaletteOpen(false)}>
          <Suspense fallback={<ModalFallback />}>
            <CommandPalette
              isOpen={isCommandPaletteOpen}
              onClose={() => setIsCommandPaletteOpen(false)}
              items={items}
              currentUser={currentUser}
              currentView={currentView}
              theme={theme}
              onSelectItem={handleSelectItem}
              onCopyItemUrl={handleCopyItemUrl}
              onNavigateView={handleNavigateView}
              onOpenAddModal={() => handleOpenAddModal(null)}
              onOpenAccountSettings={() =>
                handleOpenAccountSettings(currentUser ? 'profile' : 'backup')
              }
              onToggleTheme={toggleTheme}
              onOpenShortcuts={() => setIsShortcutsOpen(true)}
            />
          </Suspense>
        </ErrorBoundary>
      )}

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
