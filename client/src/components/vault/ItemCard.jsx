import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  Users,
  Clock,
  Globe,
  Lock,
  Share2,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { copyToClipboardSafe } from '../../utils/clipboardHelper';
import { getSafeHref, formatDisplayUrl } from '../../utils/urlValidation';
import { getDomainMeta, HighlightText, parseSharedUsers } from '../../utils/linkHelpers';
import { getWoodPlank } from '../../utils/woodTextures';
import { WOOD_TEXTURE_CSS_VARS } from '../../utils/cardRotation';
import { formatCompactDate } from '../../utils/dateFormat';
import WoodcraftCardFrame from './WoodcraftCardFrame';

const ItemCard = React.memo(function ItemCard({
  item,
  onClick,
  onNotify = null,
  variant = 'grid',
  searchQuery = '',
  cardStyleNum = '01',
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const isPrivate = Boolean(item.isPrivate);
  const sharedList = parseSharedUsers(item.sharedWith);
  const sharedDisplay =
    sharedList.length === 1
      ? `@${sharedList[0]}`
      : sharedList.length > 1
      ? `@${sharedList[0]} +${sharedList.length - 1}`
      : '';
  const sharedFullTitle = sharedList.map((u) => `@${u}`).join(', ');
  const safeHref = getSafeHref(item.url);
  const displayUrl = formatDisplayUrl(item.url);
  const { Icon: DomainIcon, label: domainLabel, toneClass: domainToneClass } = getDomainMeta(item.url);
  const woodTexture = getWoodPlank(item.id || item.title || 0);

  const copyToClipboard = async (text, key, notifyMessage = null) => {
    if (!text) return;
    const ok = await copyToClipboardSafe(text);
    if (ok) {
      setCopiedKey(key);
      if (notifyMessage) onNotify?.(notifyMessage, 'success');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } else {
      onNotify?.('Gagal menyalin tautan ke clipboard', 'error');
    }
  };

  if (variant === 'list') {
    return (
      <article
        style={WOOD_TEXTURE_CSS_VARS}
        className={`vc-list-${cardStyleNum} group relative flex items-stretch rounded-xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] hover:border-[#9B5B22]/60 dark:hover:border-[#E2B574]/55 focus-within:ring-2 focus-within:ring-[#9B5B22] dark:focus-within:ring-[#E2B574] focus-within:ring-offset-2 focus-within:ring-offset-[#F3EEE6] dark:focus-within:ring-offset-[#14110F] shadow-[0_2px_8px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] hover:shadow-[0_6px_18px_-8px_rgba(31,20,13,0.12)] dark:hover:shadow-[inset_0_1px_0_rgba(242,212,166,0.16),0_16px_34px_-10px_rgba(0,0,0,0.82)] transition-[box-shadow,border-color] duration-150 overflow-hidden`}
      >
        <span
          aria-hidden="true"
          className="w-1.5 self-stretch shrink-0 border-r border-black/10 dark:border-[#E2B574]/20"
          style={{
            backgroundColor: '#5C3A21',
            backgroundImage: `linear-gradient(180deg, rgba(38,24,15,0.16), rgba(24,14,8,0.4)), url(${woodTexture})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="flex-1 min-w-0 flex items-center gap-3 sm:gap-4 pl-3 pr-3 sm:pr-4 py-2.5 sm:py-3">
          <div
            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${domainToneClass}`}
            title={domainLabel}
            aria-hidden="true"
          >
            <DomainIcon className="w-4 h-4" />
          </div>

          <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-sm sm:text-[15px] font-semibold text-[#1E1713] dark:text-[#F4F1EC] group-hover:text-[#9B5B22] dark:group-hover:text-[#E2B574] transition-colors duration-100 truncate leading-snug">
                <button
                  type="button"
                  onClick={() => onClick(item)}
                  className="text-left focus-visible:outline-none after:absolute after:inset-0 after:content-[''] cursor-pointer max-w-full truncate align-bottom"
                >
                  <HighlightText text={item.title} query={searchQuery} />
                </button>
              </h3>
              {item.url && (
                <p
                  title={item.url}
                  className="font-mono text-[11px] sm:text-xs text-[#345C84] dark:text-[#7AA7D4] truncate mt-0.5"
                >
                  <HighlightText text={displayUrl} query={searchQuery} />
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {item.group ? (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E7EFF7] text-[#284D72] border border-[#B6CBE0] dark:bg-[#192431] dark:text-[#8FB7DF] dark:border-[#2F4763]"
                  title={`Tautan grup: ${item.group.name}`}
                >
                  <Users className="w-3 h-3 stroke-[2.2] shrink-0" />
                  <span>{item.group.name}</span>
                </span>
              ) : isPrivate ? (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F8EAE6] text-[#9A422B] border border-[#E4BFB4] dark:bg-[#2D1D19] dark:text-[#E59A84] dark:border-[#5C362C]"
                  title={
                    sharedList.length > 0
                      ? `Tautan privat dibagikan ke ${sharedFullTitle}`
                      : 'Tautan privat'
                  }
                >
                  <Lock className="w-3 h-3 stroke-[2.2] shrink-0" />
                  <span>{sharedList.length > 0 ? sharedDisplay : 'Privat'}</span>
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D]"
                  title="Tautan publik (dapat dilihat semua orang)"
                >
                  <Globe className="w-3 h-3 stroke-[2.2] shrink-0" />
                  <span>Publik</span>
                </span>
              )}

              <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-[#746457] dark:text-[#B5A99D] font-mono">
                {formatCompactDate(item.createdAt)}
              </span>
            </div>
          </div>

          {item.url && (
            <div className="relative z-10 flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => copyToClipboard(item.url, 'link_url', 'Tautan tersalin')}
                className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg bg-[#FFFDF9] dark:bg-[#201B18] border border-[#D5C9B8] dark:border-[#463B33] text-[#5B4D42] dark:text-[#C4B9AE] hover:text-[#1E1713] dark:hover:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                title="Salin tautan"
                aria-label={`Salin tautan ${item.title || ''}`}
              >
                {copiedKey === 'link_url' ? (
                  <Check className="w-4 h-4 text-[#1F5E3F] dark:text-[#6CC496] stroke-[2.5]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>

              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg bg-[#E7EFF7] hover:bg-[#345C84] text-[#345C84] hover:text-[#FFFFFF] border border-[#C4D6E8] hover:border-[#345C84] dark:bg-[#1A2532] dark:hover:bg-[#7AA7D4] dark:text-[#7AA7D4] dark:hover:text-[#14110F] dark:border-[#2E435A] dark:hover:border-[#7AA7D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
                  title="Buka tautan di tab baru"
                  aria-label={`Buka tautan ${item.title || ''} di tab baru`}
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <WoodcraftCardFrame styleNum={cardStyleNum}>
      {/* Card Body (padding owned by WoodcraftCardFrame to prevent double-padding) */}
      <div className="group relative flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-stretch gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-1 self-stretch rounded-full shrink-0 border border-black/15 dark:border-[#E2B574]/25"
                style={{
                  backgroundColor: '#5C3A21',
                  backgroundImage: `linear-gradient(180deg, rgba(38,24,15,0.18), rgba(24,14,8,0.42)), url(${woodTexture})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              />
              <span
                className={`mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${domainToneClass}`}
                title={domainLabel}
                aria-hidden="true"
              >
                <DomainIcon className="w-4 h-4" />
              </span>

              <h3 className="font-display text-base font-semibold text-[#1E1713] dark:text-[#F4F1EC] group-hover:text-[#9B5B22] dark:group-hover:text-[#E2B574] transition-colors duration-100 line-clamp-2 leading-snug min-w-0 self-center">
                <button
                  type="button"
                  onClick={() => onClick(item)}
                  className="text-left focus-visible:outline-none after:absolute after:inset-0 after:content-[''] cursor-pointer"
                >
                  <HighlightText text={item.title} query={searchQuery} />
                </button>
              </h3>
            </div>

            {item.group ? (
              <span
                className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E7EFF7] text-[#284D72] border border-[#B6CBE0] dark:bg-[#192431] dark:text-[#8FB7DF] dark:border-[#2F4763]"
                title={`Tautan grup: ${item.group.name}`}
              >
                <Users className="w-3 h-3 stroke-[2.2] shrink-0" />
                <span>{item.group.name}</span>
              </span>
            ) : isPrivate ? (
              <span
                className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F8EAE6] text-[#9A422B] border border-[#E4BFB4] dark:bg-[#2D1D19] dark:text-[#E59A84] dark:border-[#5C362C]"
                title={
                  sharedList.length > 0
                    ? `Tautan privat dibagikan ke ${sharedFullTitle}`
                    : 'Tautan privat'
                }
              >
                <Lock className="w-3 h-3 stroke-[2.2] shrink-0" />
                <span>Privat</span>
              </span>
            ) : (
              <span
                className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D]"
                title="Tautan publik (dapat dilihat semua orang)"
              >
                <Globe className="w-3 h-3 stroke-[2.2] shrink-0" />
                <span>Publik</span>
              </span>
            )}
          </div>

          {isPrivate && sharedList.length > 0 && (
            <div
              className="inline-flex items-center gap-1.5 mt-2 px-2 py-0.5 rounded-md bg-[#EFE9DF] dark:bg-[#29231F] text-[#5B4D42] dark:text-[#C4B9AE] text-[11px] font-medium border border-[#DFD5C6] dark:border-[#463B33]"
              title={`Dibagikan ke ${sharedFullTitle}`}
            >
              <Share2 className="w-3 h-3 text-[#9B5B22] dark:text-[#E2B574] shrink-0" />
              <span className="font-mono text-[#1E1713] dark:text-[#F4F1EC]">
                {sharedDisplay}
              </span>
            </div>
          )}

          {item.url && (
            <div className="mt-2.5 px-2.5 py-1.5 rounded-xl bg-[#F3ECE2]/90 dark:bg-[#14110F] border border-[#E5DBC9] dark:border-[#3D332B] flex items-center justify-between gap-2">
              <span
                title={item.url}
                className="font-mono text-xs text-[#345C84] dark:text-[#7AA7D4] truncate min-w-0"
              >
                <HighlightText text={displayUrl} query={searchQuery} />
              </span>

              <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => copyToClipboard(item.url, 'link_url', 'Tautan tersalin')}
                  className="min-w-[40px] min-h-[40px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center rounded-lg bg-[#FFFDF9] dark:bg-[#201B18] border border-[#D5C9B8] dark:border-[#463B33] text-[#5B4D42] dark:text-[#C4B9AE] hover:text-[#1E1713] dark:hover:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer"
                  title="Salin tautan"
                  aria-label={`Salin tautan ${item.title || ''}`}
                >
                  {copiedKey === 'link_url' ? (
                    <Check className="w-4 h-4 text-[#1F5E3F] dark:text-[#6CC496] stroke-[2.5]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>

                {safeHref && (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-[40px] min-h-[40px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center rounded-lg bg-[#E7EFF7] hover:bg-[#345C84] text-[#345C84] hover:text-[#FFFFFF] border border-[#C4D6E8] hover:border-[#345C84] dark:bg-[#1A2532] dark:hover:bg-[#7AA7D4] dark:text-[#7AA7D4] dark:hover:text-[#14110F] dark:border-[#2E435A] dark:hover:border-[#7AA7D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
                    title="Buka tautan di tab baru"
                    aria-label={`Buka tautan ${item.title || ''} di tab baru`}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Metadata */}
        <div className="pt-2 border-t border-[#ECE4D8] dark:border-[#332B25] flex items-center justify-between gap-2 text-xs text-[#746457] dark:text-[#B5A99D]">
          <div className="flex items-center gap-1.5 font-medium min-w-0">
            <User className="w-3.5 h-3.5 text-[#9B5B22]/85 dark:text-[#E2B574]/85 shrink-0" />
            <span className="truncate text-[#5B4D42] dark:text-[#D5CCC2]">
              <HighlightText text={item.creator || 'Anonim'} query={searchQuery} />
            </span>
          </div>

          <div className="flex items-center gap-1 text-[#746457] dark:text-[#B5A99D] shrink-0">
            <Clock className="w-3.5 h-3.5 text-[#746457] dark:text-[#B5A99D] shrink-0" />
            <time dateTime={item.createdAt} className="font-mono text-[11px] whitespace-nowrap">
              {formatCompactDate(item.createdAt)}
            </time>
          </div>
        </div>
      </div>
    </WoodcraftCardFrame>
  );
});

export default ItemCard;
