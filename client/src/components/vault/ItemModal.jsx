import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Check,
  Globe,
  Lock,
  Share2,
  Link as LinkIcon,
  AlertCircle,
} from 'lucide-react';
import VaultraLogo from '../ui/VaultraLogo';
import * as api from '../../services/api';
import { normalizeAndValidateUrl } from '../../utils/urlValidation';
import { WOOD_MEDIA } from '../../utils/woodTextures';

const MAX_SHARED_USERS = 10;

function parseSharedUsers(raw) {
  if (!raw) return [];
  const list = String(raw)
    .split(',')
    .map((s) => s.trim().toLowerCase().replace(/^@+/, ''))
    .filter(Boolean);
  return Array.from(new Set(list));
}

export default function ItemModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  currentUser = null,
}) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [creator, setCreator] = useState('');
  const [sourceEmail, setSourceEmail] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [sharedUsers, setSharedUsers] = useState([]);
  const [usersList, setUsersList] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  const inputRef = useRef(null);
  const urlInputRef = useRef(null);
  const creatorInputRef = useRef(null);
  const dialogRef = useRef(null);
  const formRef = useRef(null);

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
    let isMounted = true;
    if (isOpen && currentUser) {
      api
        .getUsers()
        .then((users) => {
          if (isMounted && Array.isArray(users)) setUsersList(users);
        })
        .catch(() => {
          if (isMounted) setUsersList([]);
        });
    } else if (!currentUser) {
      setUsersList([]);
    }
    return () => {
      isMounted = false;
    };
  }, [isOpen, currentUser]);

  useEffect(() => {
    if (!currentUser && isPrivate) {
      setIsPrivate(false);
      setSharedUsers([]);
    }
  }, [currentUser, isPrivate]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setTitle(initialData.title || '');
      setUrl(initialData.url || '');
      setCreator(
        initialData.creator === 'Anonim' || !initialData.creator
          ? currentUser?.name || currentUser?.username || ''
          : initialData.creator
      );
      setSourceEmail(initialData.sourceEmail || '');
      setIsPrivate(Boolean(currentUser && initialData.isPrivate));
      setSharedUsers(
        currentUser && initialData.isPrivate
          ? parseSharedUsers(initialData.sharedWith).slice(0, MAX_SHARED_USERS)
          : []
      );
    } else {
      setTitle('');
      setUrl('');
      setCreator(currentUser ? currentUser.name || currentUser.username : '');
      setSourceEmail('');
      setIsPrivate(false);
      setSharedUsers([]);
    }

    setError('');
    setInvalidField('');
    setLoading(false);
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [isOpen, initialData, currentUser]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialData && initialData.id);

  const triggerError = (msg, fieldId = '', targetRef = null) => {
    setError(msg);
    setInvalidField(fieldId);
    formRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (targetRef?.current) {
      targetRef.current.focus({ preventScroll: true });
    }
  };

  const handleUrlBlur = () => {
    const trimmed = url.trim();
    if (
      trimmed &&
      !/^https?:\/\//i.test(trimmed) &&
      !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ) {
      setUrl(trimmed.startsWith('//') ? `https:${trimmed}` : `https://${trimmed}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInvalidField('');

    if (!title.trim()) {
      triggerError('Judul tautan wajib diisi', 'modal-item-title', inputRef);
      return;
    }

    const urlCheck = normalizeAndValidateUrl(url);
    if (!urlCheck.valid) {
      triggerError(urlCheck.error, 'item-url', urlInputRef);
      return;
    }

    const resolvedCreator = currentUser
      ? currentUser.name || currentUser.username
      : creator.trim();
    if (!currentUser && (!resolvedCreator || resolvedCreator.toLowerCase() === 'anonim')) {
      triggerError(
        'Nama pembuat wajib diisi karena Anda belum masuk ke akun',
        'item-creator',
        creatorInputRef
      );
      return;
    }

    const resolvedIsPrivate = Boolean(currentUser && isPrivate);

    try {
      setLoading(true);
      await onSubmit(
        {
          title: title.trim(),
          url: urlCheck.value,
          creator: resolvedCreator,
          sourceEmail: sourceEmail.trim() || null,
          isPrivate: resolvedIsPrivate,
          sharedWith: resolvedIsPrivate && sharedUsers.length > 0 ? sharedUsers.join(',') : null,
        },
        initialData?.id
      );
      onClose();
    } catch (err) {
      triggerError(err?.message || 'Gagal menyimpan tautan');
    } finally {
      setLoading(false);
    }
  };

  const inputBaseClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-[#1E1713] dark:text-[#F4F1EC] text-sm placeholder-[#746457] dark:placeholder-[#968B81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] aria-[invalid=true]:border-[#9B2226] dark:aria-[invalid=true]:border-[#F5A8AB] aria-[invalid=true]:focus-visible:ring-[#9B2226] dark:aria-[invalid=true]:focus-visible:ring-[#F5A8AB] transition-colors duration-100';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#1E1713]/55 dark:bg-[#0A0806]/78 overflow-y-auto transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-link-title"
        className={`w-full max-w-xl bg-[#FFFDF9] dark:bg-[#201B18] border-t sm:border border-[#DFD5C6] dark:border-[#332B25] shadow-2xl dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_24px_48px_-12px_rgba(0,0,0,0.85)] overflow-hidden fixed bottom-0 inset-x-0 rounded-t-3xl max-h-[92dvh] sm:static sm:inset-auto sm:my-auto sm:rounded-3xl sm:max-h-[90vh] flex flex-col transition-[opacity,transform] duration-200 ${
          isVisible
            ? 'scale-100 opacity-100 translate-y-0'
            : 'scale-[0.98] opacity-0 translate-y-4 sm:translate-y-2'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative px-5 sm:px-6 py-4 bg-[#FAF3E8] dark:bg-[#171311] border-b border-[#D8C5AD] dark:border-[#332B25] flex items-center justify-between gap-3 overflow-hidden shrink-0">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              backgroundColor: '#E5CFAF',
              backgroundImage: `linear-gradient(135deg, rgba(250, 243, 232, 0.58), rgba(250, 243, 232, 0.58)), url(${WOOD_MEDIA.honeyOakBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              backgroundColor: '#2B1D14',
              backgroundImage: `linear-gradient(135deg, rgba(24, 18, 14, 0.58), rgba(24, 18, 14, 0.58)), url(${WOOD_MEDIA.walnutSeamlessBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="sm:hidden absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[#1E1713]/25 dark:bg-[#FAF3E8]/25 pointer-events-none z-10" />

          <div className="flex items-center gap-3 relative z-10 min-w-0">
            <VaultraLogo variant="icon" size={36} className="shrink-0" />
            <div className="min-w-0">
              <h2
                id="modal-link-title"
                className="font-display text-base sm:text-lg font-semibold text-[#1E1713] dark:text-[#F4F1EC] leading-snug truncate"
              >
                {isEditing ? 'Perbarui Tautan' : 'Tambah Tautan Baru'}
              </h2>
              <span className="text-xs text-[#3D2F26] dark:text-[#DFD5CA] block mt-0.5 truncate">
                Simpan alamat web atau Google Drive ke brankas Vaultra Anda.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#1E1713]/80 hover:text-[#1E1713] hover:bg-[#1E1713]/10 dark:text-[#F4F1EC]/85 dark:hover:text-[#F4F1EC] dark:hover:bg-[#FAF3E8]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer relative z-10 shrink-0"
            aria-label="Tutup form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 flex-1"
        >
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-[#9B2226] dark:text-[#F5A8AB] text-xs font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="modal-item-title"
              className="block text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-1.5 uppercase tracking-wider"
            >
              Judul Tautan <span className="text-[#9B2226] dark:text-[#F5A8AB]">*</span>
            </label>
            <input
              id="modal-item-title"
              ref={inputRef}
              type="text"
              maxLength={200}
              required
              aria-invalid={invalidField === 'modal-item-title'}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (invalidField === 'modal-item-title') setInvalidField('');
              }}
              placeholder="Contoh: Folder Laporan Proyek atau Google Drive"
              className={inputBaseClass}
            />
          </div>

          <div>
            <label
              htmlFor="item-url"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-1.5 uppercase tracking-wider"
            >
              <LinkIcon className="w-3.5 h-3.5 text-[#345C84] dark:text-[#7AA7D4]" />
              <span>
                Link URL <span className="text-[#9B2226] dark:text-[#F5A8AB]">*</span>
              </span>
            </label>
            <input
              id="item-url"
              ref={urlInputRef}
              type="text"
              inputMode="url"
              autoComplete="url"
              maxLength={2048}
              required
              aria-invalid={invalidField === 'item-url'}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (invalidField === 'item-url') setInvalidField('');
              }}
              onBlur={handleUrlBlur}
              placeholder="https://drive.google.com/..."
              className={`${inputBaseClass} font-mono text-xs sm:text-sm`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-0.5">
            <div>
              {currentUser ? (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="item-creator-readonly"
                      className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] uppercase tracking-wider"
                    >
                      Pembuat
                    </label>
                    <span className="text-[11px] font-semibold bg-[#E5F2EB] text-[#1F5E3F] border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D] px-2 py-0.5 rounded-full border">
                      Otomatis
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="item-creator-readonly"
                      type="text"
                      readOnly
                      value={currentUser.name || currentUser.username}
                      className="w-full px-3.5 py-2.5 pr-24 rounded-xl bg-[#EFE9DF] dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25] text-[#1E1713] dark:text-[#F4F1EC] text-xs sm:text-sm font-semibold cursor-not-allowed transition-colors duration-100"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#746457] dark:text-[#968B81] text-xs font-mono">
                      @{currentUser.username}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="item-creator"
                      className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] uppercase tracking-wider"
                    >
                      Pembuat <span className="text-[#9B2226] dark:text-[#F5A8AB]">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-[#9B2226] bg-[#FDF2F2] border-[#E4A5A8] dark:text-[#F5A8AB] dark:bg-[#2D1719] dark:border-[#6B2C30] px-2 py-0.5 rounded-full border">
                      Wajib (Tamu)
                    </span>
                  </div>
                  <input
                    id="item-creator"
                    ref={creatorInputRef}
                    type="text"
                    maxLength={80}
                    required
                    aria-invalid={invalidField === 'item-creator'}
                    value={creator}
                    onChange={(e) => {
                      setCreator(e.target.value);
                      if (invalidField === 'item-creator') setInvalidField('');
                    }}
                    placeholder="Nama Anda"
                    className={`${inputBaseClass} text-xs sm:text-sm`}
                  />
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="item-source-email"
                className="block text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-1.5 uppercase tracking-wider"
              >
                Asal Email (Opsional)
              </label>
              <input
                id="item-source-email"
                type="email"
                maxLength={160}
                value={sourceEmail}
                onChange={(e) => setSourceEmail(e.target.value)}
                placeholder="nama@email.com"
                className={`${inputBaseClass} font-mono text-xs sm:text-sm`}
              />
            </div>
          </div>

          <fieldset className="pt-0.5">
            <legend className="block text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-2 uppercase tracking-wider">
              Status Privasi
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={!isPrivate}
                onClick={() => {
                  setIsPrivate(false);
                  setSharedUsers([]);
                }}
                className={`min-h-[44px] flex items-center gap-2.5 p-3 rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer ${
                  !isPrivate
                    ? 'bg-[#E5F2EB] border-[#1F5E3F] text-[#1F5E3F] dark:bg-[#152B21] dark:border-[#27523D] dark:text-[#6CC496]'
                    : 'bg-[#FFFDF9] border-[#DFD5C6] text-[#5B4D42] hover:border-[#C5B6A2] dark:bg-[#171311] dark:border-[#332B25] dark:text-[#C4B9AE] dark:hover:border-[#463B33]'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    !isPrivate
                      ? 'bg-[#1F5E3F] text-[#FFFFFF] dark:bg-[#27523D] dark:text-[#6CC496]'
                      : 'bg-[#EFE9DF] text-[#5B4D42] dark:bg-[#29231F] dark:text-[#C4B9AE]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Publik</span>
                  <span className="text-[11px] block leading-tight opacity-90">
                    Terbuka untuk semua
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={!currentUser}
                aria-pressed={Boolean(currentUser && isPrivate)}
                onClick={() => {
                  if (currentUser) setIsPrivate(true);
                }}
                className={`min-h-[44px] flex items-center gap-2.5 p-3 rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 ${
                  !currentUser
                    ? 'bg-[#EFE9DF]/80 border-[#DFD5C6] text-[#746457] dark:bg-[#171311]/60 dark:border-[#332B25] dark:text-[#968B81] opacity-70 cursor-not-allowed'
                    : isPrivate
                    ? 'bg-[#F8EAE6] border-[#9A422B] text-[#9A422B] dark:bg-[#2D1D19] dark:border-[#5C362C] dark:text-[#E59A84] cursor-pointer'
                    : 'bg-[#FFFDF9] border-[#DFD5C6] text-[#5B4D42] hover:border-[#C5B6A2] dark:bg-[#171311] dark:border-[#332B25] dark:text-[#C4B9AE] dark:hover:border-[#463B33] cursor-pointer'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    currentUser && isPrivate
                      ? 'bg-[#9A422B] text-[#FFFFFF] dark:bg-[#5C362C] dark:text-[#E59A84]'
                      : 'bg-[#EFE9DF] text-[#5B4D42] dark:bg-[#29231F] dark:text-[#C4B9AE]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Privat</span>
                  <span className="text-[11px] block leading-tight opacity-90">
                    Hanya akun tertentu
                  </span>
                </div>
              </button>
            </div>

            {!currentUser && (
              <p className="mt-2 text-xs text-[#746457] dark:text-[#968B81]">
                Masuk ke akun terlebih dahulu untuk menyimpan tautan privat.
              </p>
            )}
          </fieldset>

          {currentUser && isPrivate && (
            <div className="p-3.5 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="item-shared-with"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE]"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574]" />
                  <span>Bagikan Akses Privat ke Pengguna Tertentu:</span>
                </label>
                <span className="text-[11px] font-mono font-semibold text-[#746457] dark:text-[#968B81]">
                  {sharedUsers.length}/{MAX_SHARED_USERS}
                </span>
              </div>

              {sharedUsers.length > 0 && (
                <div className="flex flex-wrap gap-1.5" role="list" aria-label="Daftar pengguna yang dibagikan">
                  {sharedUsers.map((uname) => {
                    const matchedUser = usersList.find(
                      (u) => u.username?.toLowerCase() === uname
                    );
                    return (
                      <span
                        key={uname}
                        role="listitem"
                        className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-[#FFFDF9] dark:bg-[#201B18] border border-[#C5B6A2] dark:border-[#463B33] text-xs font-medium text-[#1E1713] dark:text-[#F4F1EC]"
                      >
                        <span className="font-mono text-[#9B5B22] dark:text-[#E2B574]">
                          @{uname}
                        </span>
                        {matchedUser?.name && (
                          <span className="text-[11px] text-[#746457] dark:text-[#968B81] hidden sm:inline">
                            ({matchedUser.name})
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setSharedUsers((prev) => prev.filter((item) => item !== uname))
                          }
                          aria-label={`Hapus @${uname} dari daftar berbagi`}
                          className="min-w-[28px] min-h-[28px] rounded-full flex items-center justify-center text-[#746457] hover:text-[#9B2226] hover:bg-[#FDF2F2] dark:text-[#968B81] dark:hover:text-[#F5A8AB] dark:hover:bg-[#2D1719] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {(() => {
                const availableUsers = usersList.filter((u) => {
                  const lower = u.username?.toLowerCase();
                  if (!lower) return false;
                  if (currentUser?.username && lower === currentUser.username.toLowerCase()) {
                    return false;
                  }
                  return !sharedUsers.includes(lower);
                });
                const isLimitReached = sharedUsers.length >= MAX_SHARED_USERS;

                return (
                  <select
                    id="item-shared-with"
                    value=""
                    disabled={isLimitReached || availableUsers.length === 0}
                    onChange={(e) => {
                      const picked = e.target.value.trim().toLowerCase().replace(/^@+/, '');
                      if (!picked || sharedUsers.length >= MAX_SHARED_USERS) return;
                      setSharedUsers((prev) =>
                        prev.includes(picked) ? prev : [...prev, picked]
                      );
                    }}
                    className={`${inputBaseClass} text-xs sm:text-sm font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed`}
                  >
                    <option value="">
                      {isLimitReached
                        ? 'Maksimal 10 pengguna tercapai'
                        : availableUsers.length === 0
                        ? 'Tidak ada pengguna lain untuk ditambahkan'
                        : 'Tambah pengguna untuk dibagikan...'}
                    </option>
                    {availableUsers.map((u) => (
                      <option key={u.id} value={u.username}>
                        {u.name ? `${u.name} (@${u.username})` : `@${u.username}`}
                      </option>
                    ))}
                  </select>
                );
              })()}

              {sharedUsers.length === 0 && (
                <p className="text-[11px] text-[#746457] dark:text-[#968B81]">
                  Kosongkan jika tautan privat ini hanya untuk Anda sendiri.
                </p>
              )}
            </div>
          )}

          <div className="sticky bottom-0 bg-[#FFFDF9] dark:bg-[#201B18] flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-[#DFD5C6] dark:border-[#332B25] shrink-0 mt-4 -mx-4 -mb-4 sm:-mx-6 sm:-mb-6 pb-[max(0.875rem,env(safe-area-inset-bottom))] z-10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#5B4D42] dark:text-[#C4B9AE] hover:text-[#1E1713] dark:hover:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FFFDF9] dark:focus-visible:ring-offset-[#201B18] transition-colors duration-100 cursor-pointer disabled:opacity-55"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#FFFFFF] dark:border-[#14110F] border-t-transparent rounded-full animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{isEditing ? 'Simpan Perubahan' : 'Simpan Tautan'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
