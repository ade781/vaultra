import React, { useState, useEffect, useCallback, useMemo, startTransition } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import LoginPage from './components/LoginPage';
import QuickLinksPage from './components/QuickLinksPage';
import ItemCard from './components/ItemCard';
import ItemModal from './components/ItemModal';
import ItemDetailModal from './components/ItemDetailModal';
import UrgentAlertRibbon from './components/UrgentAlertRibbon';
import EmptyState from './components/EmptyState';
import Toast from './components/Toast';

import * as api from './services/api';
import { getItemUrgency } from './utils/cardHelper';
import { WOOD_MEDIA } from './utils/woodTextures';
import {
  Search,
  Plus,
  X,
  LayoutGrid,
  BookmarkPlus,
  AlertCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export default function App() {
  // Navigation View: 'dashboard' | 'quicklinks' | 'login'
  const [currentView, setCurrentView] = useState('dashboard');

  // Auth State
  const [currentUser, setCurrentUser] = useState(null);

  // Data & Loading States
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Dashboard Search & Urgent Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyUrgent, setOnlyUrgent] = useState(false);

  // Privacy Shield State
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);

  // Sidebar Mobile State
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItemForPopup, setSelectedItemForPopup] = useState(null);

  // Toast Notification State (type: 'success' | 'error')
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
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
      setError('Gagal memuat item dari server. Pastikan backend server berjalan.');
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
      });
      showToast('Sesi login telah berakhir. Silakan masuk kembali.', 'error');
      loadItems();
    };

    window.addEventListener('vaultra:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('vaultra:unauthorized', handleUnauthorized);
  }, [loadItems, showToast]);

  // View Navigation
  const handleNavigateView = (view) => {
    startTransition(() => {
      setCurrentView(view);
    });
  };

  const handleNavigateLogin = () => {
    startTransition(() => {
      setCurrentView('login');
    });
  };

  const handleNavigateDashboard = () => {
    startTransition(() => {
      setCurrentView('dashboard');
    });
  };

  // Auth Handlers
  const handleLoginSuccess = (user) => {
    startTransition(() => {
      setCurrentUser(user);
      setCurrentView('dashboard');
    });
    const roleText = user.role === 'admin' ? 'Administrator' : 'Pengguna';
    showToast(`Selamat datang, ${user.name || user.username} (${roleText})`, 'success');
    loadItems();
  };

  const handleLogout = () => {
    api.logout();
    startTransition(() => {
      setCurrentUser(null);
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
        showToast('Kompartemen brankas berhasil diperbarui', 'success');
        return updated;
      } else {
        const newItem = await api.createItem(formData);
        setItems((prev) => [newItem, ...prev]);
        showToast('Item berhasil ditambahkan ke brankas', 'success');
        return newItem;
      }
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan ke brankas', 'error');
      throw err;
    }
  };

  // Handle Delete Item
  const handleDeleteItem = async (id) => {
    try {
      await api.deleteItem(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
      showToast('Item berhasil dihapus dari brankas', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal menghapus item', 'error');
      throw err;
    }
  };

  // Handle Quick Extend in Detail Modal
  const handleItemUpdated = (updated) => {
    setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
    showToast('Masa aktif berhasil diperpanjang', 'success');
  };

  // Exclude legacy 'bill' type gracefully
  const activeItems = useMemo(() => {
    return items.filter((item) => item.type !== 'bill');
  }, [items]);

  // Urgent items count
  const urgentCount = useMemo(() => {
    return activeItems.reduce((acc, it) => (getItemUrgency(it).isUrgent ? acc + 1 : acc), 0);
  }, [activeItems]);

  // Dashboard filtered items (urgent toggle + full client-side search)
  const cleanDashboardItems = useMemo(() => {
    let list = activeItems;

    if (onlyUrgent) {
      list = list.filter((item) => getItemUrgency(item).isUrgent);
    }

    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;

    return list.filter((item) => {
      const meta = item.metadata || {};

      const directMatch =
        item.title?.toLowerCase().includes(q) ||
        item.creator?.toLowerCase().includes(q) ||
        item.type?.toLowerCase().includes(q) ||
        item.url?.toLowerCase().includes(q) ||
        item.sourceEmail?.toLowerCase().includes(q) ||
        meta.docType?.toLowerCase().includes(q) ||
        meta.docNumber?.toLowerCase().includes(q) ||
        meta.holderName?.toLowerCase().includes(q) ||
        meta.notes?.toLowerCase().includes(q) ||
        meta.username?.toLowerCase().includes(q) ||
        meta.category?.toLowerCase().includes(q) ||
        meta.content?.toLowerCase().includes(q) ||
        meta.provider?.toLowerCase().includes(q);

      if (directMatch) return true;

      if (Array.isArray(meta.cards)) {
        return meta.cards.some(
          (c) =>
            c.label?.toLowerCase().includes(q) ||
            c.lastDigits?.toLowerCase().includes(q) ||
            c.last4?.toLowerCase().includes(q) ||
            c.notes?.toLowerCase().includes(q)
        );
      }

      return false;
    });
  }, [activeItems, onlyUrgent, searchQuery]);

  // Empty state mode computation
  const emptyStateMode = searchQuery.trim()
    ? 'search'
    : onlyUrgent
    ? 'urgent'
    : 'empty';

  const handleResetFilters = () => {
    setSearchQuery('');
    setOnlyUrgent(false);
  };

  // Render Login View if active
  if (currentView === 'login') {
    return (
      <LoginPage
        onBack={handleNavigateDashboard}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F2EA] text-[#1F140D] flex flex-col md:flex-row relative">
      {/* Pure CSS Warm Parchment Canvas Gradient (<250ms LCP) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, #FFFDF9 0%, #F7F2EA 55%, #EFE6D8 100%)',
        }}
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
          totalItems={activeItems.length}
          isPrivacyMode={isPrivacyMode}
          onTogglePrivacyMode={() => setIsPrivacyMode((prev) => !prev)}
          currentView={currentView}
          onNavigateView={handleNavigateView}
        />

        {/* Dynamic Page Router */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-8">
          {/* View 1: Beranda Brankas */}
          {currentView === 'dashboard' && (
            <div className="space-y-6">
              {/* Woodcraft Atelier Showcase Hero Plaque */}
              <section
                className="w-full rounded-2xl border border-[#8E7458]/60 shadow-sm overflow-hidden relative"
                style={{
                  backgroundImage: `linear-gradient(95deg, rgba(31, 20, 13, 0.92) 0%, rgba(38, 24, 15, 0.80) 58%, rgba(38, 24, 15, 0.42) 100%), url(${WOOD_MEDIA.atelierBanner})`,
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

                <div className="px-5 py-5 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="max-w-xl">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E2B574] mb-1">
                      Ruang Simpan Pribadi
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FAF4EA] leading-tight">
                      Brankas Utama Vaultra
                    </h1>
                    <p className="text-xs sm:text-sm text-[#F3DEC0] mt-1.5 leading-relaxed">
                      Simpan tautan, nomor kartu, dokumen, dan catatan pribadi.
                    </p>
                  </div>

                  <div className="flex items-center flex-wrap gap-2.5 shrink-0">
                    <span className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1F140D]/85 border border-[#E2B574]/45 text-xs font-medium text-[#F3DEC0] inline-flex items-center gap-1.5">
                      <span className="font-mono font-semibold text-[#FAF4EA]">
                        {activeItems.length}
                      </span>
                      <span>Kompartemen</span>
                    </span>

                    {urgentCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setOnlyUrgent((prev) => !prev)}
                        aria-pressed={onlyUrgent}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors duration-100 cursor-pointer inline-flex items-center gap-1.5 touch-manipulation focus-visible:outline-[#E2B574] ${
                          onlyUrgent
                            ? 'bg-[#E2B574] text-[#1F140D] border-[#F3DEC0]'
                            : 'bg-[#FDF2F2] text-[#9B2226] border-[#E4A5A8] hover:bg-white'
                        }`}
                      >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span className="font-mono">{urgentCount}</span>
                        <span>Perlu Perhatian</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleNavigateView('quicklinks')}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#26180F]/90 hover:bg-[#472D1C] text-[#FAF4EA] border border-[#E2B574]/55 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-[#E2B574]"
                    >
                      <span>Buka Catatan Link</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#E2B574]" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Fast Client-Side Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#6D533E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <label htmlFor="vault-search-input" className="sr-only">
                    Cari kompartemen brankas
                  </label>
                  <input
                    id="vault-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul, tautan, nomor dokumen, nama kartu, username, atau isi catatan..."
                    className="w-full min-h-[46px] pl-10 pr-12 py-2.5 rounded-xl border border-[#8E7458] bg-[#FFFDF9] text-sm text-[#1F140D] placeholder-[#6D533E] focus:border-[#8C5A1E] shadow-xs transition-colors duration-100"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 rounded-lg text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
                      aria-label="Bersihkan pencarian"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {onlyUrgent && (
                  <button
                    type="button"
                    onClick={() => setOnlyUrgent(false)}
                    className="min-h-[46px] px-4 rounded-xl bg-[#FEF6E6] hover:bg-[#EFE6D8] text-[#8A4B08] border border-[#E2B574] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 cursor-pointer shrink-0"
                  >
                    <span>Menampilkan Urgent</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Conditional Urgent Alert Ribbon */}
              {!searchQuery && urgentCount > 0 && (
                <UrgentAlertRibbon
                  items={activeItems}
                  onSelectUrgentFilter={() => setOnlyUrgent((prev) => !prev)}
                  isCurrentFilterUrgent={onlyUrgent}
                />
              )}

              {/* Error Alert */}
              {error && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F2] border border-[#9B2226]/35 text-[#9B2226] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                  <button
                    type="button"
                    onClick={loadItems}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Coba Lagi</span>
                  </button>
                </div>
              )}

              {/* Loading State */}
              {loading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#5A4332]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#8C5A1E]" />
                    <span>Memuat kompartemen brankas...</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-hidden="true">
                    {[1, 2, 3, 4, 5, 6].map((idx) => (
                      <div
                        key={idx}
                        className="h-44 rounded-2xl bg-[#FFFDF9] border border-[#DDD0BE] p-5 flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="h-4 bg-[#EFE6D8] rounded-md w-3/4" />
                          <div className="h-3 bg-[#EFE6D8] rounded-md w-1/2" />
                          <div className="h-10 bg-[#F7F2EA] rounded-xl w-full mt-2" />
                        </div>
                        <div className="h-3 bg-[#EFE6D8] rounded-md w-2/3" />
                      </div>
                    ))}
                  </div>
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

              {/* Compartments Grid */}
              {!loading && !error && cleanDashboardItems.length > 0 && (
                <section aria-label="Daftar kompartemen brankas">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {cleanDashboardItems.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        isPrivacyMode={isPrivacyMode}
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
            <QuickLinksPage showToast={showToast} />
          )}
        </main>

        {/* Footer (Extra mobile bottom margin so fixed bottom nav never overlaps) */}
        <footer className="border-t border-[#DDD0BE] bg-[#EFE6D8]/85 py-5 mb-16 md:mb-0 text-center text-xs text-[#5A4332] mt-auto relative">
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-[2px] opacity-75"
            style={{
              background: 'linear-gradient(90deg, #8C5A1E 0%, #E2B574 50%, #8C5A1E 100%)',
            }}
          />
          <div className="max-w-6xl mx-auto px-4">
            <p className="font-medium text-[#5A4332]">
              Vaultra. Brankas Tautan dan Catatan Kayu.
            </p>
          </div>
        </footer>
      </div>

      {/* Compact Mobile Bottom Navigation Bar (md:hidden, 44px+ touch targets + safe area) */}
      <nav
        aria-label="Navigasi cepat seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF9] border-t border-[#DDD0BE] shadow-[0_-4px_16px_rgba(31,20,13,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="px-3 py-1.5 flex items-center justify-around gap-2">
          <button
            type="button"
            onClick={() => handleNavigateView('dashboard')}
            aria-current={currentView === 'dashboard' ? 'page' : undefined}
            className={`flex-1 min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors duration-100 cursor-pointer touch-manipulation ${
              currentView === 'dashboard'
                ? 'bg-[#26180F] text-[#FAF4EA] focus-visible:outline-[#E2B574]'
                : 'text-[#5A4332] hover:bg-[#EFE6D8]'
            }`}
          >
            <LayoutGrid
              className={`w-4 h-4 ${
                currentView === 'dashboard' ? 'text-[#E2B574]' : 'text-[#8C5A1E]'
              }`}
            />
            <span>Beranda</span>
          </button>

          {currentView === 'dashboard' && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              aria-label="Tambah item ke brankas"
              className="min-w-[52px] min-h-[48px] px-3.5 rounded-xl bg-[#8C5A1E] hover:bg-[#7A4E1D] text-white border border-[#E2B574]/60 shadow-xs flex items-center justify-center transition-colors duration-100 cursor-pointer touch-manipulation"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNavigateView('quicklinks')}
            aria-current={currentView === 'quicklinks' ? 'page' : undefined}
            className={`flex-1 min-h-[48px] px-3 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors duration-100 cursor-pointer touch-manipulation ${
              currentView === 'quicklinks'
                ? 'bg-[#26180F] text-[#FAF4EA] focus-visible:outline-[#E2B574]'
                : 'text-[#5A4332] hover:bg-[#EFE6D8]'
            }`}
          >
            <BookmarkPlus
              className={`w-4 h-4 ${
                currentView === 'quicklinks' ? 'text-[#E2B574]' : 'text-[#8C5A1E]'
              }`}
            />
            <span>Catatan Link</span>
          </button>
        </div>
      </nav>

      {/* 3. Modal Form (Add & Edit) */}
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

      {/* 4. Pop-up Detail Modal with Quick Extend */}
      <ItemDetailModal
        isOpen={Boolean(selectedItemForPopup)}
        item={selectedItemForPopup}
        currentUser={currentUser}
        isPrivacyMode={isPrivacyMode}
        onClose={() => setSelectedItemForPopup(null)}
        onEdit={handleStartEdit}
        onDelete={handleDeleteItem}
        onItemUpdated={handleItemUpdated}
        onError={(msg) => showToast(msg, 'error')}
      />

      {/* 5. Toast Notification */}
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />
    </div>
  );
}
