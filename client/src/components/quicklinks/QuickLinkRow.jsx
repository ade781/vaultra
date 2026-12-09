import React from 'react';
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
} from 'lucide-react';
import { getDomainMeta, extractFirstUrlInText, suggestTitleFromUrl } from '../../utils/linkHelpers';

function formatLedgerTimestamp(dateString) {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '-';
    const datePart = new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${datePart}, ${hours}:${minutes}`;
  } catch {
    return '-';
  }
}

export default function QuickLinkRow({
  entry,
  classification,
  isEditing,
  editText,
  onEditTextChange,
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
  const embeddedUrl = classification.isLink
    ? classification.href
    : extractFirstUrlInText(entry.content);
  const domainMeta = embeddedUrl ? getDomainMeta(embeddedUrl) : null;
  const RowIcon = domainMeta ? domainMeta.Icon : FileText;

  const handlePromote = () => {
    if (!embeddedUrl || !onPromoteToVault) return;
    onPromoteToVault({
      url: embeddedUrl,
      title: suggestTitleFromUrl(embeddedUrl),
    });
  };

  return (
    <li className="px-4 py-3 sm:px-5 sm:py-3.5 hover:bg-[#FAF6F0]/70 dark:hover:bg-[#2B1C13]/55 transition-colors duration-100">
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
            className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F7F2EA] dark:bg-[#160E09] border border-[#8C5A1E] dark:border-[#E2B574] text-sm text-[#1F140D] dark:text-[#F5EDE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
          />
          <div className="flex items-center gap-1.5 shrink-0 justify-end">
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isSavingEdit}
              className="min-h-[44px] px-3 rounded-xl border border-[#8E7458] dark:border-[#9E8264] text-xs font-semibold text-[#5A4332] dark:text-[#D6C3AE] hover:bg-[#EFE6D8] dark:hover:bg-[#2B1C13] inline-flex items-center gap-1 cursor-pointer transition-colors duration-100"
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              disabled={isSavingEdit || !editText.trim()}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#26180F] hover:bg-[#472D1C] dark:bg-[#E2B574] dark:hover:bg-[#ECC58D] text-[#FAF4EA] dark:text-[#160E09] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors duration-100"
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
              className="mt-0.5 w-8 h-8 rounded-lg bg-[#EFE6D8] dark:bg-[#2B1C13] border border-[#DDD0BE] dark:border-[#432D1F] flex items-center justify-center shrink-0 text-[#8C5A1E] dark:text-[#E2B574]"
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
                  className="font-mono text-xs sm:text-sm text-[#7A4E1D] dark:text-[#E2B574] hover:underline break-all font-medium block leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574] rounded"
                >
                  {entry.content}
                </a>
              ) : (
                <p className="text-sm text-[#1F140D] dark:text-[#F5EDE0] break-words whitespace-pre-wrap leading-snug">
                  {entry.content}
                </p>
              )}

              <div className="flex items-center gap-2 mt-1 text-[11px] text-[#6D533E] dark:text-[#BBA289] font-mono">
                <time dateTime={entry.createdAt}>{formatLedgerTimestamp(entry.createdAt)}</time>
                {domainMeta && domainMeta.label !== 'Tautan Web' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{domainMeta.label}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Row Actions */}
          <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
            {embeddedUrl && onPromoteToVault && (
              <button
                type="button"
                onClick={handlePromote}
                className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg bg-[#EFE6D8] hover:bg-[#E4D6C2] dark:bg-[#2B1C13] dark:hover:bg-[#3A2517] border border-[#8E7458]/70 dark:border-[#9E8264]/70 text-[11px] font-semibold text-[#1F140D] dark:text-[#F5EDE0] inline-flex items-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
                title="Simpan tautan ini ke Brankas Utama"
                aria-label="Simpan ke Brankas Utama"
              >
                <Archive className="w-3.5 h-3.5 text-[#8C5A1E] dark:text-[#E2B574]" />
                <span className="hidden lg:inline">Ke Brankas</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onCopy(entry)}
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#2B1C13] transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
              title="Salin"
              aria-label="Salin catatan"
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-[#1B5E38] dark:text-[#A7F3D0] stroke-[2.5]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>

            {classification.isLink && classification.href && (
              <a
                href={classification.href}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#8C5A1E] hover:bg-[#EFE6D8] dark:text-[#E2B574] dark:hover:bg-[#2B1C13] transition-colors duration-100 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
                title="Buka tautan"
                aria-label="Buka tautan di tab baru"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={() => onStartEdit(entry)}
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#5A4332] hover:text-[#1F140D] hover:bg-[#EFE6D8] dark:text-[#D6C3AE] dark:hover:text-[#F5EDE0] dark:hover:bg-[#2B1C13] transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
              title="Edit"
              aria-label="Edit catatan"
            >
              <Pencil className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(entry)}
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#9B2226] hover:bg-[#FDF2F2] dark:text-[#F8B4B4] dark:hover:bg-[#3B1517] transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C5A1E] dark:focus-visible:ring-[#E2B574]"
              title="Hapus"
              aria-label="Hapus catatan"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
