import React, { useState } from 'react';
import {
  User,
  Clock,
  Globe,
  Lock,
  Share2,
  Link as LinkIcon,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { getWoodPlank } from '../utils/woodTextures';
import { copyToClipboardSafe } from '../utils/clipboardHelper';

const WOOD_SCRIM = 'linear-gradient(rgba(28, 17, 10, 0.56), rgba(34, 20, 11, 0.78))';

function formatCompactDate(dateString) {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return '-';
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

const ItemCard = React.memo(function ItemCard({
  item,
  onClick,
  viewMode = 'grid',
  onNotify = null,
}) {
  const [copiedKey, setCopiedKey] = useState(null);

  const isPrivate = Boolean(item.isPrivate);
  const woodTexture = getWoodPlank(item.id || item.title || 0);
  const safeHref = getSafeHref(item.url);

  const copyToClipboard = async (e, text, key, notifyMessage = null) => {
    e.stopPropagation();
    if (!text) return;
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedKey(key);
      if (notifyMessage) {
        onNotify?.(notifyMessage, 'success');
      }
      setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    }
  };

  const handleArticleKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(item);
    }
  };

  if (viewMode === 'list') {
    return (
      <article
        tabIndex={0}
        role="button"
        aria-label={`Buka detail ${item.title || 'tautan'}`}
        onClick={() => onClick(item)}
        onKeyDown={handleArticleKeyDown}
        className="group relative flex items-center justify-between gap-2.5 sm:gap-3 px-3 py-2.5 sm:px-4 sm:py-3 rounded-xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] hover:border-[#8C5A1E] dark:hover:border-[#E2B574] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F2EA] dark:focus-visible:ring-offset-[#160E09] shadow-xs hover:shadow-md hover:shadow-[#26180F]/10 dark:hover:shadow-black/35 transition-[box-shadow,border-color,background-color] duration-150 cursor-pointer"
      >
        {/* Left: Compact Wood Plank Badge + Title & URL Preview */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className="w-10 h-10 rounded-lg border border-[#26180F]/50 dark:border-[#E2B574]/35 flex items-center justify-center text-[#FAF4EA] shrink-0 overflow-hidden shadow-xs"
            style={{
              backgroundColor: '#3B2314',
              backgroundImage: `${WOOD_SCRIM}, url(${woodTexture})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
            title={`Tautan #${item.id || 1}`}
          >
            <LinkIcon className="w-4 h-4 stroke-[2.2] text-[#FAF4EA]" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-display text-sm sm:text-[15px] font-semibold text-[#1F140D] dark:text-[#F5EDE0] group-hover:text-[#7A4E1D] dark:group-hover:text-[#E2B574] transition-colors duration-100 truncate leading-snug">
                {item.title}
              </h3>
              {isPrivate && item.sharedWith && (
                <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EFE6D8] dark:bg-[#2B1C13] text-[#5A4332] dark:text-[#D6C3AE] text-[10px] font-medium border border-[#DDD0BE] dark:border-[#432D1F] shrink-0">
                  <Share2 className="w-2.5 h-2.5 text-[#8C5A1E] dark:text-[#E2B574]" />
                  <span className="font-mono text-[#1F140D] dark:text-[#F5EDE0]">
                    @{item.sharedWith}
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 min-w-0">
              {isPrivate ? (
                <span className="sm:hidden inline-flex items-center gap-0.5 px-1.5 py-0.25 rounded-md text-[10px] font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#DFB975] dark:bg-[#3A2609] dark:text-[#FDE68A] dark:border-[#9E7022] shrink-0">
                  <Lock className="w-2.5 h-2.5 stroke-[2.2]" />
                  <span>Privat</span>
                </span>
              ) : (
                <span className="sm:hidden inline-flex items-center gap-0.5 px-1.5 py-0.25 rounded-md text-[10px] font-semibold bg-[#EEF7F1] text-[#1B5E38] border border-[#9ECFB2] dark:bg-[#123222] dark:text-[#A7F3D0] dark:border-[#2C7A52] shrink-0">
                  <Globe className="w-2.5 h-2.5 stroke-[2.2]" />
                  <span>Publik</span>
                </span>
              )}
              <span className="font-mono text-[11px] sm:text-xs text-[#7A4E1D] dark:text-[#E2B574] truncate">
                {item.url || 'Tidak ada tautan'}
              </span>
              <span className="hidden xl:inline text-[11px] text-[#6D533E] dark:text-[#BBA289] shrink-0">
                · {item.creator || 'Anonim'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: 1-Click Copy/Open, Privacy Badge & Compact Date */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {item.url && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => copyToClipboard(e, item.url, 'link_url', 'Tautan tersalin')}
                className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl bg-[#FAF6F0] dark:bg-[#2B1C13] border border-[#8E7458] dark:border-[#9E8264] text-[#5A4332] dark:text-[#D6C3AE] hover:text-[#1F140D] dark:hover:text-[#F5EDE0] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                title="Salin tautan"
                aria-label="Salin tautan ke clipboard"
              >
                {copiedKey === 'link_url' ? (
                  <Check className="w-4 h-4 text-[#1B5E38] dark:text-[#A7F3D0] stroke-[2.5]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>

              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl bg-[#8C5A1E] hover:bg-[#7A4E1D] text-[#FFFFFF] border border-[#7A4E1D] dark:bg-[#E2B574] dark:hover:bg-[#EBC48A] dark:text-[#160E09] dark:border-[#F3DEC0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
                  title="Buka tautan di tab baru"
                  aria-label="Buka tautan di tab baru"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          )}

          {isPrivate ? (
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#DFB975] dark:bg-[#3A2609] dark:text-[#FDE68A] dark:border-[#9E7022]"
              title={item.sharedWith ? `Tautan privat dibagikan ke @${item.sharedWith}` : 'Tautan privat'}
            >
              <Lock className="w-3 h-3 stroke-[2.2] shrink-0" />
              <span>Privat</span>
            </span>
          ) : (
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF7F1] text-[#1B5E38] border border-[#9ECFB2] dark:bg-[#123222] dark:text-[#A7F3D0] dark:border-[#2C7A52]"
              title="Terbuka untuk umum"
            >
              <Globe className="w-3 h-3 stroke-[2.2] shrink-0" />
              <span>Publik</span>
            </span>
          )}

          <time
            dateTime={item.createdAt}
            className="hidden md:inline font-mono text-[11px] text-[#6D533E] dark:text-[#BBA289] whitespace-nowrap"
          >
            {formatCompactDate(item.createdAt)}
          </time>
        </div>
      </article>
    );
  }

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Buka detail ${item.title || 'tautan'}`}
      onClick={() => onClick(item)}
      onKeyDown={handleArticleKeyDown}
      className="group relative flex flex-col justify-between rounded-2xl bg-[#FFFDF9] dark:bg-[#21150E] border border-[#DDD0BE] dark:border-[#432D1F] hover:border-[#8C5A1E] dark:hover:border-[#E2B574] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F2EA] dark:focus-visible:ring-offset-[#160E09] focus-visible:border-[#8C5A1E] dark:focus-visible:border-[#E2B574] shadow-sm hover:shadow-lg hover:shadow-[#26180F]/10 dark:hover:shadow-black/40 hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 cursor-pointer overflow-hidden"
    >
      {/* 1. Clean Top Hardwood Accent Strip */}
      <div
        aria-hidden="true"
        className="h-2 w-full opacity-90 group-hover:opacity-100 transition-opacity duration-150"
        style={{
          backgroundColor: '#3B2314',
          backgroundImage: `${WOOD_SCRIM}, url(${woodTexture})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* 2. Card Content Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div>
          <div className="flex items-start justify-between gap-2.5">
            <h3 className="font-display text-base font-semibold text-[#1F140D] dark:text-[#F5EDE0] group-hover:text-[#7A4E1D] dark:group-hover:text-[#E2B574] transition-colors duration-100 line-clamp-2 leading-snug min-w-0">
              {item.title}
            </h3>

            {isPrivate ? (
              <span
                className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#8A4B08] border border-[#DFB975] dark:bg-[#3A2609] dark:text-[#FDE68A] dark:border-[#9E7022]"
                title={item.sharedWith ? `Tautan privat dibagikan ke @${item.sharedWith}` : 'Tautan privat'}
              >
                <Lock className="w-3 h-3 stroke-[2.2] shrink-0" />
                <span>Privat</span>
              </span>
            ) : (
              <span
                className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF7F1] text-[#1B5E38] border border-[#9ECFB2] dark:bg-[#123222] dark:text-[#A7F3D0] dark:border-[#2C7A52]"
                title="Terbuka untuk umum"
              >
                <Globe className="w-3 h-3 stroke-[2.2] shrink-0" />
                <span>Publik</span>
              </span>
            )}
          </div>

          {isPrivate && item.sharedWith && (
            <div className="inline-flex items-center gap-1.5 mt-2 px-2 py-0.5 rounded-md bg-[#EFE6D8] dark:bg-[#2B1C13] text-[#5A4332] dark:text-[#D6C3AE] text-[11px] font-medium border border-[#DDD0BE] dark:border-[#432D1F]">
              <Share2 className="w-3 h-3 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
              <span>
                Dibagi ke <strong className="font-mono text-[#1F140D] dark:text-[#F5EDE0]">@{item.sharedWith}</strong>
              </span>
            </div>
          )}

          {/* Clean URL Row with 1-Click Copy & Open */}
          {item.url && (
            <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-[#EFE6D8] dark:border-[#2B1C13]">
              <span className="font-mono text-xs text-[#7A4E1D] dark:text-[#E2B574] truncate min-w-0">
                {item.url}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => copyToClipboard(e, item.url, 'link_url', 'Tautan tersalin')}
                  className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg bg-[#FAF6F0] dark:bg-[#2B1C13] border border-[#8E7458]/80 dark:border-[#9E8264]/80 text-[#5A4332] dark:text-[#D6C3AE] hover:text-[#1F140D] dark:hover:text-[#F5EDE0] hover:bg-[#EFE6D8] dark:hover:bg-[#3A2517] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                  title="Salin tautan"
                  aria-label="Salin tautan ke clipboard"
                >
                  {copiedKey === 'link_url' ? (
                    <Check className="w-4 h-4 text-[#1B5E38] dark:text-[#A7F3D0] stroke-[2.5]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>

                {safeHref && (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg bg-[#8C5A1E] hover:bg-[#7A4E1D] text-[#FFFFFF] border border-[#7A4E1D] dark:bg-[#E2B574] dark:hover:bg-[#EBC48A] dark:text-[#160E09] dark:border-[#F3DEC0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
                    title="Buka tautan di tab baru"
                    aria-label="Buka tautan di tab baru"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Metadata (Creator + Compact Date; sourceEmail shown in Detail Modal) */}
        <div className="pt-2.5 border-t border-[#DDD0BE]/80 dark:border-[#432D1F] flex items-center justify-between gap-2 text-xs text-[#6D533E] dark:text-[#BBA289]">
          <div className="flex items-center gap-1.5 font-medium min-w-0">
            <User className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
            <span className="truncate text-[#1F140D] dark:text-[#F5EDE0]">
              {item.creator || 'Anonim'}
            </span>
          </div>

          <div className="flex items-center gap-1 text-[#6D533E] dark:text-[#BBA289] shrink-0">
            <Clock className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574] shrink-0" />
            <time dateTime={item.createdAt} className="font-mono text-[11px] whitespace-nowrap">
              {formatCompactDate(item.createdAt)}
            </time>
          </div>
        </div>
      </div>
    </article>
  );
});

export default ItemCard;
