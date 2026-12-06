import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Check,
  Globe,
  Lock,
  Share2,
  CreditCard,
  FileText,
  Key,
  BookOpen,
  Link as LinkIcon,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  AlertCircle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import VaultraLogo from './VaultraLogo';
import * as api from '../services/api';
import { getExpiryDetails, addDaysOrYearsToDate } from '../utils/cardHelper';
import { WOOD_MEDIA } from '../utils/woodTextures';

const COMPARTMENT_TYPES = [
  { id: 'link', label: 'Tautan Web', icon: LinkIcon, desc: 'URL, Google Drive, dan tautan penting' },
  { id: 'card_reminder', label: 'Masa Aktif Kartu', icon: CreditCard, desc: 'Pengingat masa aktif SIM dan kartu' },
  { id: 'document', label: 'Dokumen & NIK', icon: FileText, desc: 'KTP, KK, SIM, dan nomor identitas' },
  { id: 'credential', label: 'Kredensial & Kunci', icon: Key, desc: 'Akun, PIN, token, dan kunci akses' },
  { id: 'note', label: 'Catatan Rahasia', icon: BookOpen, desc: 'Catatan memo dan arsip pribadi' },
];

const VALID_TYPES = new Set(COMPARTMENT_TYPES.map((t) => t.id));

const DEFAULT_CARDS = [
  { id: '1', label: 'SIM 1 / Utama', lastDigits: '', expiryDate: '' },
];

