import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  User,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  Download,
  Upload,
  FileJson,
  ShieldCheck,
  Crown,
  HardDriveDownload,
  Sparkles,
} from 'lucide-react';
import * as api from '../../services/api';
import WoodcraftLoader from './WoodcraftLoader';
import { exportVaultAsJson, parseBackupFile } from '../../utils/vaultBackup';
import { normalizeUrlForComparison, formatDisplayUrl } from '../../utils/urlValidation';
import { WOOD_MEDIA } from '../../utils/woodTextures';

function buildExistingUrlSet(itemList) {
  const set = new Set();
  if (!Array.isArray(itemList)) return set;
  for (const item of itemList) {
    if (!item?.url) continue;
    const normalized = normalizeUrlForComparison(item.url);
    if (normalized) {
      set.add(normalized);
    } else {
      const rawTrimmed = String(item.url).trim();
      if (rawTrimmed) set.add(rawTrimmed);
    }
  }
  return set;
}

export default function AccountSettingsModal({
  isOpen,
  onClose,
  currentUser = null,
  items = [],
  totalItems = null,
  onUserUpdated,
  onImportItems,
  showToast,
  initialTab = 'profile',
}) {
  const [activeTab, setActiveTab] = useState(currentUser ? initialTab : 'backup');
  const [isVisible, setIsVisible] = useState(false);

  // Profile & password state
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Backup & import state
  const [importFileName, setImportFileName] = useState('');
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [guestCreator, setGuestCreator] = useState('');

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const nameInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const existingUrlSet = useMemo(() => buildExistingUrlSet(items), [items]);

  useEffect(() => {
    if (isOpen) {
      const frame = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    setIsVisible(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const resolvedTab = currentUser
      ? initialTab === 'backup'
        ? 'backup'
        : 'profile'
      : 'backup';
    setActiveTab(resolvedTab);
    setName(currentUser?.name || currentUser?.username || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPwd(false);
    setShowNewPwd(false);
    setShowConfirmPwd(false);
    setProfileSaving(false);
    setProfileError('');
    setProfileSuccess('');

    setImportFileName('');
    setImportPreview(null);
    setImportError('');
    setImportSuccess('');
    setImporting(false);
    setExporting(false);
    setGuestCreator('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    const timer = setTimeout(() => {
      if (resolvedTab === 'profile' && nameInputRef.current) {
        nameInputRef.current.focus();
      } else {
        closeBtnRef.current?.focus();
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [isOpen, currentUser, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (!profileSaving && !importing) {
          onClose();
        }
        return;
      }

      if (e.key === 'Tab') {
        const focusableElements = dialogRef.current?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusableElements || focusableElements.length === 0) return;
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, profileSaving, importing]);

  if (!isOpen) return null;

  const inputBaseClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-[#1E1713] dark:text-[#F4F1EC] text-sm placeholder-[#746457] dark:placeholder-[#968B81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] transition-colors duration-100';

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    setProfileError('');
    setProfileSuccess('');

    const trimmedName = name.trim();
    if (!trimmedName) {
      setProfileError('Nama tampilan wajib diisi.');
      nameInputRef.current?.focus();
      return;
    }

    const wantsPasswordChange = Boolean(currentPassword || newPassword || confirmPassword);
    if (wantsPasswordChange) {
      if (!currentPassword) {
        setProfileError('Masukkan kata sandi saat ini untuk mengganti sandi.');
        return;
      }
      if (newPassword.length < 6) {
        setProfileError('Kata sandi baru minimal 6 karakter.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setProfileError('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
    }

    try {
      setProfileSaving(true);
      const res = await api.updateMe({
        name: trimmedName,
        ...(wantsPasswordChange ? { currentPassword, newPassword } : {}),
      });

      if (res?.user) {
        onUserUpdated?.(res.user);
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      const msg = wantsPasswordChange
        ? 'Profil dan kata sandi berhasil diperbarui.'
        : 'Nama tampilan berhasil diperbarui.';
      setProfileSuccess(msg);
      showToast?.(msg, 'success');
    } catch (err) {
      const errMsg = err?.message || 'Gagal memperbarui profil akun.';
      setProfileError(errMsg);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleExportJson = async () => {
    if (exporting) return;
    try {
      setExporting(true);
      const allItems = await api.getItems().catch(() => items);
      const completeItems = Array.isArray(allItems) ? allItems : items;
      exportVaultAsJson(completeItems, currentUser);
      showToast?.(`Backup ${completeItems.length} tautan berhasil diunduh.`, 'success');
    } catch {
      showToast?.('Gagal mengekspor file backup.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    setImportError('');
    setImportSuccess('');
    setImportPreview(null);

    if (!file) {
      setImportFileName('');
      return;
    }

    setImportFileName(file.name);

    try {
      const [text, allItems] = await Promise.all([
        file.text(),
        api.getItems().catch(() => items),
      ]);
      const completeItems = Array.isArray(allItems) ? allItems : items;
      const completeUrlSet =
        completeItems === items ? existingUrlSet : buildExistingUrlSet(completeItems);

      const parsed = parseBackupFile(text, file.name);
      const newItems = [];
      let duplicateCount = 0;

      for (const candidate of parsed.items) {
        const key =
          normalizeUrlForComparison(candidate.url) || String(candidate.url || '').trim();
        if (key && completeUrlSet.has(key)) {
          duplicateCount += 1;
        } else {
          newItems.push(candidate);
        }
      }

      setImportPreview({
        newItems,
        duplicateCount,
        skippedCount: parsed.skippedCount,
        totalFound: parsed.items.length,
      });

      if (newItems.length === 0) {
        setImportError(
          duplicateCount > 0
            ? `Semua ${duplicateCount} tautan valid di file ini sudah ada di brankas Anda.`
            : 'Tidak ditemukan tautan HTTP/HTTPS yang valid di dalam file ini.'
        );
      }
    } catch (err) {
      setImportError(err?.message || 'File tidak dapat diproses.');
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || importPreview.newItems.length === 0) return;
    if (typeof onImportItems !== 'function') {
      setImportError('Fungsi impor belum terhubung.');
      return;
    }

    setImportError('');
    setImportSuccess('');

    const resolvedGuestName = guestCreator.trim();
    if (!currentUser && (!resolvedGuestName || resolvedGuestName.toLowerCase() === 'anonim')) {
      setImportError(
        'Masukkan nama pembuat terlebih dahulu, atau masuk ke akun Anda sebelum mengimpor.'
      );
      return;
    }

    const preparedItems = importPreview.newItems.map((entry) => ({
      title: entry.title,
      url: entry.url,
      sourceEmail: entry.sourceEmail || null,
      isPrivate: Boolean(currentUser && entry.isPrivate),
      sharedWith: currentUser && entry.isPrivate && entry.sharedWith ? entry.sharedWith : null,
      creator: currentUser ? currentUser.name || currentUser.username : resolvedGuestName,
    }));

    try {
      setImporting(true);
      const result = await onImportItems(preparedItems, resolvedGuestName);
      const importedCount =
        typeof result?.importedCount === 'number' ? result.importedCount : preparedItems.length;
      setImportSuccess(`${importedCount} tautan berhasil diimpor ke brankas.`);
      setImportPreview(null);
      setImportFileName('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setImportError(err?.message || 'Gagal mengimpor tautan ke brankas.');
    } finally {
      setImporting(false);
    }
  };

  const itemCount = Math.max(
    Array.isArray(items) ? items.length : 0,
    typeof totalItems === 'number' ? totalItems : 0
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#1E1713]/55 dark:bg-[#0A0806]/78 overflow-y-auto transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={() => {
        if (!profileSaving && !importing) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-settings-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl bg-[#FFFDF9] dark:bg-[#201B18] border-t sm:border border-[#DFD5C6] dark:border-[#332B25] shadow-2xl dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_24px_48px_-12px_rgba(0,0,0,0.85)] overflow-hidden fixed bottom-0 inset-x-0 rounded-t-3xl max-h-[92dvh] sm:static sm:inset-auto sm:my-auto sm:rounded-3xl sm:max-h-[90vh] flex flex-col transition-[opacity,transform] duration-200 ${
          isVisible
            ? 'opacity-100 [transform:translate3d(0,0,0)_scale(1)]'
            : 'opacity-0 [transform:translate3d(0,16px,0)_scale(0.98)] sm:[transform:translate3d(0,8px,0)_scale(0.98)]'
        }`}
      >
        {/* Seamless Wood Crown Header */}
        <div className="relative px-5 sm:px-6 py-4 bg-[#FAF3E8] dark:bg-[#171311] border-b border-[#D8C5AD] dark:border-[#332B25] flex items-center justify-between gap-3 overflow-hidden shrink-0">
          <div
            aria-hidden="true"
            className="opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: '#E5CFAF',
              backgroundImage: `linear-gradient(135deg, rgba(250, 243, 232, 0.58), rgba(250, 243, 232, 0.58)), url(${WOOD_MEDIA.honeyOakBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            aria-hidden="true"
            className="opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: '#2B1D14',
              backgroundImage: `linear-gradient(135deg, rgba(24, 18, 14, 0.58), rgba(24, 18, 14, 0.58)), url(${WOOD_MEDIA.walnutSeamlessBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="sm:hidden absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[#1E1713]/25 dark:bg-[#FAF3E8]/25 pointer-events-none z-10" />

          <div className="flex items-center gap-3 relative z-10 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFFDF9]/90 dark:bg-[#201B18]/90 border border-[#C5B6A2] dark:border-[#463B33] flex items-center justify-center text-[#9B5B22] dark:text-[#E2B574] shrink-0">
              {activeTab === 'profile' ? (
                <User className="w-5 h-5" />
              ) : (
                <HardDriveDownload className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="account-settings-title"
                className="font-display text-base sm:text-lg font-semibold text-[#1E1713] dark:text-[#F4F1EC] leading-snug truncate"
              >
                Pengaturan Akun &amp; Backup
              </h2>
              <span className="text-xs text-[#3D2F26] dark:text-[#DFD5CA] block mt-0.5 truncate">
                {currentUser
                  ? `Kelola profil @${currentUser.username}, kata sandi, dan salinan brankas.`
                  : 'Ekspor atau impor salinan tautan brankas Vaultra Anda.'}
              </span>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            disabled={profileSaving || importing}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#1E1713]/80 hover:text-[#1E1713] hover:bg-[#1E1713]/10 dark:text-[#F4F1EC]/85 dark:hover:text-[#F4F1EC] dark:hover:bg-[#FAF3E8]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer relative z-10 shrink-0 disabled:opacity-50"
            aria-label="Tutup pengaturan akun"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        {currentUser && (
          <div
            role="tablist"
            aria-label="Bagian pengaturan akun"
            className="px-4 sm:px-6 pt-3 pb-0 bg-[#FAF6EF] dark:bg-[#171311] border-b border-[#DFD5C6] dark:border-[#332B25] flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'profile'}
              onClick={() => setActiveTab('profile')}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 -mb-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer ${
                activeTab === 'profile'
                  ? 'border-[#9B5B22] text-[#9B5B22] dark:border-[#E2B574] dark:text-[#E2B574]'
                  : 'border-transparent text-[#5B4D42] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC]'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profil &amp; Sandi</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'backup'}
              onClick={() => setActiveTab('backup')}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 -mb-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer ${
                activeTab === 'backup'
                  ? 'border-[#9B5B22] text-[#9B5B22] dark:border-[#E2B574] dark:text-[#E2B574]'
                  : 'border-transparent text-[#5B4D42] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC]'
              }`}
            >
              <FileJson className="w-4 h-4" />
              <span>Backup &amp; Impor</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-4">
          {activeTab === 'profile' && currentUser ? (
            <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
              {/* Identity Summary Card */}
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25]">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm uppercase shrink-0 ${
                      currentUser.role === 'admin'
                        ? 'bg-[#EADBC8] text-[#6E3E14] dark:bg-[#2F251B] dark:text-[#E2B574]'
                        : 'bg-[#E5EEF6] text-[#335A82] dark:bg-[#1D2835] dark:text-[#7AA7D4]'
                    }`}
                  >
                    {currentUser.username ? currentUser.username.slice(0, 2) : 'US'}
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-[#1E1713] dark:text-[#F4F1EC] block truncate">
                      {currentUser.name || currentUser.username}
                    </span>
                    <span className="text-xs font-mono text-[#746457] dark:text-[#968B81] block truncate">
                      @{currentUser.username}
                    </span>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${
                    currentUser.role === 'admin'
                      ? 'bg-[#F5EAD9] text-[#844B1A] border-[#DFC7A5] dark:bg-[#2B2318] dark:text-[#E2B574] dark:border-[#4A3A24]'
                      : 'bg-[#E7EFF7] text-[#345C84] border-[#C8D9EA] dark:bg-[#1A2532] dark:text-[#7AA7D4] dark:border-[#2E435A]'
                  }`}
                >
                  {currentUser.role === 'admin' ? (
                    <>
                      <Crown className="w-3.5 h-3.5" />
                      <span>Admin</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Anggota</span>
                    </>
                  )}
                </span>
              </div>

              {profileError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-[#9B2226] dark:text-[#F5A8AB] text-xs font-medium flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              {profileSuccess && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-[#E5F2EB] dark:bg-[#152B21] border border-[#BEDDCB] dark:border-[#27523D] text-[#1F5E3F] dark:text-[#6CC496] text-xs font-medium flex items-center gap-2"
                >
                  <Check className="w-4 h-4 shrink-0 stroke-[2.5]" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="account-display-name"
                  className="block text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-1.5 uppercase tracking-wider"
                >
                  Nama Tampilan <span className="text-[#9B2226] dark:text-[#F5A8AB]">*</span>
                </label>
                <input
                  id="account-display-name"
                  ref={nameInputRef}
                  type="text"
                  maxLength={60}
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (profileError) setProfileError('');
                  }}
                  placeholder="Nama lengkap atau panggilan Anda"
                  className={inputBaseClass}
                />
              </div>

              <div className="pt-2 border-t border-[#ECE4D8] dark:border-[#332B25] space-y-3.5">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                  <div>
                    <h3 className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] uppercase tracking-wider">
                      Ganti Kata Sandi (Opsional)
                    </h3>
                    <p className="text-[11px] text-[#746457] dark:text-[#968B81]">
                      Kosongkan semua kolom sandi jika Anda hanya ingin mengubah nama tampilan.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="account-current-password"
                    className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1.5"
                  >
                    Kata Sandi Saat Ini
                  </label>
                  <div className="relative">
                    <input
                      id="account-current-password"
                      type={showCurrentPwd ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Masukkan kata sandi saat ini"
                      className={`${inputBaseClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd((prev) => !prev)}
                      aria-label={showCurrentPwd ? 'Sembunyikan sandi saat ini' : 'Lihat sandi saat ini'}
                      className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#746457] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                    >
                      {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="account-new-password"
                      className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1.5"
                    >
                      Kata Sandi Baru (min. 6 karakter)
                    </label>
                    <div className="relative">
                      <input
                        id="account-new-password"
                        type={showNewPwd ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className={`${inputBaseClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPwd((prev) => !prev)}
                        aria-label={showNewPwd ? 'Sembunyikan sandi baru' : 'Lihat sandi baru'}
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#746457] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                      >
                        {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="account-confirm-password"
                      className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1.5"
                    >
                      Konfirmasi Kata Sandi Baru
                    </label>
                    <div className="relative">
                      <input
                        id="account-confirm-password"
                        type={showConfirmPwd ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi baru"
                        className={`${inputBaseClass} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPwd((prev) => !prev)}
                        aria-label={
                          showConfirmPwd ? 'Sembunyikan konfirmasi sandi' : 'Lihat konfirmasi sandi'
                        }
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#746457] hover:text-[#1E1713] dark:text-[#968B81] dark:hover:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                      >
                        {showConfirmPwd ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#ECE4D8] dark:border-[#332B25]">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={profileSaving}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#5B4D42] dark:text-[#C4B9AE] hover:text-[#1E1713] dark:hover:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer disabled:opacity-55"
                >
                  {profileSaving ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-[#FFFFFF] dark:border-[#14110F] border-t-transparent rounded-full animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Simpan Profil</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Export Card */}
              <section className="p-4 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#E7EFF7] text-[#345C84] border border-[#C8D9EA] dark:bg-[#1A2532] dark:text-[#7AA7D4] dark:border-[#2E435A] flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#1E1713] dark:text-[#F4F1EC]">
                        Ekspor Brankas (JSON)
                      </h3>
                      <p className="text-xs text-[#5B4D42] dark:text-[#C4B9AE] mt-0.5 leading-relaxed">
                        Unduh salinan lengkap tautan yang saat ini tampil di brankas dalam format
                        JSON terstruktur.
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-[#FFFDF9] text-[#1E1713] border border-[#DFD5C6] dark:bg-[#201B18] dark:text-[#E2B574] dark:border-[#332B25] shrink-0">
                    {itemCount} tautan
                  </span>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    disabled={itemCount === 0 || exporting}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#E7EFF7] hover:bg-[#345C84] text-[#345C84] hover:text-[#FFFFFF] border border-[#C4D6E8] hover:border-[#345C84] dark:bg-[#1A2532] dark:hover:bg-[#7AA7D4] dark:text-[#7AA7D4] dark:hover:text-[#14110F] dark:border-[#2E435A] dark:hover:border-[#7AA7D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    <span>{exporting ? 'Menyiapkan Backup...' : 'Unduh Backup (.json)'}</span>
                  </button>
                </div>
              </section>

              {/* Import Card */}
              <section className="p-4 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25] space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D] flex items-center justify-center shrink-0">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#1E1713] dark:text-[#F4F1EC]">
                      Impor Tautan (.json / Bookmark Chrome/Edge .html)
                    </h3>
                    <p className="text-xs text-[#5B4D42] dark:text-[#C4B9AE] mt-0.5 leading-relaxed">
                      Pilih file backup Vaultra (.json) atau file ekspor bookmark browser (.html).
                      Tautan duplikat otomatis dilewati, maksimal 100 tautan per impor.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="vault-import-file"
                    className="block text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-1.5"
                  >
                    Pilih File Backup atau Bookmark
                  </label>
                  <input
                    id="vault-import-file"
                    ref={fileInputRef}
                    type="file"
                    accept=".json,.html,.htm"
                    onChange={handleFileChange}
                    disabled={importing}
                    className="block w-full min-h-[44px] text-xs text-[#5B4D42] dark:text-[#C4B9AE] rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] p-1.5 file:mr-3 file:min-h-[36px] file:px-3.5 file:py-1.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#EFE8DC] file:text-[#5C3410] hover:file:bg-[#E5D6C0] dark:file:bg-[#29231F] dark:file:text-[#E2B574] dark:hover:file:bg-[#332B25] file:cursor-pointer cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
                  />
                </div>

                {!currentUser && (
                  <div className="p-3 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] space-y-2">
                    <p className="text-xs text-[#5B4D42] dark:text-[#C4B9AE]">
                      Anda sedang dalam mode tamu. Disarankan masuk ke akun terlebih dahulu agar
                      tautan terhubung ke profil Anda, atau isi nama pembuat untuk impor publik:
                    </p>
                    <input
                      id="guest-import-creator"
                      type="text"
                      maxLength={80}
                      value={guestCreator}
                      onChange={(e) => setGuestCreator(e.target.value)}
                      placeholder="Nama pembuat untuk tautan impor"
                      className={inputBaseClass}
                    />
                  </div>
                )}

                {importError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-[#9B2226] dark:text-[#F5A8AB] text-xs font-medium flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{importError}</span>
                  </div>
                )}

                {importSuccess && (
                  <div
                    role="status"
                    className="p-3 rounded-xl bg-[#E5F2EB] dark:bg-[#152B21] border border-[#BEDDCB] dark:border-[#27523D] text-[#1F5E3F] dark:text-[#6CC496] text-xs font-medium flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 shrink-0 stroke-[2.5]" />
                    <span>{importSuccess}</span>
                  </div>
                )}

                {importPreview && importPreview.newItems.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                        Pratinjau: {importFileName}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D]">
                          <Sparkles className="w-3 h-3" />
                          <span>{importPreview.newItems.length} siap diimpor</span>
                        </span>
                        {importPreview.duplicateCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EFE9DF] text-[#5B4D42] border border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#C4B9AE] dark:border-[#463B33]">
                            {importPreview.duplicateCount} duplikat dilewati
                          </span>
                        )}
                        {importPreview.skippedCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F8EAE6] text-[#9A422B] border border-[#E4BFB4] dark:bg-[#2D1D19] dark:text-[#E59A84] dark:border-[#5C362C]">
                            {importPreview.skippedCount} dilewati
                          </span>
                        )}
                      </div>
                    </div>

                    <ul className="divide-y divide-[#ECE4D8] dark:divide-[#29231F] max-h-40 overflow-y-auto">
                      {importPreview.newItems.slice(0, 5).map((entry, idx) => (
                        <li key={`${entry.url}-${idx}`} className="py-1.5 first:pt-0 last:pb-0">
                          <span className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] block truncate">
                            {entry.title}
                          </span>
                          <span className="text-[11px] font-mono text-[#345C84] dark:text-[#7AA7D4] block truncate">
                            {formatDisplayUrl(entry.url)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {importPreview.newItems.length > 5 && (
                      <p className="text-[11px] text-[#746457] dark:text-[#968B81]">
                        Dan {importPreview.newItems.length - 5} tautan lainnya siap ditambahkan.
                      </p>
                    )}

                    {importing && (
                      <WoodcraftLoader
                        size="sm"
                        label="Mengimpor tautan ke brankas..."
                        className="py-2"
                      />
                    )}

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleConfirmImport}
                        disabled={importing}
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer disabled:opacity-55"
                      >
                        {importing ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-[#FFFFFF] dark:border-[#14110F] border-t-transparent rounded-full animate-spin" />
                            <span>Mengimpor...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4" />
                            <span>Impor Sekarang ({importPreview.newItems.length})</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
