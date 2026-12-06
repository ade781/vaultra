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
  Archive,
  CreditCard,
  FileText,
  Key,
  BookOpen,
  Copy,
  Check,
  Eye,
  EyeOff,
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  QrCode,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getWoodPlank } from '../utils/woodTextures';
import { getExpiryDetails, addDaysOrYearsToDate } from '../utils/cardHelper';
import { copyToClipboardSafe } from '../utils/clipboardHelper';
import { playDrawerGlide, playTumblerTick } from '../utils/soundHelper';
import * as api from '../services/api';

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
  onItemUpdated,
  onError,
  isPrivacyMode = false,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [showSecret, setShowSecret] = useState(false);
  const [extendingCardId, setExtendingCardId] = useState(null);
  const [recentlyExtendedIndex, setRecentlyExtendedIndex] = useState(null);
  const [showMobileQr, setShowMobileQr] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [currentItem, setCurrentItem] = useState(item);
  const [modalError, setModalError] = useState('');

  const dialogRef = useRef(null);

  useEffect(() => {
    setCurrentItem(item);
    setConfirmDelete(false);
    setDeleting(false);
    setShowSecret(false);
    setExtendingCardId(null);
    setRecentlyExtendedIndex(null);
    setShowMobileQr(false);
    setModalError('');
  }, [isOpen, item]);

  useEffect(() => {
    if (isOpen) {
      playDrawerGlide();
      const frame = requestAnimationFrame(() => {
        setIsVisible(true);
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
  const type = currentItem.type || 'link';
  const metadata = currentItem.metadata || {};
  const woodTexture = getWoodPlank(currentItem.id || currentItem.title || 0);

  const canModify = Boolean(
    currentUser &&
      (currentUser.role === 'admin' ||
        currentItem.creator === currentUser.username ||
        (currentUser.name && currentItem.creator === currentUser.name))
  );

  const copyToClipboard = async (text, key) => {
    if (!text) return;
    playTumblerTick();
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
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
      const msg = err.message || 'Gagal menghapus item dari server';
      setModalError(msg);
      if (onError) {
        onError(msg);
      }
    }
  };

  const handleQuickExtend = async (cardIndex, extensionType) => {
    if (!canModify) return;
    const existingCards = metadata.cards || [];
    if (!existingCards[cardIndex]) return;

    const targetCard = existingCards[cardIndex];
    setExtendingCardId(`${cardIndex}_${extensionType}`);
    setModalError('');

    const newExpiry =
      extensionType === '30d'
        ? addDaysOrYearsToDate(targetCard.expiryDate, { days: 30 })
        : addDaysOrYearsToDate(targetCard.expiryDate, { years: 1 });

    const digits = targetCard.lastDigits || targetCard.last4 || '';

    const updatedCards = existingCards.map((c, i) =>
      i === cardIndex
        ? {
            ...c,
            lastDigits: digits,
            last4: digits,
            expiryDate: newExpiry,
          }
        : c
    );

    const updatedPayload = {
      ...currentItem,
      metadata: {
        ...metadata,
        cards: updatedCards,
      },
    };

    try {
      const saved = await api.updateItem(currentItem.id, updatedPayload);
      const finalItem = saved || updatedPayload;
      setCurrentItem(finalItem);
      setRecentlyExtendedIndex(cardIndex);
      setTimeout(() => {
        setRecentlyExtendedIndex(null);
      }, 2500);
      if (onItemUpdated) {
        onItemUpdated(finalItem);
      }
    } catch (err) {
      const msg = err.message || 'Gagal memperpanjang masa aktif kartu di server';
      setModalError(msg);
      if (onError) {
        onError(msg);
      }
    } finally {
      setExtendingCardId(null);
    }
  };

  const getTypeIcon = () => {
    switch (type) {
      case 'card_reminder':
        return CreditCard;
      case 'document':
        return FileText;
      case 'credential':
        return Key;
      case 'note':
        return BookOpen;
      case 'link':
      default:
        return Archive;
    }
  };

  const TypeIcon = getTypeIcon();

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1F140D]/65 overflow-y-auto transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-detail-title"
        className={`w-full max-w-2xl rounded-3xl bg-[#FFFDF9] border border-[#DDD0BE] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col transition-[opacity,transform] duration-200 ${
          isVisible ? 'scale-100 opacity-100 translate-y-0' : 'scale-[0.97] opacity-0 translate-y-2'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Wood Plank Modal Header Band */}
        <div
          className="relative px-5 sm:px-6 py-4 border-b border-[#26180F] flex items-center justify-between overflow-hidden shrink-0"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(28, 16, 9, 0.72) 0%, rgba(28, 16, 9, 0.88) 100%), url(${woodTexture})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="flex items-center gap-3 relative z-10 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#26180F]/80 border border-[#E2B574]/55 flex items-center justify-center text-[#F3DEC0] shrink-0">
              <TypeIcon className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#FAF4EA] uppercase tracking-wider block truncate">
                Detail Kompartemen Brankas
              </span>
              <span className="text-xs text-[#F3DEC0] block">
                Kompartemen #{currentItem.id} ({isPrivate ? 'Akses Privat' : 'Akses Publik'})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#FAF4EA] hover:bg-[#FAF4EA]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer relative z-10 shrink-0"
            aria-label="Tutup jendela detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {modalError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDF2F2] border border-[#E4A5A8] text-[#9B2226] text-xs font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-[#9B2226] shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          {/* Top Section: Title, Metadata & Optional QR */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-5 pb-5 border-b border-[#DDD0BE]">
            <div className="flex-1 min-w-0 pr-0 sm:pr-4 space-y-2.5 w-full">
              <div className="flex flex-wrap items-center gap-2">
                {isPrivate ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#DFB975]">
                    <Lock className="w-3 h-3 stroke-[2.2]" />
                    <span>Privat</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EEF7F1] text-[#1B5E38] border border-[#9ECFB2]">
                    <Globe className="w-3 h-3 stroke-[2.2]" />
                    <span>Publik</span>
                  </span>
                )}
                {isPrivate && currentItem.sharedWith && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFE6D8] text-[#5A4332] text-xs font-medium border border-[#DDD0BE]">
                    <Share2 className="w-3 h-3 text-[#8C5A1E]" />
                    <span className="font-mono text-[#1F140D]">@{currentItem.sharedWith}</span>
                  </div>
                )}
              </div>

              <h2
                id="item-detail-title"
                className="font-display text-xl sm:text-2xl font-semibold text-[#1F140D] leading-snug break-words"
              >
                {currentItem.title}
              </h2>

              <div className="space-y-1.5 pt-1 text-xs text-[#5A4332]">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                  <span className="text-[#6D533E]">Dibuat:</span>
                  <time dateTime={currentItem.createdAt} className="font-mono font-medium text-[#1F140D]">
                    {formatDate(currentItem.createdAt)}
                  </time>
                </div>

                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                  <span className="text-[#6D533E]">Pembuat:</span>
                  <span className="font-semibold text-[#1F140D]">
                    {currentItem.creator || 'Anonim'}
                  </span>
                </div>

                {currentItem.sourceEmail && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                    <span className="text-[#6D533E]">Email:</span>
                    <span className="font-mono font-medium text-[#1F140D] break-all">
                      {currentItem.sourceEmail}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* QR Code Presentation */}
            {currentItem.url && (
              <>
                <div
                  className="hidden sm:flex shrink-0 flex-col items-center p-3 rounded-2xl border border-[#8E7458] shadow-sm relative overflow-hidden"
                  style={{
                    backgroundImage: `linear-gradient(180deg, rgba(28, 16, 9, 0.78) 0%, rgba(28, 16, 9, 0.92) 100%), url(${woodTexture})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                  title="Arahkan kamera ponsel Anda untuk memindai tautan"
                >
                  <div className="p-2 rounded-xl bg-[#FFFFFF]">
                    <QRCodeSVG
                      value={currentItem.url}
                      size={100}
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
                    className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#F7F2EA] border border-[#8E7458] text-xs font-semibold text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
                    aria-expanded={showMobileQr}
                  >
                    <span className="flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-[#8C5A1E]" />
                      <span>{showMobileQr ? 'Tutup QR Code Tautan' : 'Tampilkan QR Code Tautan'}</span>
                    </span>
                    {showMobileQr ? (
                      <ChevronUp className="w-4 h-4 text-[#5A4332]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#5A4332]" />
                    )}
                  </button>
                  {showMobileQr && (
                    <div
                      className="mt-2.5 flex flex-col items-center p-3 rounded-2xl border border-[#8E7458] relative overflow-hidden"
                      style={{
                        backgroundImage: `linear-gradient(180deg, rgba(28, 16, 9, 0.78) 0%, rgba(28, 16, 9, 0.92) 100%), url(${woodTexture})`,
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

          {/* DYNAMIC COMPARTMENT DETAIL SECTION */}

          {/* A. CARD REMINDER */}
          {type === 'card_reminder' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#8C5A1E]" />
                  <h3 className="font-display text-base font-semibold text-[#1F140D]">
                    Daftar Kartu &amp; Masa Aktif ({metadata.cards?.length || 0} Nomor)
                  </h3>
                </div>
                {canModify && (
                  <span className="text-xs text-[#6D533E]">Perpanjang cepat 1-klik</span>
                )}
              </div>

              <div className="space-y-2.5">
                {(metadata.cards || []).map((card, idx) => {
                  const details = getExpiryDetails(card.expiryDate);
                  const is30dLoading = extendingCardId === `${idx}_30d`;
                  const is1yLoading = extendingCardId === `${idx}_1y`;
                  const isRecentlyExtended = recentlyExtendedIndex === idx;

                  const cardRowStyle = isRecentlyExtended
                    ? 'border-[#1B5E38] bg-[#EEF7F1] transition-colors duration-150'
                    : 'bg-[#F7F2EA] border-[#DDD0BE] transition-colors duration-100';

                  return (
                    <div
                      key={card.id || idx}
                      className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardRowStyle}`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#5A4332] bg-[#EFE6D8] px-2 py-0.5 rounded-md border border-[#DDD0BE]">
                            #{idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[#1F140D]">
                            {card.label || `Nomor ${idx + 1}`}
                          </span>
                          {isRecentlyExtended && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B5E38] bg-[#EEF7F1] border border-[#9ECFB2] px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>Diperpanjang</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-[#5A4332]">
                          <span>Nomor:</span>
                          <strong className="font-mono tracking-wider text-[#7A4E1D]">
                            {isPrivacyMode ? '•••• ••••' : `•••• ${card.lastDigits || card.last4 || '----'}`}
                          </strong>
                          {(card.lastDigits || card.last4) && !isPrivacyMode && (
                            <button
                              type="button"
                              onClick={() => copyToClipboard(card.lastDigits || card.last4, `card_${idx}`)}
                              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
                              title="Salin 4 digit terakhir"
                              aria-label="Salin 4 digit terakhir kartu"
                            >
                              {copiedKey === `card_${idx}` ? (
                                <Check className="w-4 h-4 text-[#1B5E38] stroke-[2.5]" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <span className="text-xs text-[#6D533E]">Masa Aktif:</span>
                          <span className="font-mono text-xs font-semibold text-[#1F140D]">
                            {card.expiryDate ? formatDate(card.expiryDate) : 'Belum diatur'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${details.badgeClass}`}
                          >
                            {details.status === 'expired' || details.status === 'today' ? (
                              <AlertCircle className="w-3 h-3 shrink-0" />
                            ) : details.status === 'warning' ? (
                              <Clock className="w-3 h-3 shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                            )}
                            <span>{details.label}</span>
                          </span>
                        </div>
                      </div>

                      {/* Quick Extend Actions (Owner / Admin Only) */}
                      {canModify && (
                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => handleQuickExtend(idx, '30d')}
                            disabled={Boolean(extendingCardId)}
                            className="min-h-[44px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold bg-[#FFFDF9] hover:bg-[#EFE6D8] text-[#1F140D] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer disabled:opacity-50"
                            title="Perpanjang 30 hari dari tanggal aktif"
                          >
                            {is30dLoading ? (
                              <span className="w-3.5 h-3.5 border-2 border-[#1F140D] border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <CalendarPlus className="w-3.5 h-3.5 text-[#8C5A1E]" />
                            )}
                            <span>{is30dLoading ? 'Menyimpan...' : '+30 Hari'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickExtend(idx, '1y')}
                            disabled={Boolean(extendingCardId)}
                            className="min-h-[44px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold bg-[#E2B574] hover:bg-[#D7A45E] text-[#1F140D] border border-[#8C5A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer disabled:opacity-50"
                            title="Perpanjang 1 tahun dari tanggal aktif"
                          >
                            {is1yLoading ? (
                              <span className="w-3.5 h-3.5 border-2 border-[#1F140D] border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <CalendarPlus className="w-3.5 h-3.5 text-[#1F140D]" />
                            )}
                            <span>{is1yLoading ? 'Menyimpan...' : '+1 Tahun'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* B. DOCUMENT & NIK */}
          {type === 'document' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6D533E]">
                    {metadata.docType || 'Nomor Identitas'}
                  </span>
                  {metadata.docNumber && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(metadata.docNumber, 'doc_num')}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#8E7458] text-xs font-semibold text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
                    >
                      {copiedKey === 'doc_num' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1B5E38] stroke-[2.5]" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#8C5A1E]" />
                          <span>Salin Nomor</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="font-mono text-base sm:text-lg font-semibold text-[#1F140D] tracking-wider bg-[#FFFDF9] p-3 rounded-xl border border-[#DDD0BE] break-all">
                  {isPrivacyMode ? '•••• •••• •••• ••••' : metadata.docNumber || 'Tidak tercatat'}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div>
                    <span className="text-[#6D533E] block">Nama Pemilik:</span>
                    <strong className="text-[#1F140D] text-sm">{metadata.holderName || '-'}</strong>
                  </div>
                  <div>
                    <span className="text-[#6D533E] block">Masa Berlaku:</span>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <strong className="font-mono text-[#1F140D] text-sm">
                        {metadata.expiryDate ? formatDate(metadata.expiryDate) : 'Seumur Hidup'}
                      </strong>
                      {metadata.expiryDate && (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                            getExpiryDetails(metadata.expiryDate).badgeClass
                          }`}
                        >
                          {getExpiryDetails(metadata.expiryDate).label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {metadata.notes && (
                  <div className="pt-2.5 border-t border-[#DDD0BE] text-xs text-[#5A4332]">
                    <span className="text-[#6D533E] block mb-1">Catatan Tambahan:</span>
                    <p className="whitespace-pre-wrap leading-relaxed">{metadata.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* C. CREDENTIAL */}
          {type === 'credential' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-3">
                {metadata.username && (
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#FFFDF9] border border-[#DDD0BE]">
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D533E] block">
                        Username / Akun
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#1F140D] break-all">
                        {metadata.username}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(metadata.username, 'cred_user')}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7F2EA] border border-[#8E7458] text-xs font-semibold text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer shrink-0"
                    >
                      {copiedKey === 'cred_user' ? (
                        <Check className="w-3.5 h-3.5 text-[#1B5E38] stroke-[2.5]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#8C5A1E]" />
                      )}
                      <span>{copiedKey === 'cred_user' ? 'Tersalin' : 'Salin'}</span>
                    </button>
                  </div>
                )}

                {metadata.secret && (
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#FFFDF9] border border-[#DDD0BE]">
                    <div className="flex-1 min-w-0 pr-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D533E] block">
                        Sandi / Token / Kunci Rahasia
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#7A4E1D] break-all">
                        {isPrivacyMode
                          ? '••••••••••••'
                          : showSecret
                          ? metadata.secret
                          : '••••••••••••'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isPrivacyMode && (
                        <button
                          type="button"
                          onClick={() => setShowSecret((prev) => !prev)}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[#8E7458] text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
                          title={showSecret ? 'Sembunyikan sandi' : 'Perlihatkan sandi'}
                          aria-label={showSecret ? 'Sembunyikan sandi' : 'Perlihatkan sandi'}
                        >
                          {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyToClipboard(metadata.secret, 'cred_sec')}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7F2EA] border border-[#8E7458] text-xs font-semibold text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
                        aria-label="Salin sandi"
                      >
                        {copiedKey === 'cred_sec' ? (
                          <Check className="w-3.5 h-3.5 text-[#1B5E38] stroke-[2.5]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#8C5A1E]" />
                        )}
                        <span>{copiedKey === 'cred_sec' ? 'Tersalin' : 'Salin Sandi'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {metadata.notes && (
                  <div className="text-xs text-[#5A4332] pt-1">
                    <span className="text-[#6D533E] block mb-1">Catatan / Kode Pemulihan:</span>
                    <p className="whitespace-pre-wrap font-mono text-xs bg-[#FFFDF9] p-3 rounded-xl border border-[#DDD0BE] text-[#1F140D]">
                      {metadata.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* D. NOTE */}
          {type === 'note' && (
            <div className="space-y-2">
              <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#6D533E] block">
                  Kategori: {metadata.category || 'Pribadi'}
                </span>
                <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#DDD0BE] text-sm text-[#1F140D] leading-relaxed whitespace-pre-wrap">
                  {isPrivacyMode ? (
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EFE6D8] border border-[#DDD0BE] text-xs font-semibold text-[#5A4332]">
                        <Lock className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                        <span>Isi catatan disensor oleh Privacy Shield</span>
                      </div>
                      <p className="text-xs text-[#6D533E]">
                        Nonaktifkan Privacy Shield pada bilah navigasi untuk membaca isi catatan ini.
                      </p>
                    </div>
                  ) : (
                    metadata.content || '(Catatan kosong)'
                  )}
                </div>
              </div>
            </div>
          )}

          {/* URL Link Section */}
          {currentItem.url && (
            <div>
              <span className="block text-xs font-semibold text-[#6D533E] uppercase tracking-wider mb-1.5">
                Alamat Tautan
              </span>
              <div className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD0BE] font-mono text-xs sm:text-sm text-[#1F140D] break-all">
                <div className="flex items-center gap-2 min-w-0">
                  <LinkIcon className="w-4 h-4 text-[#8C5A1E] shrink-0" />
                  <a
                    href={currentItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline text-[#7A4E1D] font-medium truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] rounded"
                    title="Buka tautan di tab baru"
                  >
                    {currentItem.url}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(currentItem.url, 'url_link')}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer shrink-0"
                  title="Salin tautan"
                  aria-label="Salin tautan ke clipboard"
                >
                  {copiedKey === 'url_link' ? (
                    <Check className="w-4 h-4 text-[#1B5E38] stroke-[2.5]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions (Guarded by canModify) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-[#DDD0BE] bg-[#F7F2EA] shrink-0">
          {!canModify ? (
            <div className="flex flex-wrap items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-2 text-xs text-[#5A4332]">
                <Lock className="w-4 h-4 text-[#8C5A1E] shrink-0" />
                <span>Mode baca. Masuk sebagai pemilik atau admin untuk mengubah kompartemen ini.</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-[#1F140D] bg-[#FFFDF9] border border-[#8E7458] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer shrink-0"
              >
                Tutup
              </button>
            </div>
          ) : confirmDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 w-full bg-[#FDF2F2] border border-[#E4A5A8] p-3 rounded-xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9B2226]">
                <AlertTriangle className="w-4 h-4 text-[#9B2226] shrink-0" />
                <span>Yakin ingin menghapus kompartemen ini dari brankas?</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[44px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#1F140D] bg-[#FFFDF9] border border-[#8E7458] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="min-h-[44px] px-4 py-1.5 rounded-xl text-xs font-semibold text-[#FFFFFF] bg-[#9B2226] hover:bg-[#7E1B1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B2226] focus-visible:ring-offset-1 transition-colors duration-100 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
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
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[#9B2226] hover:bg-[#FDF2F2] border border-transparent hover:border-[#E4A5A8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(currentItem)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] overflow-hidden border border-[#E2B574]/65 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus-visible:ring-offset-1 transition-[transform,box-shadow] duration-150 cursor-pointer"
                  style={{
                    backgroundImage: `linear-gradient(180deg, rgba(38, 24, 15, 0.78) 0%, rgba(28, 16, 9, 0.92) 100%), url(${woodTexture})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <Edit3 className="w-4 h-4 text-[#F3DEC0]" />
                  <span>Edit Kompartemen</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
