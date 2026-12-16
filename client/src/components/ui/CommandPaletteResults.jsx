import React from 'react';
import { Copy, Check, Lock, CornerDownLeft } from 'lucide-react';
import { getDomainMeta, HighlightText } from '../../utils/linkHelpers';
import { formatDisplayUrl } from '../../utils/urlValidation';

export default function CommandPaletteResults({
  listRef,
  flatEntries,
  matchedLinks,
  matchedActions,
  activeIndex,
  onSetActiveIndex,
  onExecuteEntry,
  onQuickCopy,
  copiedId,
  query,
}) {
  const linkOffset = 0;
  const actionOffset = matchedLinks.length;

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Hasil pencarian Command Palette"
      className="overflow-y-auto overscroll-contain flex-1 p-2 sm:p-2.5 space-y-3"
    >
      {flatEntries.length === 0 ? (
        <div className="py-10 px-4 text-center">
          <p className="text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
            Tidak ada tautan atau aksi yang cocok
          </p>
          <p className="text-xs text-[#746457] dark:text-[#968B81] mt-1">
            Coba kata kunci lain untuk mencari judul, URL, pembuat, atau menu Vaultra.
          </p>
        </div>
      ) : (
        <>
          {matchedLinks.length > 0 && (
            <div>
              <div className="px-2.5 pb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#746457] dark:text-[#968B81]">
                  Tautan Brankas
                </span>
                <span className="text-[11px] font-mono text-[#746457] dark:text-[#968B81]">
                  {matchedLinks.length} hasil
                </span>
              </div>
              <div className="space-y-1">
                {matchedLinks.map((item, idx) => {
                  const flatIdx = linkOffset + idx;
                  const isSelected = activeIndex === flatIdx;
                  const { Icon: DomainIcon, label: domainLabel, toneClass } = getDomainMeta(
                    item.url
                  );
                  const displayUrl = formatDisplayUrl(item.url);
                  const copyKey = item.id ?? item.url;
                  const isCopied = copiedId === copyKey;

                  return (
                    <div
                      key={`link-${copyKey}-${idx}`}
                      data-palette-index={flatIdx}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => onSetActiveIndex(flatIdx)}
                      onClick={() => onExecuteEntry(flatEntries[flatIdx])}
                      className={`group flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer transition-colors duration-100 min-h-[48px] ${
                        isSelected
                          ? 'bg-[#EFE5D6] dark:bg-[#2B231C] border border-[#D4B996] dark:border-[#E2B574]/45'
                          : 'border border-transparent hover:bg-[#F5EFE6] dark:hover:bg-[#26201C]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${toneClass}`}
                          title={domainLabel}
                          aria-hidden="true"
                        >
                          <DomainIcon className="w-4 h-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                              <HighlightText text={item.title} query={query} />
                            </span>
                            {item.isPrivate && (
                              <Lock
                                className="w-3 h-3 text-[#9A422B] dark:text-[#E59A84] shrink-0"
                                aria-label="Privat"
                              />
                            )}
                          </div>
                          {item.url && (
                            <span className="font-mono text-[11px] text-[#345C84] dark:text-[#7AA7D4] block truncate">
                              <HighlightText text={displayUrl} query={query} />
                            </span>
                          )}
                        </div>
                      </div>

                      {item.url && (
                        <button
                          type="button"
                          onClick={(e) => onQuickCopy(e, item)}
                          aria-label={`Salin tautan ${item.title || ''}`}
                          title="Salin URL tautan"
                          className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#FFFDF9] dark:bg-[#14110F] border border-[#D5C9B8] dark:border-[#463B33] text-[11px] font-semibold text-[#5B4D42] dark:text-[#C4B9AE] hover:text-[#1E1713] dark:hover:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] inline-flex items-center gap-1 shrink-0 transition-colors duration-100 cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#1F5E3F] dark:text-[#6CC496] stroke-[2.5]" />
                              <span className="text-[#1F5E3F] dark:text-[#6CC496]">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {matchedActions.length > 0 && (
            <div>
              <div className="px-2.5 pb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#746457] dark:text-[#968B81]">
                  Aksi Cepat
                </span>
              </div>
              <div className="space-y-1">
                {matchedActions.map((action, idx) => {
                  const flatIdx = actionOffset + idx;
                  const isSelected = activeIndex === flatIdx;
                  const ActionIcon = action.icon;

                  return (
                    <button
                      key={action.id}
                      type="button"
                      data-palette-index={flatIdx}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => onSetActiveIndex(flatIdx)}
                      onClick={() => onExecuteEntry(flatEntries[flatIdx])}
                      className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 ${
                        isSelected
                          ? 'bg-[#EFE5D6] dark:bg-[#2B231C] border border-[#D4B996] dark:border-[#E2B574]/45'
                          : 'border border-transparent hover:bg-[#F5EFE6] dark:hover:bg-[#26201C]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#9B5B22] text-[#FFFFFF] border-[#844B1A] dark:bg-[#E2B574] dark:text-[#14110F] dark:border-[#E2B574]'
                              : 'bg-[#F3ECE2] text-[#5B4D42] border-[#DFD5C6] dark:bg-[#171311] dark:text-[#C4B9AE] dark:border-[#332B25]'
                          }`}
                        >
                          <ActionIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] block truncate">
                            <HighlightText text={action.label} query={query} />
                          </span>
                          <span className="text-[11px] text-[#746457] dark:text-[#968B81] block truncate">
                            {action.hint}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {action.active && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D]">
                            Aktif
                          </span>
                        )}
                        {isSelected && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
