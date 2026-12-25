import React, { memo } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  Pencil,
  Trash2,
  X,
  FileText,
  Archive,
  Loader2,
  Lock,
  Globe,
  Users,
} from 'lucide-react';
import VisibilityPicker from '../ui/VisibilityPicker';
import { parseEntryContent } from '../../hooks/useQuickLinks';
import { getDomainMeta, extractFirstUrlInText, suggestTitleFromUrl } from '../../utils/linkHelpers';
import { formatLedgerTimestamp } from '../../utils/dateFormat';

const QuickLinkRow = memo(function QuickLinkRow({
  entry,
  canManage = false,
  canChangePrivacy = false,
  isEditing,
  editText,
  onEditTextChange,
  editIsPrivate = false,
  editVisibility = null,
  onEditVisibilityChange = null,
  groups = [],
  onEditIsPrivateChange,
  editInputRef,
  isSavingEdit,
  isCopied,
  onCopy,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onPromoteToVault,
}) {
  const classification = parseEntryContent(entry.content);
  const embeddedUrl = classification.isLink
    ? classification.href
    : extractFirstUrlInText(entry.content);
  const domainMeta = embeddedUrl ? getDomainMeta(embeddedUrl) : null;
  const RowIcon = domainMeta ? domainMeta.Icon : FileText;
  const iconToneClass = domainMeta
    ? domainMeta.toneClass
    : 'bg-[#EFE9DF] text-[#5B4D42] border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#C4B9AE] dark:border-[#463B33]';

  const handlePromote = () => {
    if (!embeddedUrl || !onPromoteToVault) return;
    onPromoteToVault({
      url: embeddedUrl,
      title: suggestTitleFromUrl(embeddedUrl),
    });
  };

  return (
    <li className="px-4 py-3 sm:px-5 sm:py-3.5 hover:bg-[#FAF6EF] dark:hover:bg-[#29231F]/65 transition-colors duration-100">
      {isEditing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveEdit(entry.id);
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <label htmlFor={`edit-quicklink-${entry.id}`} className="sr-only">
            Ubah isi catatan
          </label>
          <input
            id={`edit-quicklink-${entry.id}`}
            ref={editInputRef}
            type="text"
            maxLength={5000}
            value={editText}
            onChange={(e) => onEditTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onCancelEdit();
              }
            }}
            className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F3ECE2]/65 dark:bg-[#14110F] border border-[#9B5B22] dark:border-[#E2B574] text-sm text-[#1E1713] dark:text-[#F4F1EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
          />
          <div className="flex items-center gap-1.5 shrink-0 justify-end">
            {canChangePrivacy && onEditVisibilityChange ? (
              <VisibilityPicker
                value={editVisibility || (editIsPrivate ? 'private' : 'public')}
                onChange={onEditVisibilityChange}
                groups={groups}
                currentGroupId={entry.groupId}
                disabled={isSavingEdit}
                compact
                ariaLabel="Ubah visibilitas catatan"
              />
            ) : (
              canChangePrivacy &&
              onEditIsPrivateChange && (
                <button
                  type="button"
                  onClick={() => onEditIsPrivateChange(!editIsPrivate)}
                  disabled={isSavingEdit}
                  aria-pressed={editIsPrivate}
                  aria-label={editIsPrivate ? 'Visibilitas: Privat' : 'Visibilitas: Publik'}
                  title={editIsPrivate ? 'Ubah ke Publik' : 'Ubah ke Privat'}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-100 ${
                    editIsPrivate
                      ? 'bg-[#FDF0EC] text-[#9A422B] border-[#E4B5A7] hover:bg-[#F9E2DB] dark:bg-[#2C1B17] dark:text-[#E59A84] dark:border-[#5D352A] dark:hover:bg-[#38231E]'
                      : 'border-[#C5B6A2] text-[#5B4D42] hover:bg-[#EFE9DF] dark:border-[#463B33] dark:text-[#C4B9AE] dark:hover:bg-[#29231F]'
                  }`}
                >
                  {editIsPrivate ? <Lock className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                  <span>{editIsPrivate ? 'Privat' : 'Publik'}</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isSavingEdit}
              className="min-h-[44px] px-3 rounded-xl border border-[#C5B6A2] dark:border-[#463B33] text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] inline-flex items-center gap-1 cursor-pointer transition-colors duration-100"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              disabled={isSavingEdit || !editText.trim()}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors duration-100"
            >
              {isSavingEdit ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
              <span>Simpan</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div
              className={`mt-0.5 w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${iconToneClass}`}
              title={domainMeta ? domainMeta.label : 'Catatan teks'}
              aria-hidden="true"
            >
              <RowIcon className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1">
              {classification.isLink && classification.href ? (
                <a
                  href={classification.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs sm:text-sm text-[#345C84] dark:text-[#7AA7D4] hover:underline break-all font-medium block leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] rounded"
                >
                  {entry.content}
                </a>
              ) : (
                <p className="text-sm text-[#1E1713] dark:text-[#F4F1EC] break-words whitespace-pre-wrap leading-snug">
                  {entry.content}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#746457] dark:text-[#968B81] font-mono">
                <time dateTime={entry.createdAt}>{formatLedgerTimestamp(entry.createdAt)}</time>
                {entry.group ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-sans text-[10px] font-semibold bg-[#E7EFF7] text-[#284D72] border border-[#B6CBE0] dark:bg-[#192431] dark:text-[#8FB7DF] dark:border-[#2F4763]">
                    <Users className="w-2.5 h-2.5" />
                    <span>{entry.group.name}</span>
                  </span>
                ) : entry.isPrivate ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-sans text-[10px] font-semibold bg-[#FDF0EC] text-[#9A422B] border border-[#E4B5A7] dark:bg-[#2C1B17] dark:text-[#E59A84] dark:border-[#5D352A]">
                    <Lock className="w-2.5 h-2.5" />
                    <span>Privat</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-sans text-[10px] font-semibold bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D]">
                    <Globe className="w-2.5 h-2.5" />
                    <span>Publik</span>
                  </span>
                )}
                {domainMeta && domainMeta.label !== 'Tautan Web' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{domainMeta.label}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            {embeddedUrl && onPromoteToVault && (
              <button
                type="button"
                onClick={handlePromote}
                className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg bg-[#F5EAD9]/80 hover:bg-[#ECD8BC] text-[#7A4414] border border-[#DFC4A0] dark:bg-[#2B2318] dark:hover:bg-[#3A2F1F] dark:text-[#E2B574] dark:border-[#4A3A24] text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
                title="Simpan tautan ini ke Brankas Utama"
                aria-label="Simpan ke Brankas Utama"
              >
                <Archive className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">Ke Brankas</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onCopy(entry)}
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
              title="Salin"
              aria-label="Salin catatan"
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-[#1F5E3F] dark:text-[#6CC496] stroke-[2.5]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            {classification.isLink && classification.href && (
              <a
                href={classification.href}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center bg-[#E7EFF7] hover:bg-[#345C84] text-[#345C84] hover:text-[#FFFFFF] border border-[#C4D6E8] hover:border-[#345C84] dark:bg-[#1A2532] dark:hover:bg-[#7AA7D4] dark:text-[#7AA7D4] dark:hover:text-[#14110F] dark:border-[#2E435A] dark:hover:border-[#7AA7D4] transition-colors duration-100 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
                title="Buka tautan"
                aria-label="Buka tautan di tab baru"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            {canManage && (
              <>
                <button
                  type="button"
                  onClick={() => onStartEdit(entry)}
                  className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
                  title="Edit"
                  aria-label="Edit catatan"
                >
                  <Pencil className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onDelete(entry)}
                  className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#9B2226] hover:bg-[#FDF2F2] dark:text-[#F5A8AB] dark:hover:bg-[#2D1719] transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
                  title="Hapus"
                  aria-label="Hapus catatan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
});

export default QuickLinkRow;
