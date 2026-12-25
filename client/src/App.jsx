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
import AppBackdrop from './components/layout/AppBackdrop';
import AppFooter from './components/layout/AppFooter';
import DashboardView from './components/vault/DashboardView';
import Toast from './components/ui/Toast';
import WoodcraftLoader from './components/ui/WoodcraftLoader';

import * as api from './services/api';
import { useAppRoute } from './hooks/useAppRoute';
import { useTheme } from './hooks/useTheme';
import { useVaultItems } from './hooks/useVaultItems';
import { useWoodBackdrop } from './hooks/useWoodBackdrop';
import { useAuthSession } from './hooks/useAuthSession';
import { useDeepLinkedItem } from './hooks/useDeepLinkedItem';
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts';
import { useGroups } from './hooks/useGroups';
import { copyToClipboardSafe } from './utils/clipboardHelper';
import { getCardStyleForBucket } from './utils/cardRotation';
import lazyWithRetry from './utils/lazyWithRetry';

const LoginPage = lazyWithRetry(() => import('./components/auth/LoginPage'), 'LoginPage');
const QuickLinksPage = lazyWithRetry(
  () => import('./components/quicklinks/QuickLinksPage'),
  'QuickLinksPage'
);
const FilesPage = lazyWithRetry(
  () => import('./components/files/FilesPage'),
  'FilesPage'
);
const GroupsPage = lazyWithRetry(
  () => import('./components/groups/GroupsPage'),
  'GroupsPage'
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
  const { minuteBucket, backdrops } = useWoodBackdrop();
  const activeCardStyle = useMemo(() => getCardStyleForBucket(minuteBucket), [minuteBucket]);

  const [searchQuery, setSearchQuery] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState('all');
  const [groupFilterId, setGroupFilterId] = useState('');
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
  const [loginIntroDone, setLoginIntroDone] = useState(false);
  const [toast, setToast] = useState(EMPTY_TOAST);

  useEffect(() => {
    if (currentView !== 'login') {
      setLoginIntroDone(false);
    }
  }, [currentView]);

  // Reset mobile drawer state when crossing back to desktop breakpoint so body scroll-lock never sticks
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (e) => {
      if (e.matches) setIsSidebarMobileOpen(false);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const handleLoginIntroComplete = useCallback(() => {
    setLoginIntroDone(true);
  }, []);

  const searchInputRef = useRef(null);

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

  const resetPrivacyFilter = useCallback(() => {
    setPrivacyFilter('all');
    setGroupFilterId('');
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

  const { currentUser, setCurrentUser, handleLoginSuccess, handleLogout, handleUserUpdated } =
    useAuthSession({
      currentView,
      navigate,
      loadItems,
      purgePrivateItemsFromState,
      flushPendingDeletesNow,
      showToast,
      onResetPrivacyFilter: resetPrivacyFilter,
    });

  const {
    groups,
    loading: groupsLoading,
    error: groupsError,
    loadGroups,
  } = useGroups({ currentUser });

  const handleGroupsChanged = useCallback(() => {
    loadItems();
  }, [loadItems]);

  const {
    selectedItemForPopup,
    handleSelectItem,
    handleCloseDetailModal,
    markClosingItem,
    syncSavedDeepLinkedItem,
  } = useDeepLinkedItem({
    routeItemId: route.itemId,
    items,
    currentView,
    currentUser,
    navigate,
    goBackOr,
    showToast,
  });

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
  }, [clearActionToast, currentUser, loadItems, navigate, purgePrivateItemsFromState, setCurrentUser]);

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

  const handleToggleCommandPalette = useCallback(() => {
    setIsCommandPaletteOpen((prev) => !prev);
  }, []);

  const handleOpenShortcuts = useCallback(() => {
    setIsShortcutsOpen(true);
  }, []);

  useGlobalShortcuts({
    currentView,
    isAnyModalOpen: Boolean(
      isModalOpen ||
        selectedItemForPopup ||
        isShortcutsOpen ||
        isCommandPaletteOpen ||
        isAccountSettingsOpen
    ),
    searchQuery,
    setSearchQuery,
    searchInputRef,
    onToggleCommandPalette: handleToggleCommandPalette,
    onNavigateView: handleNavigateView,
    onOpenAddModal: handleOpenAddModal,
    onOpenShortcuts: handleOpenShortcuts,
    showToast,
  });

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
      showToast(copied ? 'Tautan tersalin' : 'Gagal menyalin tautan', copied ? 'success' : 'error');
      return copied;
    },
    [showToast]
  );

  const handleMobileBottomAdd = () => {
    if (currentView === 'quicklinks') {
      setQuickLinksFocusSignal((prev) => prev + 1);
    } else {
      handleOpenAddModal(null);
    }
  };

  const handleStartEdit = (item) => {
    markClosingItem(route.itemId);
    navigate('dashboard', null, { replace: true });
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSaveItemModal = useCallback(
    async (formData, id) => {
      const saved = await saveItem(formData, id);
      syncSavedDeepLinkedItem(saved, id);
      return saved;
    },
    [saveItem, syncSavedDeepLinkedItem]
  );

  const handleDeleteDetailItem = useCallback(
    (id) => {
      const fallback = selectedItemForPopup?.id === id ? selectedItemForPopup : null;
      markClosingItem(id);
      deleteItem(id, fallback);
    },
    [deleteItem, markClosingItem, selectedItemForPopup]
  );

  const hasPrivateItems = useMemo(() => {
    if (items.some((it) => Boolean(it.isPrivate))) return true;
    return Boolean(hasMore && serverHasAnyPrivate);
  }, [items, hasMore, serverHasAnyPrivate]);

  useEffect(() => {
    if (!hasPrivateItems && privacyFilter !== 'all') {
      setPrivacyFilter('all');
    }
  }, [hasPrivateItems, privacyFilter]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const filtered = items.filter((item) => {
      if (groupFilterId && String(item.groupId || '') !== groupFilterId) return false;
      if (!groupFilterId) {
        if (privacyFilter === 'public' && (item.isPrivate || item.groupId)) return false;
        if (privacyFilter === 'private' && (!item.isPrivate || item.groupId)) return false;
        if (privacyFilter === 'group' && !item.groupId) return false;
      }
      if (!q) return true;

      return (
        item.title?.toLowerCase().includes(q) ||
        item.url?.toLowerCase().includes(q) ||
        item.creator?.toLowerCase().includes(q) ||
        item.sourceEmail?.toLowerCase().includes(q) ||
        item.sharedWith?.toLowerCase().includes(q) ||
        item.group?.name?.toLowerCase().includes(q)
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
    setGroupFilterId('');
  };

  if (currentView === 'login') {
    if (!loginIntroDone) {
      return (
        <WoodcraftLoader
          fullScreen
          size="lg"
          label="Memuat halaman masuk..."
          loopCount={2}
          maxDurationMs={7000}
          onLoopsComplete={handleLoginIntroComplete}
        />
      );
    }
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
    <div className="min-h-screen bg-[#F3EEE6] text-[#1E1713] dark:bg-[#110E0C] dark:text-[#F4F1EC] flex flex-col md:flex-row relative overflow-x-clip">
      <AppBackdrop backdrops={backdrops} />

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
              groups={groups}
              groupFilterId={groupFilterId}
              onGroupFilterChange={setGroupFilterId}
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
              cardStyleNum={activeCardStyle.num}
              currentUser={currentUser}
              onNavigateLogin={handleNavigateLogin}
            />
          )}

          {currentView === 'quicklinks' && (
            <Suspense fallback={<PageFallback />}>
              <QuickLinksPage
                currentUser={currentUser}
                groups={groups}
                showToast={showToast}
                focusCaptureSignal={quickLinksFocusSignal}
                onNavigateLogin={handleNavigateLogin}
                onPromoteToVault={(prefill) => handleOpenAddModal(prefill)}
              />
            </Suspense>
          )}

          {currentView === 'files' && (
            <Suspense fallback={<PageFallback />}>
              <FilesPage
                currentUser={currentUser}
                groups={groups}
                showToast={showToast}
                onNavigateLogin={handleNavigateLogin}
              />
            </Suspense>
          )}

          {currentView === 'groups' && (
            <Suspense fallback={<PageFallback />}>
              <GroupsPage
                currentUser={currentUser}
                groups={groups}
                loading={groupsLoading}
                error={groupsError}
                onReloadGroups={loadGroups}
                onGroupsChanged={handleGroupsChanged}
                onNavigateLogin={handleNavigateLogin}
                showToast={showToast}
              />
            </Suspense>
          )}

          {currentView === 'admin' && (
            <Suspense fallback={<PageFallback />}>
              <AdminUsersPanel currentUser={currentUser} showToast={showToast} />
            </Suspense>
          )}
        </main>

        <AppFooter backdrops={backdrops} onOpenShortcuts={handleOpenShortcuts} />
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
              groups={groups}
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
              cardStyleNum={activeCardStyle.num}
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
              onOpenShortcuts={handleOpenShortcuts}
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
