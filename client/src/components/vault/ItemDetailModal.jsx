import React, { useEffect, useState, useRef } from 'react';
import {
  X,
  Clock,
  User,
  Mail,
  Link as LinkIcon,
  Trash2,
  Edit3,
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
import ErrorBoundary from '../layout/ErrorBoundary';
import { copyToClipboardSafe } from '../../utils/clipboardHelper';
import { getSafeHref } from '../../utils/urlValidation';
import { getDomainMeta } from '../../utils/linkHelpers';
import { WOOD_MEDIA, getWoodPlank } from '../../utils/woodTextures';

const MAX_QR_URL_LENGTH = 1800;

function parseSharedUsers(raw) {
  if (!raw) return [];
  const list = String(raw)
    .split(',')
    .map((s) => s.trim().toLowerCase().replace(/^@+/, ''))
    .filter(Boolean);
  return Array.from(new Set(list));
}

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

export default function ItemDetailModal({
  isOpen,
  item,
  currentUser = null,
  onClose,
  onEdit,
  onDelete,
  onError,
}) {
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
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      const frame = requestAnimationFrame(() => {
        setIsVisible(true);
        closeBtnRef.current?.focus();
      });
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

  if (!isOpen || !currentItem) return null;

  const isPrivate = Boolean(currentItem.isPrivate);
  const sharedList = parseSharedUsers(currentItem.sharedWith);
  const safeHref = getSafeHref(currentItem.url);
  const canRenderQr = Boolean(currentItem.url && currentItem.url.length <= MAX_QR_URL_LENGTH);
  const { Icon: DomainIcon, label: domainLabel, toneClass: domainToneClass } = getDomainMeta(
    currentItem.url
  );
  const qrWoodTexture = getWoodPlank(currentItem.id || currentItem.title || 0);

  const normalizedCreator =
    typeof currentItem.creator === 'string' ? currentItem.creator.trim().toLowerCase() : '';
  const normalizedUsername =
    typeof currentUser?.username === 'string' ? currentUser.username.trim().toLowerCase() : '';
  const normalizedName =
    typeof currentUser?.name === 'string' ? currentUser.name.trim().toLowerCase() : '';

  const canModify = Boolean(
    currentUser &&
      (currentUser.role === 'admin' ||
        (currentItem.ownerId != null && currentItem.ownerId === currentUser.id) ||
        (normalizedCreator && normalizedUsername && normalizedCreator === normalizedUsername) ||
        (normalizedCreator && normalizedName && normalizedCreator === normalizedName))
  );

  const copyToClipboard = async (text, key) => {
    if (!text) return;
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } else if (onError) {
      onError('Gagal menyalin tautan ke clipboard');
    }
  };

  const handleDelete = () => {
    if (!canModify) return;
    onDelete(currentItem.id);
    onClose();
  };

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
        aria-labelledby="item-detail-title"
        className={`w-full max-w-2xl bg-[#FFFDF9] dark:bg-[#201B18] border-t sm:border border-[#DFD5C6] dark:border-[#332B25] shadow-2xl dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_24px_48px_-12px_rgba(0,0,0,0.85)] overflow-hidden fixed bottom-0 inset-x-0 rounded-t-3xl max-h-[92dvh] sm:static sm:inset-auto sm:my-auto sm:rounded-3xl sm:max-h-[90vh] flex flex-col transition-[opacity,transform] duration-200 ${
          isVisible
            ? 'scale-100 opacity-100 translate-y-0'
            : 'scale-[0.98] opacity-0 translate-y-4 sm:translate-y-2'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative px-5 sm:px-6 pt-5 pb-4 bg-[#FAF6EF] dark:bg-[#171311] border-b border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-between gap-3 overflow-hidden shrink-0">
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-1.5 pointer-events-none opacity-100 dark:opacity-0 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              backgroundColor: '#C9A477',
              backgroundImage: `linear-gradient(90deg, rgba(250, 243, 232, 0.14), rgba(155, 91, 34, 0.14)), url(${WOOD_MEDIA.honeyOakBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-1.5 pointer-events-none opacity-0 dark:opacity-100 transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              backgroundColor: '#3B281B',
              backgroundImage: `linear-gradient(90deg, rgba(24, 18, 14, 0.2), rgba(226, 181, 116, 0.14)), url(${WOOD_MEDIA.walnutSeamlessBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="sm:hidden absolute top-2.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-[#C5B6A2]/60 dark:bg-[#463B33] pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${domainToneClass}`}
              title={domainLabel}
            >
              <DomainIcon className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] uppercase tracking-wider block truncate">
                Detail Tautan Brankas
              </span>
              <span className="text-xs text-[#5B4D42] dark:text-[#C4B9AE] block truncate">
                Tautan #{currentItem.id} · {isPrivate ? 'Akses Privat' : 'Akses Publik'}
              </span>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer relative z-10 shrink-0"
            aria-label="Tutup jendela detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain space-y-5 flex-1">
          {modalError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-[#9B2226] dark:text-[#F5A8AB] text-xs font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-start justify-between gap-5 pb-5 border-b border-[#ECE4D8] dark:border-[#332B25]">
            <div className="flex-1 min-w-0 pr-0 sm:pr-4 space-y-2.5 w-full">
              <div className="flex flex-wrap items-center gap-2">
                {isPrivate ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F8EAE6] text-[#9A422B] border border-[#E4BFB4] dark:bg-[#2D1D19] dark:text-[#E59A84] dark:border-[#5C362C]">
                    <Lock className="w-3 h-3 stroke-[2.2]" />
                    <span>Privat</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D]">
                    <Globe className="w-3 h-3 stroke-[2.2]" />
                    <span>Publik</span>
                  </span>
                )}
                {isPrivate && sharedList.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sharedList.map((uname) => (
                      <span
                        key={uname}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFE9DF] dark:bg-[#29231F] text-[#5B4D42] dark:text-[#C4B9AE] text-xs font-medium border border-[#DFD5C6] dark:border-[#463B33]"
                      >
                        <Share2 className="w-3 h-3 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                        <span className="font-mono text-[#1E1713] dark:text-[#F4F1EC]">
                          @{uname}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <h2
                id="item-detail-title"
                className="font-display text-xl sm:text-2xl font-semibold text-[#1E1713] dark:text-[#F4F1EC] leading-snug break-words"
              >
                {currentItem.title}
              </h2>

              <div className="space-y-1.5 pt-1 text-xs text-[#5B4D42] dark:text-[#C4B9AE]">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                  <span className="text-[#746457] dark:text-[#968B81]">Dibuat:</span>
                  <time
                    dateTime={currentItem.createdAt}
                    className="font-mono font-medium text-[#1E1713] dark:text-[#F4F1EC]"
                  >
                    {formatDate(currentItem.createdAt)}
                  </time>
                </div>

                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                  <span className="text-[#746457] dark:text-[#968B81]">Pembuat:</span>
                  <span className="font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
                    {currentItem.creator || 'Anonim'}
                  </span>
                </div>

                {currentItem.sourceEmail && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                    <span className="text-[#746457] dark:text-[#968B81]">Email:</span>
                    <span className="font-mono font-medium text-[#1E1713] dark:text-[#F4F1EC] break-all">
                      {currentItem.sourceEmail}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {canRenderQr && (
              <ErrorBoundary compact message="QR tidak dapat dirender untuk URL ini.">
                <div
                  className="hidden sm:flex shrink-0 flex-col items-center p-3 rounded-2xl border border-[#C5B095] dark:border-[#463B33] shadow-sm"
                  style={{
                    backgroundColor: '#5C3A21',
                    backgroundImage: `linear-gradient(145deg, rgba(46, 30, 18, 0.28), rgba(24, 14, 8, 0.48)), url(${qrWoodTexture})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                  title="Arahkan kamera ponsel Anda untuk memindai tautan"
                >
                  <div className="p-2 rounded-xl bg-[#FFFFFF] shadow-xs">
                    <QRCodeSVG
                      value={currentItem.url}
                      size={104}
                      bgColor="#FFFFFF"
                      fgColor="#1E1713"
                      level="M"
                    />
                  </div>
                  <span className="text-[11px] text-[#FAF3E8] drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)] mt-1.5 font-semibold uppercase tracking-wider">
                    Pindai QR
                  </span>
                </div>

                <div className="sm:hidden w-full pt-1">
                  <button
                    type="button"
                    onClick={() => setShowMobileQr((prev) => !prev)}
                    className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F3ECE2] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                    aria-expanded={showMobileQr}
                  >
                    <span className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                      <span>{showMobileQr ? 'Tutup QR Code Tautan' : 'Tampilkan QR Code Tautan'}</span>
                    </span>
                    {showMobileQr ? (
                      <ChevronUp className="w-4 h-4 text-[#5B4D42] dark:text-[#C4B9AE]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#5B4D42] dark:text-[#C4B9AE]" />
                    )}
                  </button>
                  {showMobileQr && (
                    <div
                      className="mt-2.5 flex flex-col items-center p-3 rounded-2xl border border-[#C5B095] dark:border-[#463B33] shadow-sm"
                      style={{
                        backgroundColor: '#5C3A21',
                        backgroundImage: `linear-gradient(145deg, rgba(46, 30, 18, 0.28), rgba(24, 14, 8, 0.48)), url(${qrWoodTexture})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <div className="p-2 rounded-xl bg-[#FFFFFF] shadow-xs">
                        <QRCodeSVG
                          value={currentItem.url}
                          size={120}
                          bgColor="#FFFFFF"
                          fgColor="#1E1713"
                          level="M"
                        />
                      </div>
                      <span className="text-[11px] text-[#FAF3E8] drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)] mt-1.5 font-semibold uppercase tracking-wider">
                        Pindai QR
                      </span>
                    </div>
                  )}
                </div>
              </ErrorBoundary>
            )}
          </div>

          {currentItem.url && (
            <div>
              <span className="block text-xs font-semibold text-[#746457] dark:text-[#968B81] uppercase tracking-wider mb-1.5">
                Alamat Tautan
              </span>
              <div className="p-3.5 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#14110F] border border-[#E5DBC9] dark:border-[#332B25] space-y-3">
                <div className="flex items-start gap-2.5 font-mono text-xs sm:text-sm text-[#1E1713] dark:text-[#F4F1EC] break-all">
                  <LinkIcon className="w-4 h-4 text-[#345C84] dark:text-[#7AA7D4] shrink-0 mt-0.5" />
                  {safeHref ? (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline text-[#345C84] dark:text-[#7AA7D4] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] rounded"
                      title="Buka tautan di tab baru"
                    >
                      {currentItem.url}
                    </a>
                  ) : (
                    <span className="text-[#345C84] dark:text-[#7AA7D4] font-medium">
                      {currentItem.url}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5DBC9] dark:border-[#332B25]">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(currentItem.url, 'url_link')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#C5B6A2] dark:border-[#463B33] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                    title="Salin tautan"
                    aria-label="Salin tautan ke clipboard"
                  >
                    {copiedKey === 'url_link' ? (
                      <>
                        <Check className="w-4 h-4 text-[#1F5E3F] dark:text-[#6CC496] stroke-[2.5]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#5B4D42] dark:text-[#C4B9AE]" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>

                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#E7EFF7] hover:bg-[#345C84] text-[#345C84] hover:text-[#FFFFFF] border border-[#C4D6E8] hover:border-[#345C84] dark:bg-[#1A2532] dark:hover:bg-[#7AA7D4] dark:text-[#7AA7D4] dark:hover:text-[#14110F] dark:border-[#2E435A] dark:hover:border-[#7AA7D4] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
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

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#DFD5C6] dark:border-[#332B25] bg-[#FAF6EF] dark:bg-[#171311] shrink-0">
          {!canModify ? (
            <div className="flex flex-wrap items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2 text-xs text-[#5B4D42] dark:text-[#C4B9AE]">
                <Lock className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
                <span>Mode baca. Masuk sebagai pemilik atau admin untuk mengubah tautan ini.</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] bg-[#FFFDF9] dark:bg-[#201B18] border border-[#C5B6A2] dark:border-[#463B33] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer shrink-0"
              >
                Tutup
              </button>
            </div>
          ) : (
            <>
              <div>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[#9B2226] dark:text-[#F5A8AB] hover:bg-[#FDF2F2] dark:hover:bg-[#2D1719] border border-transparent hover:border-[#E4A5A8] dark:hover:border-[#6B2C30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(currentItem)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FAF6EF] dark:focus-visible:ring-offset-[#171311] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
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
