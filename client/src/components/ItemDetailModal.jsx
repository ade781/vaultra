import React, { useEffect, useState, useRef } from 'react';
import {
  X,
  Clock,
  User,
  Mail,
  Link as LinkIcon,
  Trash2,
  Edit3,
  AlertTriangle,
  Globe,
  Lock,
  Share2,
  Copy,
  Check,
  AlertCircle,
  ExternalLink,
  QrCode,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getWoodPlank } from '../utils/woodTextures';
import { copyToClipboardSafe } from '../utils/clipboardHelper';

const WOOD_SCRIM = 'linear-gradient(rgba(28, 17, 10, 0.64), rgba(34, 20, 11, 0.84))';

function formatDate(dateString) {
  if (!dateString) return '-';
  try {
    const cleanStr = String(dateString).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
      const [y, m, d] = cleanStr.split('-').map(Number);
      const date = new Date(y, m - 1, d);
      if (!isNaN(date.getTime())) {
        return new Intl.DateTimeFormat('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(date);
      }
    }
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return String(dateString);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(cleanStr.includes('T') || cleanStr.includes(':')
        ? { hour: '2-digit', minute: '2-digit' }
        : {}),
    }).format(date);
  } catch {
    return String(dateString);
  }
}

function getSafeHref(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
    }

    if (/^(javascript|data|vbscript|file|blob|mailto|tel):/i.test(trimmed)) {
      return null;
    }

    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
      return null;
    }

    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d)/.test(trimmed)) {
      return null;
    }

    const candidate = trimmed.startsWith('//') ? `https:${trimmed}` : `https://${trimmed}`;
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export default function ItemDetailModal({
  isOpen,
  item,
  currentUser = null,
  onClose,
  onEdit,
  onDelete,
  onError,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [showMobileQr, setShowMobileQr] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [currentItem, setCurrentItem] = useState(item);
  const [modalError, setModalError] = useState('');

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    setCurrentItem(item);
    setConfirmDelete(false);
    setDeleting(false);
    setShowMobileQr(false);
    setModalError('');
    setCopiedKey(null);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [isOpen, item]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      const frame = requestAnimationFrame(() => {
        setIsVisible(true);
        closeBtnRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    } else {
      setIsVisible(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Keyboard navigation and focus trap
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

  if (!isOpen || !currentItem) return null;

  const isPrivate = Boolean(currentItem.isPrivate);
  const woodTexture = getWoodPlank(currentItem.id || currentItem.title || 0);
  const safeHref = getSafeHref(currentItem.url);

  const normalizedCreator =
    typeof currentItem.creator === 'string' ? currentItem.creator.trim().toLowerCase() : '';
  const normalizedUsername =
    typeof currentUser?.username === 'string' ? currentUser.username.trim().toLowerCase() : '';
  const normalizedName =
    typeof currentUser?.name === 'string' ? currentUser.name.trim().toLowerCase() : '';

  const canModify = Boolean(
    currentUser &&
      (currentUser.role === 'admin' ||
        (normalizedCreator && normalizedUsername && normalizedCreator === normalizedUsername) ||
        (normalizedCreator && normalizedName && normalizedCreator === normalizedName))
  );

  const copyToClipboard = async (text, key) => {
    if (!text) return;
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedKey(key);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } else if (onError) {
      onError('Gagal menyalin tautan ke clipboard');
    }
  };

  const handleDelete = async () => {
    if (!canModify) return;
    try {
      setDeleting(true);
      setModalError('');
      await onDelete(currentItem.id);
      onClose();
    } catch (err) {
      setDeleting(false);
      const msg = err?.message || 'Gagal menghapus tautan dari server';
      setModalError(msg);
      if (onError) {
        onError(msg);
      }
    }
  };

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
        aria-labelledby="item-detail-title"
        className={`w-full max-w-2xl bg-[#FFFDF9] dark:bg-[#21150E] border-t sm:border border-[#DDD0BE] dark:border-[#432D1F] shadow-2xl overflow-hidden fixed bottom-0 inset-x-0 rounded-t-3xl max-h-[92dvh] sm:static sm:inset-auto sm:my-auto sm:rounded-3xl sm:max-h-[90vh] flex flex-col transition-[opacity,transform] duration-200 ${
          isVisible ? 'scale-100 opacity-100 translate-y-0' : 'scale-[0.98] opacity-0 translate-y-4 sm:translate-y-2'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hardwood Modal Header Band */}
        <div
          className="relative px-5 sm:px-6 py-4 border-b border-[#26180F] dark:border-[#432D1F] flex items-center justify-between gap-3 overflow-hidden shrink-0"
          style={{
            backgroundColor: '#3B2314',
            backgroundImage: `${WOOD_SCRIM}, url(${woodTexture})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="sm:hidden absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[#FAF4EA]/35 pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#26180F]/80 border border-[#E2B574]/55 flex items-center justify-center text-[#F3DEC0] shrink-0">
              <LinkIcon className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#FAF4EA] uppercase tracking-wider block truncate">
                Detail Tautan Brankas
              </span>
              <span className="text-xs text-[#F3DEC0] block truncate">
                Tautan #{currentItem.id} · {isPrivate ? 'Akses Privat' : 'Akses Publik'}
              </span>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#FAF4EA] hover:bg-[#FAF4EA]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer relative z-10 shrink-0"
            aria-label="Tutup jendela detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain space-y-5 flex-1">
          {modalError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#E4A5A8] dark:border-[#8C3B3F] text-[#9B2226] dark:text-[#F8B4B4] text-xs font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          {/* Top Section: Title, Metadata & QR Code */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-5 pb-5 border-b border-[#DDD0BE] dark:border-[#432D1F]">
            <div className="flex-1 min-w-0 pr-0 sm:pr-4 space-y-2.5 w-full">
              <div className="flex flex-wrap items-center gap-2">
                {isPrivate ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#DFB975] dark:bg-[#3A2609] dark:text-[#FDE68A] dark:border-[#9E7022]">
                    <Lock className="w-3 h-3 stroke-[2.2]" />
                    <span>Privat</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EEF7F1] text-[#1B5E38] border border-[#9ECFB2] dark:bg-[#123222] dark:text-[#A7F3D0] dark:border-[#2C7A52]">
                    <Globe className="w-3 h-3 stroke-[2.2]" />
                    <span>Publik</span>
                  </span>
                )}
                {isPrivate && currentItem.sharedWith && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFE6D8] dark:bg-[#2B1C13] text-[#5A4332] dark:text-[#D6C3AE] text-xs font-medium border border-[#DDD0BE] dark:border-[#432D1F]">
                    <Share2 className="w-3 h-3 text-[#8C5A1E] dark:text-[#E2B574]" />
                    <span className="font-mono text-[#1F140D] dark:text-[#F5EDE0]">
                      @{currentItem.sharedWith}
                    </span>
                  </div>
                )}
              </div>

              <h2
                id="item-detail-title"
                className="font-display text-xl sm:text-2xl font-semibold text-[#1F140D] dark:text-[#F5EDE0] leading-snug break-words"
              >
                {currentItem.title}
              </h2>

              <div className="space-y-1.5 pt-1 text-xs text-[#5A4332] dark:text-[#D6C3AE]">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
                  <span className="text-[#6D533E] dark:text-[#BBA289]">Dibuat:</span>
                  <time
                    dateTime={currentItem.createdAt}
                    className="font-mono font-medium text-[#1F140D] dark:text-[#F5EDE0]"
                  >
                    {formatDate(currentItem.createdAt)}
                  </time>
                </div>

                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
                  <span className="text-[#6D533E] dark:text-[#BBA289]">Pembuat:</span>
                  <span className="font-semibold text-[#1F140D] dark:text-[#F5EDE0]">
                    {currentItem.creator || 'Anonim'}
                  </span>
                </div>

                {currentItem.sourceEmail && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
                    <span className="text-[#6D533E] dark:text-[#BBA289]">Email:</span>
                    <span className="font-mono font-medium text-[#1F140D] dark:text-[#F5EDE0] break-all">
                      {currentItem.sourceEmail}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* QR Code Presentation with Matching Hardwood Frame */}
            {currentItem.url && (
              <>
                <div
                  className="hidden sm:flex shrink-0 flex-col items-center p-3 rounded-2xl border border-[#8E7458] dark:border-[#9E8264] shadow-sm relative overflow-hidden"
                  style={{
                    backgroundColor: '#3B2314',
                    backgroundImage: `${WOOD_SCRIM}, url(${woodTexture})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                  title="Arahkan kamera ponsel Anda untuk memindai tautan"
                >
                  <div className="p-2 rounded-xl bg-[#FFFFFF]">
                    <QRCodeSVG
                      value={currentItem.url}
                      size={104}
                      bgColor="#FFFFFF"
                      fgColor="#1F140D"
                      level="M"
                    />
                  </div>
                  <span className="text-[11px] text-[#F3DEC0] mt-1.5 font-semibold uppercase tracking-wider">
                    Pindai QR
                  </span>
                </div>

                <div className="sm:hidden w-full pt-1">
                  <button
                    type="button"
                    onClick={() => setShowMobileQr((prev) => !prev)}
                    className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F2EA] dark:bg-[#2B1C13] border border-[#8E7458] dark:border-[#9E8264] text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                    aria-expanded={showMobileQr}
                  >
                    <span className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574]" />
                      <span>{showMobileQr ? 'Tutup QR Code Tautan' : 'Tampilkan QR Code Tautan'}</span>
                    </span>
                    {showMobileQr ? (
                      <ChevronUp className="w-4 h-4 text-[#5A4332] dark:text-[#D6C3AE]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#5A4332] dark:text-[#D6C3AE]" />
                    )}
                  </button>
                  {showMobileQr && (
                    <div
                      className="mt-2.5 flex flex-col items-center p-3 rounded-2xl border border-[#8E7458] dark:border-[#9E8264] relative overflow-hidden"
                      style={{
                        backgroundColor: '#3B2314',
                        backgroundImage: `${WOOD_SCRIM}, url(${woodTexture})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <div className="p-2 rounded-xl bg-[#FFFFFF]">
                        <QRCodeSVG
                          value={currentItem.url}
                          size={120}
                          bgColor="#FFFFFF"
                          fgColor="#1F140D"
                          level="M"
                        />
                      </div>
                      <span className="text-[11px] text-[#F3DEC0] mt-1.5 font-semibold uppercase tracking-wider">
                        Pindai QR
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Full URL Box with Safe Buka Link + Salin */}
          {currentItem.url && (
            <div>
              <span className="block text-xs font-semibold text-[#6D533E] dark:text-[#BBA289] uppercase tracking-wider mb-1.5">
                Alamat Tautan
              </span>
              <div className="p-3.5 rounded-2xl bg-[#F7F2EA] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] space-y-3">
                <div className="flex items-start gap-2.5 font-mono text-xs sm:text-sm text-[#1F140D] dark:text-[#F5EDE0] break-all">
                  <LinkIcon className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574] shrink-0 mt-0.5" />
                  {safeHref ? (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline text-[#7A4E1D] dark:text-[#E2B574] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] rounded"
                      title="Buka tautan di tab baru"
                    >
                      {currentItem.url}
                    </a>
                  ) : (
                    <span className="text-[#7A4E1D] dark:text-[#E2B574] font-medium">
                      {currentItem.url}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#DDD0BE] dark:border-[#432D1F]">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(currentItem.url, 'url_link')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#8E7458] dark:border-[#9E8264] text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                    title="Salin tautan"
                    aria-label="Salin tautan ke clipboard"
                  >
                    {copiedKey === 'url_link' ? (
                      <>
                        <Check className="w-4 h-4 text-[#1B5E38] dark:text-[#A7F3D0] stroke-[2.5]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574]" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>

                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#8C5A1E] hover:bg-[#7A4E1D] text-[#FFFFFF] border border-[#7A4E1D] dark:bg-[#E2B574] dark:hover:bg-[#EBC48A] dark:text-[#160E09] dark:border-[#F3DEC0] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
                      title="Buka tautan di tab baru"
                      aria-label="Buka tautan di tab baru"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Buka</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions (Guarded by canModify, safe-area aware on mobile) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#DDD0BE] dark:border-[#432D1F] bg-[#F7F2EA] dark:bg-[#2B1C13] shrink-0">
          {!canModify ? (
            <div className="flex flex-wrap items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2 text-xs text-[#5A4332] dark:text-[#D6C3AE]">
                <Lock className="w-4 h-4 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
                <span>Mode baca. Masuk sebagai pemilik atau admin untuk mengubah tautan ini.</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] bg-[#FFFDF9] dark:bg-[#21150E] border border-[#8E7458] dark:border-[#9E8264] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0"
              >
                Tutup
              </button>
            </div>
          ) : confirmDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 w-full bg-[#FDF2F2] dark:bg-[#3B1517] border border-[#E4A5A8] dark:border-[#8C3B3F] p-3 rounded-xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9B2226] dark:text-[#F8B4B4]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Yakin ingin menghapus tautan ini dari brankas?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#1F140D] dark:text-[#F5EDE0] bg-[#FFFDF9] dark:bg-[#21150E] border border-[#8E7458] dark:border-[#9E8264] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="min-h-[44px] px-4 py-1.5 rounded-xl text-xs font-semibold text-[#FFFFFF] bg-[#9B2226] hover:bg-[#7E1B1E] border border-transparent dark:border-[#F8B4B4]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2226] dark:focus-visible:ring-[#F8B4B4] focus-visible:ring-offset-1 transition-colors duration-100 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {deleting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-[#FFFFFF] border-t-transparent rounded-full animate-spin" />
                      <span>Menghapus...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Ya, Hapus</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[#9B2226] dark:text-[#F8B4B4] hover:bg-[#FDF2F2] dark:hover:bg-[#3B1517] border border-transparent hover:border-[#E4A5A8] dark:hover:border-[#8C3B3F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(currentItem)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] overflow-hidden border border-[#E2B574]/65 dark:border-[#E2B574] shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#F7F2EA] dark:focus-visible:ring-offset-[#2B1C13] transition-[transform,box-shadow] duration-150 cursor-pointer"
                  style={{
                    backgroundColor: '#3B2314',
                    backgroundImage: `${WOOD_SCRIM}, url(${woodTexture})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <Edit3 className="w-4 h-4 text-[#F3DEC0]" />
                  <span>Edit Tautan</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
