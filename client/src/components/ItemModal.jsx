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
import VaultraLogo from './VaultraLogo';
import * as api from '../services/api';
import { WOOD_MEDIA } from '../utils/woodTextures';

function normalizeAndValidateUrl(rawValue) {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return { valid: false, value: null, error: 'Link URL wajib diisi' };

  if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) {
    return { valid: false, value: null, error: 'Protokol tautan tidak didukung. Gunakan http:// atau https://' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    candidate = candidate.startsWith('//') ? `https:${candidate}` : `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, value: null, error: 'Protokol tautan harus http:// atau https://' };
    }
    return { valid: true, value: candidate, error: '' };
  } catch {
    return { valid: false, value: null, error: 'Format Link URL tidak valid. Contoh: https://drive.google.com/...' };
  }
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
  const [sharedWith, setSharedWith] = useState('');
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
      const frame = requestAnimationFrame(() => {
        setIsVisible(true);
      });
      return () => cancelAnimationFrame(frame);
    } else {
      setIsVisible(false);
    }
  }, [isOpen]);

  // Body scroll lock while modal is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Fetch available users once when modal opens for authenticated users (never while typing)
  useEffect(() => {
    let isMounted = true;
    if (isOpen && currentUser) {
      api
        .getUsers()
        .then((users) => {
          if (isMounted && Array.isArray(users)) {
            setUsersList(users);
          }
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

  // Force public access when user is not logged in
  useEffect(() => {
    if (!currentUser && isPrivate) {
      setIsPrivate(false);
      setSharedWith('');
    }
  }, [currentUser, isPrivate]);

  // Synchronize state when modal opens or initialData changes
  useEffect(() => {
    if (isOpen) {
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
        setSharedWith(currentUser && initialData.isPrivate ? initialData.sharedWith || '' : '');
      } else {
        setTitle('');
        setUrl('');
        setCreator(currentUser ? currentUser.name || currentUser.username : '');
        setSourceEmail('');
        setIsPrivate(false);
        setSharedWith('');
      }

      setError('');
      setInvalidField('');
      setLoading(false);
      const timer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialData, currentUser]);

  // Handle ESC key and keyboard Tab focus trap while modal is open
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
        } else {
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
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
          sharedWith: resolvedIsPrivate && sharedWith.trim() ? sharedWith.trim() : null,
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
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#160E09] border border-[#8E7458] dark:border-[#9E8264] text-[#1F140D] dark:text-[#F5EDE0] text-sm placeholder-[#6D533E] dark:placeholder-[#BBA289] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus:border-[#8C5A1E] dark:focus:border-[#E2B574] aria-[invalid=true]:border-[#9B2226] dark:aria-[invalid=true]:border-[#F8B4B4] aria-[invalid=true]:focus-visible:ring-[#9B2226] dark:aria-[invalid=true]:focus-visible:ring-[#F8B4B4] transition-colors duration-100';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#1F140D]/65 dark:bg-[#0A0503]/78 overflow-y-auto transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-link-title"
        className={`w-full max-w-xl bg-[#FFFDF9] dark:bg-[#21150E] border-t sm:border border-[#DDD0BE] dark:border-[#432D1F] shadow-2xl overflow-hidden fixed bottom-0 inset-x-0 rounded-t-3xl max-h-[92dvh] sm:static sm:inset-auto sm:my-auto sm:rounded-3xl sm:max-h-[90vh] flex flex-col transition-[opacity,transform] duration-200 ${
          isVisible ? 'scale-100 opacity-100 translate-y-0' : 'scale-[0.98] opacity-0 translate-y-4 sm:translate-y-2'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Walnut Wood Header Plaque */}
        <div
          className="relative px-5 sm:px-6 py-4 border-b border-[#26180F] dark:border-[#432D1F] flex items-center justify-between gap-3 overflow-hidden shrink-0"
          style={{
            backgroundColor: '#3B2314',
            backgroundImage: `linear-gradient(rgba(22, 13, 7, 0.66), rgba(28, 16, 9, 0.86)), url(${WOOD_MEDIA.grainWalnut})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#E2B574]/60 to-transparent pointer-events-none" />
          <div className="sm:hidden absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[#FAF4EA]/35 pointer-events-none" />

          <div className="flex items-center gap-3 relative z-10 min-w-0">
            <VaultraLogo variant="icon" size={36} className="shrink-0" />
            <div className="min-w-0">
              <h2
                id="modal-link-title"
                className="font-display text-base sm:text-lg font-semibold text-[#FAF4EA] leading-snug truncate"
              >
                {isEditing ? 'Perbarui Tautan' : 'Tambah Tautan Baru'}
              </h2>
              <span className="text-xs text-[#F3DEC0] block mt-0.5 truncate">
                Simpan alamat web atau Google Drive ke brankas kayu Anda.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#FAF4EA] hover:bg-[#FAF4EA]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer relative z-10 shrink-0"
            aria-label="Tutup form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 flex-1">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#E4A5A8] dark:border-[#8C3B3F] text-[#9B2226] dark:text-[#F8B4B4] text-xs font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Field 1: Judul Tautan */}
          <div>
            <label
              htmlFor="modal-item-title"
              className="block text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] mb-1.5 uppercase tracking-wider"
            >
              Judul Tautan <span className="text-[#9B2226] dark:text-[#F8B4B4]">*</span>
            </label>
            <input
              id="modal-item-title"
              ref={inputRef}
              type="text"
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

          {/* Field 2: Link URL */}
          <div>
            <label
              htmlFor="item-url"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] mb-1.5 uppercase tracking-wider"
            >
              <LinkIcon className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574]" />
              <span>
                Link URL <span className="text-[#9B2226] dark:text-[#F8B4B4]">*</span>
              </span>
            </label>
            <input
              id="item-url"
              ref={urlInputRef}
              type="text"
              inputMode="url"
              autoComplete="url"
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

          {/* Field 3: Pembuat & Asal Email (2-col grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-0.5">
            <div>
              {currentUser ? (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="item-creator-readonly"
                      className="text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] uppercase tracking-wider"
                    >
                      Pembuat
                    </label>
                    <span className="text-[11px] font-semibold text-[#1B5E38] bg-[#EEF7F1] border-[#9ECFB2] dark:text-[#A7F3D0] dark:bg-[#123222] dark:border-[#2C7A52] px-2 py-0.5 rounded-full border">
                      Otomatis
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="item-creator-readonly"
                      type="text"
                      readOnly
                      value={currentUser.name || currentUser.username}
                      className="w-full px-3.5 py-2.5 pr-24 rounded-xl bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#C9B7A0] dark:border-[#432D1F] text-[#1F140D] dark:text-[#F5EDE0] text-xs sm:text-sm font-semibold cursor-not-allowed transition-colors duration-100"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#5A4332] dark:text-[#D6C3AE] text-xs font-mono">
                      @{currentUser.username}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="item-creator"
                      className="text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] uppercase tracking-wider"
                    >
                      Pembuat <span className="text-[#9B2226] dark:text-[#F8B4B4]">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-[#9B2226] bg-[#FDF2F2] border-[#E4A5A8] dark:text-[#F8B4B4] dark:bg-[#3B1517] dark:border-[#8C3B3F] px-2 py-0.5 rounded-full border">
                      Wajib (Tamu)
                    </span>
                  </div>
                  <input
                    id="item-creator"
                    ref={creatorInputRef}
                    type="text"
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
                className="block text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] mb-1.5 uppercase tracking-wider"
              >
                Asal Email (Opsional)
              </label>
              <input
                id="item-source-email"
                type="email"
                value={sourceEmail}
                onChange={(e) => setSourceEmail(e.target.value)}
                placeholder="nama@email.com"
                className={`${inputBaseClass} font-mono text-xs sm:text-sm`}
              />
            </div>
          </div>

          {/* Field 4: Status Privasi */}
          <fieldset className="pt-0.5">
            <legend className="block text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] mb-2 uppercase tracking-wider">
              Status Privasi
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={!isPrivate}
                onClick={() => {
                  setIsPrivate(false);
                  setSharedWith('');
                }}
                className={`min-h-[44px] flex items-center gap-2.5 p-3 rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer ${
                  !isPrivate
                    ? 'bg-[#EEF7F1] border-[#1B5E38] text-[#1B5E38] dark:bg-[#123222] dark:border-[#2C7A52] dark:text-[#A7F3D0]'
                    : 'bg-[#FFFDF9] border-[#8E7458]/60 text-[#5A4332] hover:border-[#8E7458] dark:bg-[#2B1C13] dark:border-[#432D1F] dark:text-[#D6C3AE] dark:hover:border-[#9E8264]'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    !isPrivate
                      ? 'bg-[#1B5E38] text-[#FFFFFF] dark:bg-[#2C7A52] dark:text-[#FFFFFF]'
                      : 'bg-[#EFE6D8] text-[#5A4332] dark:bg-[#160E09] dark:text-[#D6C3AE]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Publik</span>
                  <span
                    className={`text-[11px] block leading-tight ${
                      !isPrivate
                        ? 'text-[#1B5E38] dark:text-[#A7F3D0]'
                        : 'text-[#5A4332] dark:text-[#BBA289]'
                    }`}
                  >
                    Terbuka untuk semua
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={!currentUser}
                aria-pressed={Boolean(currentUser && isPrivate)}
                onClick={() => {
                  if (currentUser) {
                    setIsPrivate(true);
                  }
                }}
                className={`min-h-[44px] flex items-center gap-2.5 p-3 rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 ${
                  !currentUser
                    ? 'bg-[#EFE6D8] border-[#DDD0BE] text-[#6D533E] dark:bg-[#2B1C13]/70 dark:border-[#432D1F] dark:text-[#BBA289] opacity-70 cursor-not-allowed'
                    : isPrivate
                    ? 'bg-[#FEF6E6] border-[#8C5A1E] text-[#1F140D] dark:bg-[#3A2609] dark:border-[#E2B574] dark:text-[#FDE68A] cursor-pointer'
                    : 'bg-[#FFFDF9] border-[#8E7458]/60 text-[#5A4332] hover:border-[#8E7458] dark:bg-[#2B1C13] dark:border-[#432D1F] dark:text-[#D6C3AE] dark:hover:border-[#9E8264] cursor-pointer'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    currentUser && isPrivate
                      ? 'bg-[#8C5A1E] text-[#FFFFFF] dark:bg-[#E2B574] dark:text-[#160E09]'
                      : 'bg-[#EFE6D8] text-[#5A4332] dark:bg-[#160E09] dark:text-[#D6C3AE]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Privat</span>
                  <span
                    className={`text-[11px] block leading-tight ${
                      currentUser && isPrivate
                        ? 'text-[#5A4332] dark:text-[#FDE68A]'
                        : 'text-[#5A4332] dark:text-[#BBA289]'
                    }`}
                  >
                    Hanya akun tertentu
                  </span>
                </div>
              </button>
            </div>

            {!currentUser && (
              <p className="mt-2 text-xs text-[#6D533E] dark:text-[#BBA289]">
                Masuk ke akun terlebih dahulu untuk menyimpan tautan privat.
              </p>
            )}
          </fieldset>

          {/* Bagikan Akses Privat Dropdown */}
          {currentUser && isPrivate && (
            <div className="p-3.5 rounded-2xl bg-[#F7F2EA] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] space-y-2">
              <label
                htmlFor="item-shared-with"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#5A4332] dark:text-[#D6C3AE]"
              >
                <Share2 className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574]" />
                <span>Bagikan Akses Privat ke Pengguna Tertentu:</span>
              </label>
              <select
                id="item-shared-with"
                value={sharedWith}
                onChange={(e) => setSharedWith(e.target.value)}
                className={`${inputBaseClass} text-xs sm:text-sm font-medium cursor-pointer`}
              >
                <option value="">(Hanya saya / Simpan pribadi)</option>
                {usersList
                  .filter(
                    (u) =>
                      !currentUser?.username ||
                      u.username?.toLowerCase() !== currentUser.username.toLowerCase()
                  )
                  .map((u) => (
                    <option key={u.id} value={u.username}>
                      {u.name ? `${u.name} (@${u.username})` : `@${u.username}`}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Sticky Footer Actions */}
          <div className="sticky bottom-0 bg-[#FFFDF9] dark:bg-[#21150E] flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-[#DDD0BE] dark:border-[#432D1F] shrink-0 mt-4 -mx-4 -mb-4 sm:-mx-6 sm:-mb-6 pb-[max(0.875rem,env(safe-area-inset-bottom))] z-10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#5A4332] dark:text-[#D6C3AE] hover:text-[#1F140D] dark:hover:text-[#F5EDE0] hover:bg-[#EFE6D8] dark:hover:bg-[#2B1C13] border border-[#8E7458] dark:border-[#9E8264] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8C5A1E] dark:text-[#160E09] dark:bg-[#E2B574] dark:hover:bg-[#EBC48A] dark:border-[#F3DEC0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FFFDF9] dark:focus-visible:ring-offset-[#21150E] transition-colors duration-100 cursor-pointer disabled:opacity-55"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#FAF4EA] dark:border-[#160E09] border-t-transparent rounded-full animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5] text-[#E2B574] dark:text-[#160E09]" />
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
