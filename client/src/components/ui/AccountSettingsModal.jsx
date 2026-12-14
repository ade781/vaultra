import React, { useState, useEffect, useRef } from 'react';
import { X, User, FileJson, HardDriveDownload } from 'lucide-react';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';
import ProfileSettingsTab from './account/ProfileSettingsTab';
import VaultBackupTab from './account/VaultBackupTab';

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
  const { backdrops } = useWoodBackdrop();
  const [activeTab, setActiveTab] = useState(currentUser ? initialTab : 'backup');
  const [isVisible, setIsVisible] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const nameInputRef = useRef(null);

  const isBusy = profileSaving || importing;

  useModalBehavior({ isOpen, onClose, containerRef: dialogRef, isDisabled: isBusy });

  useEffect(() => {
    if (isOpen) {
      const frame = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    setIsVisible(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const resolvedTab = currentUser
      ? initialTab === 'backup'
        ? 'backup'
        : 'profile'
      : 'backup';
    setActiveTab(resolvedTab);
    setProfileSaving(false);
    setImporting(false);

    const timer = setTimeout(() => {
      if (resolvedTab === 'profile' && nameInputRef.current) {
        nameInputRef.current.focus();
      } else {
        closeBtnRef.current?.focus();
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [isOpen, currentUser, initialTab]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#1E1713]/55 dark:bg-[#0A0806]/78 overflow-y-auto transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={() => {
        if (!isBusy) onClose();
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
              backgroundImage: `linear-gradient(135deg, rgba(250, 243, 232, 0.58), rgba(250, 243, 232, 0.58)), url(${backdrops.pageHeaderLight})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            aria-hidden="true"
            className="opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: '#2B1D14',
              backgroundImage: `linear-gradient(135deg, rgba(24, 18, 14, 0.58), rgba(24, 18, 14, 0.58)), url(${backdrops.pageHeaderDark})`,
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
            disabled={isBusy}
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
            <ProfileSettingsTab
              currentUser={currentUser}
              onUserUpdated={onUserUpdated}
              showToast={showToast}
              onClose={onClose}
              nameInputRef={nameInputRef}
              isSaving={profileSaving}
              onSavingChange={setProfileSaving}
            />
          ) : (
            <VaultBackupTab
              currentUser={currentUser}
              items={items}
              totalItems={totalItems}
              onImportItems={onImportItems}
              showToast={showToast}
              isImporting={importing}
              onImportingChange={setImporting}
            />
          )}
        </div>
      </div>
    </div>
  );
}