export default function ItemModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  currentUser = null,
}) {
  // Compartment Type State
  const [type, setType] = useState('link');

  // Base Fields
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [creator, setCreator] = useState('');
  const [sourceEmail, setSourceEmail] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [sharedWith, setSharedWith] = useState('');
  const [usersList, setUsersList] = useState([]);

  // Type: Card Reminder (1 to 10 cards)
  const [cards, setCards] = useState(DEFAULT_CARDS);

  // Type: Document
  const [docType, setDocType] = useState('KTP / NIK');
  const [docNumber, setDocNumber] = useState('');
  const [docHolder, setDocHolder] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docNotes, setDocNotes] = useState('');

  // Type: Credential
  const [credUsername, setCredUsername] = useState('');
  const [credSecret, setCredSecret] = useState('');
  const [credNotes, setCredNotes] = useState('');
  const [showSecret, setShowSecret] = useState(false);

  // Type: Note
  const [noteCategory, setNoteCategory] = useState('Pribadi');
  const [noteContent, setNoteContent] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const inputRef = useRef(null);
  const dialogRef = useRef(null);
  const formRef = useRef(null);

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
        const resolvedType = VALID_TYPES.has(initialData.type) ? initialData.type : 'link';
        setType(resolvedType);
        setTitle(initialData.title || '');
        setUrl(initialData.url || '');
        setCreator(
          initialData.creator === 'Anonim'
            ? currentUser?.name || currentUser?.username || ''
            : initialData.creator || ''
        );
        setSourceEmail(initialData.sourceEmail || '');
        setIsPrivate(Boolean(currentUser && initialData.isPrivate));
        setSharedWith(currentUser && initialData.isPrivate ? initialData.sharedWith || '' : '');

        const meta = initialData.metadata || {};

        if (Array.isArray(meta.cards) && meta.cards.length > 0) {
          setCards(
            meta.cards.map((c, i) => ({
              id: c.id || String(Date.now() + i),
              label: c.label || '',
              lastDigits: c.lastDigits || c.last4 || '',
              expiryDate: c.expiryDate || '',
            }))
          );
        } else {
          setCards(DEFAULT_CARDS);
        }

        setDocType(meta.docType || 'KTP / NIK');
        setDocNumber(meta.docNumber || '');
        setDocHolder(meta.holderName || '');
        setDocExpiry(meta.expiryDate || '');
        setDocNotes(meta.notes || '');

        setCredUsername(meta.username || '');
        setCredSecret(meta.secret || '');
        setCredNotes(meta.notes || '');
        setShowSecret(false);

        setNoteCategory(meta.category || 'Pribadi');
        setNoteContent(meta.content || '');
      } else {
        setType('link');
        setTitle('');
        setUrl('');
        setCreator(currentUser ? currentUser.name || currentUser.username : '');
        setSourceEmail('');
        setIsPrivate(false);
        setSharedWith('');
        setCards(DEFAULT_CARDS);

        setDocType('KTP / NIK');
        setDocNumber('');
        setDocHolder('');
        setDocExpiry('');
        setDocNotes('');

        setCredUsername('');
        setCredSecret('');
        setCredNotes('');
        setShowSecret(false);

        setNoteCategory('Pribadi');
        setNoteContent('');
      }

      setError('');
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen, initialData, currentUser]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialData && initialData.id);

  const triggerError = (msg) => {
    setError(msg);
    formRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCard = () => {
    if (cards.length >= 10) return;
    const newId = String(Date.now());
    setCards((prev) => [
      ...prev,
      { id: newId, label: `Nomor Kartu ${prev.length + 1}`, lastDigits: '', expiryDate: '' },
    ]);
  };

  const handleRemoveCard = (index) => {
    if (cards.length <= 1) return;
    setCards((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCardChange = (index, field, value) => {
    setCards((prev) => {
      const updated = [...prev];
      if (field === 'lastDigits') {
        const rawDigits = value.replace(/\D/g, '');
        const last4 = rawDigits.length > 4 ? rawDigits.slice(-4) : rawDigits;
        updated[index] = { ...updated[index], [field]: last4 };
      } else {
        updated[index] = { ...updated[index], [field]: value };
      }
      return updated;
    });
  };

  const handleUrlBlur = () => {
    const trimmed = url.trim();
    if (trimmed && !/^https?:\/\//i.test(trimmed)) {
      setUrl(`https://${trimmed}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      triggerError('Judul kompartemen wajib diisi');
      return;
    }

    if (type === 'link' && !url.trim()) {
      triggerError('Alamat tautan wajib diisi untuk kompartemen Tautan Web');
      return;
    }

    const resolvedCreator = currentUser
      ? currentUser.name || currentUser.username
      : creator.trim();
    if (!currentUser && (!resolvedCreator || resolvedCreator.toLowerCase() === 'anonim')) {
      triggerError('Nama pembuat wajib diisi karena Anda belum masuk ke akun');
      return;
    }

    let resolvedUrl = url.trim() || null;
    if (resolvedUrl && !/^https?:\/\//i.test(resolvedUrl)) {
      resolvedUrl = `https://${resolvedUrl}`;
    }

    let metadataPayload = {};

    if (type === 'card_reminder') {
      const enteredCards = cards.filter(
        (c) =>
          (c.lastDigits && c.lastDigits.trim()) ||
          (c.expiryDate && c.expiryDate.trim())
      );

      if (enteredCards.length === 0) {
        triggerError('Setiap kartu wajib memiliki 4 digit terakhir dan tanggal kedaluwarsa');
        return;
      }

      const hasIncompleteCard = enteredCards.some(
        (c) =>
          !/^\d{4}$/.test((c.lastDigits || '').trim()) ||
          !(c.expiryDate && c.expiryDate.trim())
      );

      if (hasIncompleteCard) {
        triggerError('Setiap kartu wajib memiliki 4 digit terakhir dan tanggal kedaluwarsa');
        return;
      }

      const validCards = enteredCards.map((c, i) => ({
        id: c.id || String(i + 1),
        label: c.label.trim() || `Kartu ${i + 1}`,
        lastDigits: c.lastDigits.trim(),
        expiryDate: c.expiryDate.trim(),
      }));

      metadataPayload = { cards: validCards };
      resolvedUrl = resolvedUrl || null;
    } else if (type === 'document') {
      metadataPayload = {
        docType: docType.trim(),
        docNumber: docNumber.trim(),
        holderName: docHolder.trim(),
        expiryDate: docExpiry || null,
        notes: docNotes.trim(),
      };
    } else if (type === 'credential') {
      metadataPayload = {
        username: credUsername.trim(),
        secret: credSecret.trim(),
        notes: credNotes.trim(),
      };
    } else if (type === 'note') {
      metadataPayload = {
        category: noteCategory.trim(),
        content: noteContent.trim(),
      };
    }

    const resolvedIsPrivate = Boolean(currentUser && isPrivate);

    try {
      setLoading(true);
      await onSubmit(
        {
          title: title.trim(),
          url: resolvedUrl,
          type,
          metadata: metadataPayload,
          creator: resolvedCreator,
          sourceEmail: sourceEmail.trim() || null,
          isPrivate: resolvedIsPrivate,
          sharedWith: resolvedIsPrivate && sharedWith.trim() ? sharedWith.trim() : null,
        },
        initialData?.id
      );
      onClose();
    } catch (err) {
      triggerError(err.message || 'Gagal menyimpan kompartemen');
    } finally {
      setLoading(false);
    }
  };

  const inputBaseClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#8E7458] text-[#1F140D] text-sm placeholder-[#6D533E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus:border-[#8C5A1E] transition-colors duration-100';

  const compactInputClass =
    'w-full px-3 py-2 rounded-xl bg-[#FFFDF9] border border-[#8E7458] text-xs sm:text-sm text-[#1F140D] placeholder-[#6D533E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus:border-[#8C5A1E] transition-colors duration-100';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#1F140D]/65 overflow-y-auto"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-compartment-title"
        className="w-full max-w-2xl bg-[#FFFDF9] border-t sm:border border-[#DDD0BE] shadow-2xl overflow-hidden fixed bottom-0 inset-x-0 rounded-t-3xl max-h-[92dvh] sm:static sm:inset-auto sm:my-auto sm:rounded-3xl sm:max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header Plaque with Smoked-Walnut WebP Texture */}
        <div
          className="relative px-5 sm:px-6 py-4 border-b border-[#26180F] flex items-center justify-between overflow-hidden shrink-0"
          style={{
            backgroundImage: `linear-gradient(135deg, rgba(28, 16, 9, 0.80) 0%, rgba(38, 24, 15, 0.88) 100%), url(${WOOD_MEDIA.grainWalnut})`,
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
                id="modal-compartment-title"
                className="font-display text-base sm:text-lg font-semibold text-[#FAF4EA] leading-snug truncate"
              >
                {isEditing ? 'Perbarui Kompartemen Brankas' : 'Tambah Kompartemen Brankas'}
              </h2>
              <span className="text-xs text-[#F3DEC0] block mt-0.5 truncate">
                Simpan dan kelola catatan, kartu, dokumen, serta tautan penting Anda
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
        <form ref={formRef} onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDF2F2] border border-[#E4A5A8] text-[#9B2226] text-xs font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-[#9B2226] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Selector Tipe Kompartemen (5 tipe) */}
          <fieldset>
            <legend className="block text-xs font-semibold text-[#1F140D] mb-2 uppercase tracking-wider">
              Pilih Jenis Kompartemen
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMPARTMENT_TYPES.map((t) => {
                const IconComp = t.icon;
                const isSelected = type === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setType(t.id)}
                    className={`min-h-[44px] flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus-visible:ring-offset-1 transition-colors duration-100 cursor-pointer ${
                      isSelected
                        ? 'bg-[#26180F] border-[#8C5A1E] text-[#FAF4EA] shadow-sm'
                        : 'bg-[#FFFDF9] border-[#C9B7A0] text-[#5A4332] hover:bg-[#EFE6D8] hover:border-[#8E7458]'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? 'bg-[#E2B574] text-[#1F140D]'
                          : 'bg-[#EFE6D8] text-[#472D1C]'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`text-xs font-semibold block truncate ${
                          isSelected ? 'text-[#FAF4EA]' : 'text-[#1F140D]'
                        }`}
                      >
                        {t.label}
                      </span>
                      <span
                        className={`text-[11px] block leading-tight mt-0.5 line-clamp-1 ${
                          isSelected ? 'text-[#F3DEC0]' : 'text-[#6D533E]'
                        }`}
                      >
                        {t.desc}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Judul Kompartemen (Wajib) */}
          <div>
            <label
              htmlFor="modal-item-title"
              className="block text-xs font-semibold text-[#1F140D] mb-1.5 uppercase tracking-wider"
            >
              Judul Kompartemen <span className="text-[#9B2226]">*</span>
            </label>
            <input
              id="modal-item-title"
              ref={inputRef}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'card_reminder'
                  ? 'Contoh: Masa Aktif SIM dan Kartu Pribadi'
                  : type === 'document'
                  ? 'Contoh: KTP dan Dokumen Kependudukan'
                  : type === 'credential'
                  ? 'Contoh: Akses Dashboard Server'
                  : type === 'note'
                  ? 'Contoh: Catatan Rencana Pribadi'
                  : 'Contoh: Dokumen Proyek atau Google Drive'
              }
              className={inputBaseClass}
            />
          </div>

          {/* 3. FIELD KHUSUS SESUAI KOMPARTEMEN */}

          {/* A. TIPE: CARD REMINDER */}
          {type === 'card_reminder' && (
            <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#8C5A1E]" />
                  <span className="text-xs font-semibold text-[#1F140D] uppercase tracking-wider">
                    Daftar Kartu / Nomor ({cards.length}/10)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddCard}
                  disabled={cards.length >= 10}
                  className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#E2B574] hover:bg-[#D7A45E] text-[#1F140D] border border-[#8C5A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-100"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Tambah Nomor</span>
                </button>
              </div>

              <div className="space-y-3 pt-0.5">
                {cards.map((card, idx) => {
                  const expiryInfo = getExpiryDetails(card.expiryDate);
                  const isLastCard = idx === cards.length - 1;
                  return (
                    <div
                      key={card.id || idx}
                      className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C9B7A0] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#5A4332] bg-[#EFE6D8] px-2 py-0.5 rounded-md border border-[#DDD0BE]">
                          Kartu #{idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${expiryInfo.badgeClass}`}
                            title={expiryInfo.label}
                          >
                            {expiryInfo.status === 'expired' || expiryInfo.status === 'today' ? (
                              <AlertCircle className="w-3 h-3" />
                            ) : expiryInfo.status === 'warning' ? (
                              <Clock className="w-3 h-3" />
                            ) : expiryInfo.status === 'safe' || expiryInfo.status === 'attention' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : null}
                            <span>{expiryInfo.shortLabel || expiryInfo.label}</span>
                          </span>
                          {cards.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCard(idx)}
                              className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg text-[#6D533E] hover:text-[#9B2226] hover:bg-[#FDF2F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer shrink-0"
                              title="Hapus nomor ini"
                              aria-label={`Hapus kartu #${idx + 1}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-5">
                          <label
                            htmlFor={`card-label-${card.id || idx}`}
                            className="block text-[11px] font-semibold text-[#5A4332] mb-1"
                          >
                            Label Kartu
                          </label>
                          <input
                            id={`card-label-${card.id || idx}`}
                            type="text"
                            value={card.label}
                            onChange={(e) => handleCardChange(idx, 'label', e.target.value)}
                            placeholder="SIM 1, BCA, Mandiri"
                            className={compactInputClass}
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label
                            htmlFor={`card-digits-${card.id || idx}`}
                            className="block text-[11px] font-semibold text-[#5A4332] mb-1"
                          >
                            4 Digit Akhir <span className="text-[#9B2226]">*</span>
                          </label>
                          <input
                            id={`card-digits-${card.id || idx}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={card.lastDigits}
                            onChange={(e) => handleCardChange(idx, 'lastDigits', e.target.value)}
                            onPaste={(e) => {
                              const pasteData = e.clipboardData.getData('text');
                              const digits = pasteData.replace(/\D/g, '');
                              if (digits.length > 0) {
                                e.preventDefault();
                                handleCardChange(idx, 'lastDigits', digits.slice(-4));
                              }
                            }}
                            onWheel={(e) => e.target.blur()}
                            placeholder="1234"
                            className={`${compactInputClass} font-mono tracking-wider text-center`}
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`card-expiry-${card.id || idx}`}
                            className="block text-[11px] font-semibold text-[#5A4332] mb-1"
                          >
                            Kedaluwarsa <span className="text-[#9B2226]">*</span>
                          </label>
                          <input
                            id={`card-expiry-${card.id || idx}`}
                            type="date"
                            value={card.expiryDate}
                            onChange={(e) => handleCardChange(idx, 'expiryDate', e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && isLastCard && cards.length < 10) {
                                e.preventDefault();
                                handleAddCard();
                              }
                            }}
                            className={`${compactInputClass} font-mono`}
                          />
                        </div>
                      </div>

                      <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
                        <span className="text-[11px] text-[#6D533E] mr-1">Perpanjang cepat:</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCardChange(idx, 'expiryDate', addDaysOrYearsToDate(card.expiryDate, { days: 30 }))
                          }
                          className="min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-xs sm:text-[11px] font-semibold bg-[#EFE6D8] hover:bg-[#DDD0BE] text-[#1F140D] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer whitespace-nowrap"
                          title="Tambah 30 Hari"
                        >
                          +30 Hari
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCardChange(idx, 'expiryDate', addDaysOrYearsToDate(card.expiryDate, { days: 60 }))
                          }
                          className="min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-xs sm:text-[11px] font-semibold bg-[#EFE6D8] hover:bg-[#DDD0BE] text-[#1F140D] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer whitespace-nowrap"
                          title="Tambah 60 Hari"
                        >
                          +60 Hari
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCardChange(idx, 'expiryDate', addDaysOrYearsToDate(card.expiryDate, { years: 1 }))
                          }
                          className="min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-xs sm:text-[11px] font-semibold bg-[#EFE6D8] hover:bg-[#DDD0BE] text-[#1F140D] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer whitespace-nowrap"
                          title="Tambah 1 Tahun"
                        >
                          +1 Tahun
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-[#5A4332]">
                Masukkan 4 digit terakhir dan tanggal kedaluwarsa untuk setiap kartu yang ingin dipantau.
              </p>
            </div>
          )}

          {/* B. TIPE: DOKUMEN & NIK */}
          {type === 'document' && (
            <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="doc-type" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                    Jenis Dokumen
                  </label>
                  <select
                    id="doc-type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className={`${compactInputClass} font-medium cursor-pointer`}
                  >
                    <option value="KTP / NIK">KTP / NIK</option>
                    <option value="Kartu Keluarga (KK)">Kartu Keluarga (KK)</option>
                    <option value="SIM (Surat Izin Mengemudi)">SIM</option>
                    <option value="NPWP">NPWP</option>
                    <option value="BPJS Kesehatan / Ketenagakerjaan">BPJS</option>
                    <option value="Paspor">Paspor</option>
                    <option value="Lainnya">Dokumen Lainnya</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="doc-number" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                    Nomor Dokumen / NIK
                  </label>
                  <input
                    id="doc-number"
                    type="text"
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    placeholder="Contoh: 3201012345670001"
                    className={`${compactInputClass} font-mono`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="doc-holder" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                    Nama Pemilik Dokumen
                  </label>
                  <input
                    id="doc-holder"
                    type="text"
                    value={docHolder}
                    onChange={(e) => setDocHolder(e.target.value)}
                    placeholder="Nama sesuai KTP atau identitas"
                    className={compactInputClass}
                  />
                </div>

                <div>
                  <label htmlFor="doc-expiry" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                    Masa Berlaku (Opsional)
                  </label>
                  <input
                    id="doc-expiry"
                    type="date"
                    value={docExpiry}
                    onChange={(e) => setDocExpiry(e.target.value)}
                    className={`${compactInputClass} font-mono`}
                  />
                  <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                    <button
                      type="button"
                      onClick={() => setDocExpiry(addDaysOrYearsToDate(docExpiry, { days: 30 }))}
                      className="min-h-[44px] sm:min-h-[30px] px-2 py-1 rounded-lg text-xs sm:text-[11px] font-semibold bg-[#EFE6D8] hover:bg-[#DDD0BE] text-[#1F140D] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer whitespace-nowrap"
                    >
                      +30 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocExpiry(addDaysOrYearsToDate(docExpiry, { days: 60 }))}
                      className="min-h-[44px] sm:min-h-[30px] px-2 py-1 rounded-lg text-xs sm:text-[11px] font-semibold bg-[#EFE6D8] hover:bg-[#DDD0BE] text-[#1F140D] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer whitespace-nowrap"
                    >
                      +60 Hari
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocExpiry(addDaysOrYearsToDate(docExpiry, { years: 1 }))}
                      className="min-h-[44px] sm:min-h-[30px] px-2 py-1 rounded-lg text-xs sm:text-[11px] font-semibold bg-[#EFE6D8] hover:bg-[#DDD0BE] text-[#1F140D] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer whitespace-nowrap"
                    >
                      +1 Tahun
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="doc-notes" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                  Catatan Tambahan
                </label>
                <input
                  id="doc-notes"
                  type="text"
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  placeholder="Tempat terbit, kode wilayah, atau catatan lain"
                  className={compactInputClass}
                />
              </div>
            </div>
          )}

          {/* C. TIPE: KREDENSIAL & KUNCI */}
          {type === 'credential' && (
            <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cred-username" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                    Akun / Email / Username
                  </label>
                  <input
                    id="cred-username"
                    type="text"
                    value={credUsername}
                    onChange={(e) => setCredUsername(e.target.value)}
                    placeholder="user@perusahaan.com"
                    className={`${compactInputClass} font-mono`}
                  />
                </div>

                <div>
                  <label htmlFor="cred-secret" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                    Sandi / Kunci Rahasia / Token
                  </label>
                  <div className="relative">
                    <input
                      id="cred-secret"
                      type={showSecret ? 'text' : 'password'}
                      value={credSecret}
                      onChange={(e) => setCredSecret(e.target.value)}
                      placeholder="Masukkan kata sandi atau token"
                      className={`${compactInputClass} pr-12 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret((prev) => !prev)}
                      className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-[#5A4332] hover:text-[#1F140D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] rounded-r-xl transition-colors duration-100 cursor-pointer"
                      title={showSecret ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                      aria-label={showSecret ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="cred-notes" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                  Catatan Kredensial / Kode Pemulihan
                </label>
                <input
                  id="cred-notes"
                  type="text"
                  value={credNotes}
                  onChange={(e) => setCredNotes(e.target.value)}
                  placeholder="Kode cadangan 2FA, port, atau lingkungan server"
                  className={compactInputClass}
                />
              </div>
            </div>
          )}

          {/* D. TIPE: CATATAN RAHASIA */}
          {type === 'note' && (
            <div className="p-4 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-3">
              <div>
                <label htmlFor="note-category" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                  Kategori Catatan
                </label>
                <input
                  id="note-category"
                  type="text"
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value)}
                  placeholder="Contoh: Ide Proyek, PIN Brankas, Rencana"
                  className={compactInputClass}
                />
              </div>

              <div>
                <label htmlFor="note-content" className="block text-xs font-semibold text-[#1F140D] mb-1 uppercase tracking-wider">
                  Isi Catatan Rahasia
                </label>
                <textarea
                  id="note-content"
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Tuliskan catatan penting Anda di sini..."
                  className={`${inputBaseClass} text-xs sm:text-sm`}
                />
              </div>
            </div>
          )}

          {/* E. LINK WEB / URL (Wajib untuk link, opsional untuk credential) */}
          {(type === 'link' || type === 'credential') && (
            <div>
              <label
                htmlFor="item-url"
                className="block text-xs font-semibold text-[#1F140D] mb-1.5 uppercase tracking-wider"
              >
                {type === 'link' ? (
                  <>
                    Alamat Tautan <span className="text-[#9B2226]">*</span>
                  </>
                ) : (
                  <>Tautan Portal Terkait (Opsional)</>
                )}
              </label>
              <input
                id="item-url"
                type="url"
                required={type === 'link'}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={handleUrlBlur}
                placeholder={type === 'link' ? 'https://drive.google.com/...' : 'https://portal.layanan.com'}
                className={`${inputBaseClass} font-mono text-xs sm:text-sm`}
              />
            </div>
          )}

          {/* 4. Baris Pembuat & Asal Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div>
              {currentUser ? (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="item-creator-readonly"
                      className="text-xs font-semibold text-[#1F140D] uppercase tracking-wider"
                    >
                      Pembuat
                    </label>
                    <span className="text-[11px] font-semibold text-[#1B5E38] bg-[#EEF7F1] px-2 py-0.5 rounded-full border border-[#9ECFB2]">
                      Otomatis
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="item-creator-readonly"
                      type="text"
                      readOnly
                      value={currentUser.name || currentUser.username}
                      className="w-full px-3.5 py-2.5 pr-24 rounded-xl bg-[#EFE6D8] border border-[#C9B7A0] text-[#1F140D] text-xs sm:text-sm font-semibold cursor-not-allowed"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-[#5A4332] text-xs font-mono">
                      @{currentUser.username}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="item-creator"
                      className="text-xs font-semibold text-[#1F140D] uppercase tracking-wider"
                    >
                      Pembuat <span className="text-[#9B2226]">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-[#9B2226] bg-[#FDF2F2] px-2 py-0.5 rounded-full border border-[#E4A5A8]">
                      Wajib (Tamu)
                    </span>
                  </div>
                  <input
                    id="item-creator"
                    type="text"
                    required
                    value={creator}
                    onChange={(e) => setCreator(e.target.value)}
                    placeholder="Nama Anda"
                    className={`${inputBaseClass} text-xs sm:text-sm`}
                  />
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="item-source-email"
                className="block text-xs font-semibold text-[#1F140D] mb-1.5 uppercase tracking-wider"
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

          {/* 5. Hak Akses Privasi */}
          <fieldset className="pt-1">
            <legend className="block text-xs font-semibold text-[#1F140D] mb-2 uppercase tracking-wider">
              Status Privasi Kompartemen
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={!isPrivate}
                onClick={() => {
                  setIsPrivate(false);
                  setSharedWith('');
                }}
                className={`min-h-[44px] flex items-center gap-2.5 p-3 rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer ${
                  !isPrivate
                    ? 'bg-[#EEF7F1] border-[#1B5E38] text-[#1B5E38]'
                    : 'bg-[#FFFDF9] border-[#C9B7A0] text-[#5A4332] hover:border-[#8E7458]'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    !isPrivate
                      ? 'bg-[#1B5E38] text-[#FFFFFF]'
                      : 'bg-[#EFE6D8] text-[#5A4332]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Publik</span>
                  <span className="text-[11px] text-[#5A4332] block leading-tight">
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
                className={`min-h-[44px] flex items-center gap-2.5 p-3 rounded-xl border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 ${
                  !currentUser
                    ? 'bg-[#EFE6D8] border-[#DDD0BE] text-[#6D533E] opacity-70 cursor-not-allowed'
                    : isPrivate
                    ? 'bg-[#FEF6E6] border-[#8C5A1E] text-[#1F140D] cursor-pointer'
                    : 'bg-[#FFFDF9] border-[#C9B7A0] text-[#5A4332] hover:border-[#8E7458] cursor-pointer'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    currentUser && isPrivate
                      ? 'bg-[#8C5A1E] text-[#FFFFFF]'
                      : 'bg-[#EFE6D8] text-[#5A4332]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Private</span>
                  <span className="text-[11px] text-[#5A4332] block leading-tight">
                    Hanya akun tertentu
                  </span>
                </div>
              </button>
            </div>

            {!currentUser && (
              <p className="mt-2 text-xs text-[#6D533E]">
                Masuk ke akun terlebih dahulu untuk menyimpan kompartemen privat.
              </p>
            )}
          </fieldset>

          {/* 6. Dropdown Berbagi ke User Tertentu jika Private */}
          {currentUser && isPrivate && (
            <div className="p-3.5 rounded-2xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-2">
              <label
                htmlFor="item-shared-with"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#5A4332]"
              >
                <Share2 className="w-3.5 h-3.5 text-[#8C5A1E]" />
                <span>Bagikan Akses Privat ke Pengguna Tertentu:</span>
              </label>
              <select
                id="item-shared-with"
                value={sharedWith}
                onChange={(e) => setSharedWith(e.target.value)}
                className={`${inputBaseClass} text-xs sm:text-sm font-medium cursor-pointer`}
              >
                <option value="">(Hanya saya / Simpan pribadi)</option>
                {usersList.map((u) => (
                  <option key={u.id} value={u.username}>
                    {u.name ? `${u.name} (@${u.username})` : `@${u.username}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Modal Sticky Footer Actions */}
          <div className="sticky bottom-0 bg-[#FFFDF9] flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-[#DDD0BE] shrink-0 mt-4 -mx-4 -mb-4 sm:-mx-6 sm:-mb-6 pb-[max(0.875rem,env(safe-area-inset-bottom))] z-10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] border border-[#C9B7A0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8C5A1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus-visible:ring-offset-1 transition-colors duration-100 cursor-pointer disabled:opacity-55"
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#FAF4EA] border-t-transparent rounded-full animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[2.5] text-[#E2B574]" />
                  <span>{isEditing ? 'Simpan Perubahan' : 'Simpan ke Brankas'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
