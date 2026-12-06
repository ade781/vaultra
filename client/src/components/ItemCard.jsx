import React, { useState } from 'react';
import {
  User,
  Clock,
  Mail,
  Globe,
  Lock,
  Share2,
  CreditCard,
  FileText,
  Key,
  BookOpen,
  Link as LinkIcon,
  Copy,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { getWoodPlank } from '../utils/woodTextures';
import { getExpiryDetails, getItemUrgency } from '../utils/cardHelper';
import { copyToClipboardSafe } from '../utils/clipboardHelper';
import { playTumblerTick } from '../utils/soundHelper';

function formatDate(dateString) {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '-';
  }
}

function formatCompactExpiry(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const clean = dateStr.trim().split('T')[0];
  const parts = clean.split('-');
  if (parts.length >= 2) {
    const year = parts[0];
    const month = parts[1];
    if (year.length === 4 && month.length === 2) {
      return `${month}/${year.slice(-2)}`;
    }
  }
  return null;
}

const ItemCard = React.memo(function ItemCard({ item, onClick, isPrivacyMode = false }) {
  const [copiedKey, setCopiedKey] = useState(null);
  const [revealSecret, setRevealSecret] = useState(false);

  const isPrivate = Boolean(item.isPrivate);
  const type = item.type || 'link';
  const metadata = item.metadata || {};
  const woodTexture = getWoodPlank(item.id || item.title || 0);

  const copyToClipboard = async (e, text, key) => {
    e.stopPropagation();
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

  const getTypeHeader = () => {
    switch (type) {
      case 'card_reminder':
        return {
          icon: CreditCard,
          label: 'Masa Aktif Kartu',
          badgeText: `${metadata.cards?.length || 0} Nomor`,
        };
      case 'document':
        return {
          icon: FileText,
          label: metadata.docType || 'Dokumen',
          badgeText: 'Identitas',
        };
      case 'credential':
        return {
          icon: Key,
          label: 'Kredensial & Kunci',
          badgeText: 'Rahasia',
        };
      case 'note':
        return {
          icon: BookOpen,
          label: metadata.category || 'Catatan Rahasia',
          badgeText: 'Memo',
        };
      case 'link':
      default:
        return {
          icon: LinkIcon,
          label: `Tautan #${item.id || 1}`,
          badgeText: null,
        };
    }
  };

  const headerMeta = getTypeHeader();
  const HeaderIcon = headerMeta.icon;
  const urgency = getItemUrgency(item);

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Buka detail ${item.title || 'kompartemen'}`}
      onClick={() => onClick(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(item);
        }
      }}
      className="group relative flex flex-col justify-between rounded-2xl bg-[#FFFDF9] border border-[#DDD0BE] hover:border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F2EA] focus-visible:border-[#8C5A1E] shadow-sm hover:shadow-lg hover:shadow-[#26180F]/10 hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 cursor-pointer overflow-hidden"
    >
      {/* 1. Wooden Plank Header Cap with Smoked-Walnut Contrast Scrim */}
      <div
        className="relative h-12 w-full px-4 flex items-center justify-between border-b border-[#26180F]/60 overflow-hidden"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(28, 16, 9, 0.64) 0%, rgba(28, 16, 9, 0.84) 100%), url(${woodTexture})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="flex items-center gap-2 max-w-[64%] min-w-0">
          <div className="w-6 h-6 rounded-md bg-[#26180F]/75 border border-[#E2B574]/50 flex items-center justify-center text-[#F3DEC0] shrink-0">
            <HeaderIcon className="w-3.5 h-3.5 stroke-[2.2]" />
          </div>
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#FAF4EA] truncate">
            {headerMeta.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {headerMeta.badgeText && (
            <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#1F140D]/85 text-[#F3DEC0] border border-[#E2B574]/40">
              {headerMeta.badgeText}
            </span>
          )}
          {isPrivate ? (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1F140D]/90 text-[#F3DEC0] border border-[#E2B574]/55"
              title={item.sharedWith ? `Kompartemen privat dibagikan ke @${item.sharedWith}` : 'Kompartemen privat'}
            >
              <Lock className="w-3 h-3 stroke-[2.2] text-[#E2B574]" />
              <span>Privat</span>
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#143522]/90 text-[#EEF7F1] border border-[#72B88D]/60"
              title="Terbuka untuk umum"
            >
              <Globe className="w-3 h-3 stroke-[2.2] text-[#A4E0BA]" />
              <span>Publik</span>
            </span>
          )}
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-px bg-[#1F140D]/50" />
      </div>

      {/* 2. Card Content Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-[#1F140D] group-hover:text-[#7A4E1D] transition-colors duration-100 line-clamp-1 leading-snug">
            {item.title}
          </h3>

          {isPrivate && item.sharedWith && (
            <div className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded-md bg-[#EFE6D8] text-[#5A4332] text-[11px] font-medium border border-[#DDD0BE]">
              <Share2 className="w-3 h-3 text-[#8C5A1E] shrink-0" />
              <span>
                Dibagi ke <strong className="font-mono text-[#1F140D]">@{item.sharedWith}</strong>
              </span>
            </div>
          )}

          {/* A. CARD REMINDER */}
          {type === 'card_reminder' && (
            <div className="mt-3 space-y-2.5">
              {urgency.hasExpired ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FDF2F2] text-[#9B2226] border border-[#E4A5A8]">
                  <AlertCircle className="w-3.5 h-3.5 text-[#9B2226] shrink-0" />
                  <span>{urgency.reason || 'Ada nomor yang kedaluwarsa'}</span>
                </div>
              ) : urgency.minDays !== null && urgency.minDays <= 7 ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#DFB975]">
                  <Clock className="w-3.5 h-3.5 text-[#8A4B08] shrink-0" />
                  <span>H-{urgency.minDays} menuju kedaluwarsa</span>
                </div>
              ) : urgency.minDays !== null && urgency.minDays > 30 ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EEF7F1] text-[#1B5E38] border border-[#9ECFB2]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1B5E38] shrink-0" />
                  <span>Masa aktif aman</span>
                </div>
              ) : urgency.minDays !== null ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#E5C992]">
                  <Clock className="w-3.5 h-3.5 text-[#8A4B08] shrink-0" />
                  <span>Sisa {urgency.minDays} hari</span>
                </div>
              ) : null}

              <div className="space-y-1.5 pt-0.5">
                {(metadata.cards || []).slice(0, 3).map((card, i) => {
                  const details = getExpiryDetails(card.expiryDate);
                  const isExpired = details.status === 'expired' || details.status === 'today';
                  const isWarning = details.status === 'warning';
                  const rowClass = isExpired
                    ? 'bg-[#FDF2F2] border-[#E4A5A8]'
                    : isWarning
                    ? 'bg-[#FEF6E6] border-[#DFB975]'
                    : 'bg-[#F7F2EA] border-[#DDD0BE]';

                  return (
                    <div
                      key={card.id || i}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs border ${rowClass}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-semibold text-[#1F140D] truncate max-w-[92px]">
                          {card.label || `Kartu ${i + 1}`}
                        </span>
                        <span className="font-mono text-[#7A4E1D] font-semibold text-[11px] shrink-0">
                          {isPrivacyMode ? '•••• ••••' : `•••• ${card.lastDigits || card.last4 || '----'}`}
                        </span>
                        {formatCompactExpiry(card.expiryDate) && (
                          <span className="text-[11px] font-mono text-[#5A4332] shrink-0">
                            {formatCompactExpiry(card.expiryDate)}
                          </span>
                        )}
                      </div>

                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${details.badgeClass}`}
                      >
                        {details.shortLabel}
                      </span>
                    </div>
                  );
                })}

                {(metadata.cards?.length || 0) > 3 && (
                  <span className="text-[11px] font-medium text-[#6D533E] block text-right pt-0.5">
                    +{metadata.cards.length - 3} nomor kartu lainnya
                  </span>
                )}
              </div>
            </div>
          )}

          {/* B. DOCUMENT & NIK */}
          {type === 'document' && (
            <div className="mt-3 space-y-2">
              {urgency.hasExpired ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FDF2F2] text-[#9B2226] border border-[#E4A5A8]">
                  <AlertCircle className="w-3.5 h-3.5 text-[#9B2226] shrink-0" />
                  <span>{urgency.reason || 'Masa berlaku dokumen telah kedaluwarsa'}</span>
                </div>
              ) : urgency.minDays !== null && urgency.minDays <= 7 ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#DFB975]">
                  <Clock className="w-3.5 h-3.5 text-[#8A4B08] shrink-0" />
                  <span>{urgency.reason || `H-${urgency.minDays} menuju kedaluwarsa`}</span>
                </div>
              ) : null}

              <div className="p-2.5 rounded-xl bg-[#F7F2EA] border border-[#DDD0BE] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6D533E] block">
                    {metadata.docType || 'Nomor Identitas'}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-semibold text-[#1F140D] tracking-wide block mt-0.5 truncate">
                    {isPrivacyMode
                      ? '•••• •••• •••• ••••'
                      : metadata.docNumber || 'Tidak ada nomor'}
                  </span>
                </div>

                {metadata.docNumber && (
                  <button
                    type="button"
                    onClick={(e) => copyToClipboard(e, metadata.docNumber, 'doc')}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#FFFDF9] border border-[#8E7458] text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer shrink-0"
                    title="Salin nomor identitas"
                    aria-label="Salin nomor identitas"
                  >
                    {copiedKey === 'doc' ? (
                      <Check className="w-4 h-4 text-[#1B5E38] stroke-[2.5]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-[#5A4332] px-0.5">
                {metadata.holderName ? (
                  <div className="truncate">
                    <span className="text-[#6D533E]">Atas nama: </span>
                    <span className="font-semibold text-[#1F140D]">{metadata.holderName}</span>
                  </div>
                ) : (
                  <div />
                )}

                {metadata.expiryDate && (
                  <span className="font-mono text-[11px] text-[#7A4E1D] shrink-0">
                    {formatCompactExpiry(metadata.expiryDate) || metadata.expiryDate}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* C. CREDENTIAL */}
          {type === 'credential' && (
            <div className="mt-3 space-y-2">
              <div className="p-2.5 rounded-xl bg-[#F7F2EA] border border-[#DDD0BE] space-y-1.5">
                {metadata.username && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#6D533E]">Akun:</span>
                    <span className="font-mono font-medium text-[#1F140D] truncate max-w-[175px]">
                      {metadata.username}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 text-xs pt-1 border-t border-[#DDD0BE]">
                  <span className="text-[#6D533E]">Kunci:</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono font-semibold text-[#7A4E1D] truncate max-w-[120px]">
                      {isPrivacyMode
                        ? '••••••••••••'
                        : revealSecret
                        ? metadata.secret || '---'
                        : '••••••••••••'}
                    </span>
                    {!isPrivacyMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRevealSecret((prev) => !prev);
                        }}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer shrink-0"
                        aria-label={revealSecret ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                      >
                        {revealSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => copyToClipboard(e, metadata.secret, 'secret')}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#FFFDF9] border border-[#8E7458] text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] transition-colors duration-100 cursor-pointer shrink-0"
                      title="Salin sandi"
                      aria-label="Salin sandi ke clipboard"
                    >
                      {copiedKey === 'secret' ? (
                        <Check className="w-4 h-4 text-[#1B5E38] stroke-[2.5]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* D. NOTE */}
          {type === 'note' && (
            <div className="mt-3">
              {isPrivacyMode ? (
                <div className="space-y-1.5 p-3 rounded-xl bg-[#EFE6D8] border border-[#DDD0BE]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5A4332]">
                    <Lock className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                    <span>Catatan disensor (Privacy Shield)</span>
                  </div>
                  <p className="text-xs text-[#6D533E]">
                    Nonaktifkan Privacy Shield untuk membaca isi catatan ini.
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#F7F2EA] border border-[#DDD0BE] text-xs text-[#5A4332] leading-relaxed">
                  <p className="line-clamp-3 whitespace-pre-wrap">
                    {metadata.content || '(Catatan kosong)'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* E. LINK */}
          {type === 'link' && item.url && (
            <div className="mt-3">
              <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#F7F2EA] border border-[#DDD0BE] font-mono text-[11px] text-[#7A4E1D] truncate">
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#8C5A1E]" />
                <span className="truncate">{item.url}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Metadata */}
        <div className="pt-3 mt-3.5 border-t border-[#DDD0BE] flex flex-wrap items-center justify-between gap-y-1.5 text-xs text-[#6D533E]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <div className="flex items-center gap-1.5 font-medium">
              <User className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
              <span className="truncate max-w-[120px] text-[#1F140D]">
                {item.creator || 'Anonim'}
              </span>
            </div>

            {item.sourceEmail && (
              <div className="flex items-center gap-1 font-mono text-[11px] text-[#5A4332]">
                <Mail className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
                <span className="truncate max-w-[130px]">{item.sourceEmail}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 text-[#6D533E] shrink-0">
            <Clock className="w-3.5 h-3.5 text-[#8C5A1E] shrink-0" />
            <time dateTime={item.createdAt} className="font-mono text-[11px]">
              {formatDate(item.createdAt)}
            </time>
          </div>
        </div>
      </div>

      {/* 3. Subtle Bottom Timber Inlay Edge */}
      <div
        className="h-1.5 w-full opacity-75 group-hover:opacity-100 transition-opacity duration-150"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(28, 16, 9, 0.35), rgba(28, 16, 9, 0.25)), url(${woodTexture})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    </article>
  );
});

export default ItemCard;
