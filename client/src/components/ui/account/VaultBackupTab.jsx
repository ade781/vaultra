import React, { useState, useRef, useMemo } from 'react';
import { Check, AlertCircle, Download, Upload, Sparkles } from 'lucide-react';
import * as api from '../../../services/api';
import WoodcraftLoader from '../WoodcraftLoader';
import { exportVaultAsJson, parseBackupFile } from '../../../utils/vaultBackup';
import { normalizeUrlForComparison, formatDisplayUrl } from '../../../utils/urlValidation';

const INPUT_BASE_CLASS =
  'w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-[#1E1713] dark:text-[#F4F1EC] text-sm placeholder-[#746457] dark:placeholder-[#968B81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] transition-colors duration-100';

function buildExistingUrlSet(itemList) {
  const set = new Set();
  if (!Array.isArray(itemList)) return set;
  for (const item of itemList) {
    if (!item?.url) continue;
    const normalized = normalizeUrlForComparison(item.url);
    if (normalized) {
      set.add(normalized);
    } else {
      const rawTrimmed = String(item.url).trim();
      if (rawTrimmed) set.add(rawTrimmed);
    }
  }
  return set;
}

export default function VaultBackupTab({
  currentUser = null,
  items = [],
  totalItems = null,
  onImportItems,
  showToast,
  isImporting,
  onImportingChange,
}) {
  const [importFileName, setImportFileName] = useState('');
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [exporting, setExporting] = useState(false);
  const [guestCreator, setGuestCreator] = useState('');

  const fileInputRef = useRef(null);
  const existingUrlSet = useMemo(() => buildExistingUrlSet(items), [items]);

  const handleExportJson = async () => {
    if (exporting) return;
    try {
      setExporting(true);
      const allItems = await api.getItems().catch(() => items);
      const completeItems = Array.isArray(allItems) ? allItems : items;
      exportVaultAsJson(completeItems, currentUser);
      showToast?.(`Backup ${completeItems.length} tautan berhasil diunduh.`, 'success');
    } catch {
      showToast?.('Gagal mengekspor file backup.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    setImportError('');
    setImportSuccess('');
    setImportPreview(null);

    if (!file) {
      setImportFileName('');
      return;
    }

    setImportFileName(file.name);

    try {
      const [text, allItems] = await Promise.all([
        file.text(),
        api.getItems().catch(() => items),
      ]);
      const completeItems = Array.isArray(allItems) ? allItems : items;
      const completeUrlSet =
        completeItems === items ? existingUrlSet : buildExistingUrlSet(completeItems);

      const parsed = parseBackupFile(text, file.name);
      const newItems = [];
      let duplicateCount = 0;

      for (const candidate of parsed.items) {
        const key =
          normalizeUrlForComparison(candidate.url) || String(candidate.url || '').trim();
        if (key && completeUrlSet.has(key)) {
          duplicateCount += 1;
        } else {
          newItems.push(candidate);
        }
      }

      setImportPreview({
        newItems,
        duplicateCount,
        skippedCount: parsed.skippedCount,
        totalFound: parsed.items.length,
      });

      if (newItems.length === 0) {
        setImportError(
          duplicateCount > 0
            ? `Semua ${duplicateCount} tautan valid di file ini sudah ada di brankas Anda.`
            : 'Tidak ditemukan tautan HTTP/HTTPS yang valid di dalam file ini.'
        );
      }
    } catch (err) {
      setImportError(err?.message || 'File tidak dapat diproses.');
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || importPreview.newItems.length === 0) return;
    if (typeof onImportItems !== 'function') {
      setImportError('Fungsi impor belum terhubung.');
      return;
    }

    setImportError('');
    setImportSuccess('');

    const resolvedGuestName = guestCreator.trim();
    if (!currentUser && (!resolvedGuestName || resolvedGuestName.toLowerCase() === 'anonim')) {
      setImportError(
        'Masukkan nama pembuat terlebih dahulu, atau masuk ke akun Anda sebelum mengimpor.'
      );
      return;
    }

    const preparedItems = importPreview.newItems.map((entry) => ({
      title: entry.title,
      url: entry.url,
      sourceEmail: entry.sourceEmail || null,
      isPrivate: Boolean(currentUser && entry.isPrivate),
      sharedWith: currentUser && entry.isPrivate && entry.sharedWith ? entry.sharedWith : null,
      creator: currentUser ? currentUser.name || currentUser.username : resolvedGuestName,
    }));

    try {
      onImportingChange(true);
      const result = await onImportItems(preparedItems, resolvedGuestName);
      const importedCount =
        typeof result?.importedCount === 'number' ? result.importedCount : preparedItems.length;
      setImportSuccess(`${importedCount} tautan berhasil diimpor ke brankas.`);
      setImportPreview(null);
      setImportFileName('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setImportError(err?.message || 'Gagal mengimpor tautan ke brankas.');
    } finally {
      onImportingChange(false);
    }
  };

  const itemCount = Math.max(
    Array.isArray(items) ? items.length : 0,
    typeof totalItems === 'number' ? totalItems : 0
  );

  return (
    <div className="space-y-4">
      {/* Export Card */}
      <section className="p-4 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25] space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E7EFF7] text-[#345C84] border border-[#C8D9EA] dark:bg-[#1A2532] dark:text-[#7AA7D4] dark:border-[#2E435A] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#1E1713] dark:text-[#F4F1EC]">
                Ekspor Brankas (JSON)
              </h3>
              <p className="text-xs text-[#5B4D42] dark:text-[#C4B9AE] mt-0.5 leading-relaxed">
                Unduh salinan lengkap tautan yang saat ini tampil di brankas dalam format JSON
                terstruktur.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-[#FFFDF9] text-[#1E1713] border border-[#DFD5C6] dark:bg-[#201B18] dark:text-[#E2B574] dark:border-[#332B25] shrink-0">
            {itemCount} tautan
          </span>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={itemCount === 0 || exporting}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#E7EFF7] hover:bg-[#345C84] text-[#345C84] hover:text-[#FFFFFF] border border-[#C4D6E8] hover:border-[#345C84] dark:bg-[#1A2532] dark:hover:bg-[#7AA7D4] dark:text-[#7AA7D4] dark:hover:text-[#14110F] dark:border-[#2E435A] dark:hover:border-[#7AA7D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Menyiapkan Backup...' : 'Unduh Backup (.json)'}</span>
          </button>
        </div>
      </section>

      {/* Import Card */}
      <section className="p-4 rounded-2xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25] space-y-3.5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D] flex items-center justify-center shrink-0">
            <Upload className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#1E1713] dark:text-[#F4F1EC]">
              Impor Tautan (.json / Bookmark Chrome/Edge .html)
            </h3>
            <p className="text-xs text-[#5B4D42] dark:text-[#C4B9AE] mt-0.5 leading-relaxed">
              Pilih file backup Vaultra (.json) atau file ekspor bookmark browser (.html). Tautan
              duplikat otomatis dilewati, maksimal 100 tautan per impor.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="vault-import-file"
            className="block text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] mb-1.5"
          >
            Pilih File Backup atau Bookmark
          </label>
          <input
            id="vault-import-file"
            ref={fileInputRef}
            type="file"
            accept=".json,.html,.htm"
            onChange={handleFileChange}
            disabled={isImporting}
            className="block w-full min-h-[44px] text-xs text-[#5B4D42] dark:text-[#C4B9AE] rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] p-1.5 file:mr-3 file:min-h-[36px] file:px-3.5 file:py-1.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#EFE8DC] file:text-[#5C3410] hover:file:bg-[#E5D6C0] dark:file:bg-[#29231F] dark:file:text-[#E2B574] dark:hover:file:bg-[#332B25] file:cursor-pointer cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100"
          />
        </div>

        {!currentUser && (
          <div className="p-3 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] space-y-2">
            <p className="text-xs text-[#5B4D42] dark:text-[#C4B9AE]">
              Anda sedang dalam mode tamu. Disarankan masuk ke akun terlebih dahulu agar tautan
              terhubung ke profil Anda, atau isi nama pembuat untuk impor publik:
            </p>
            <input
              id="guest-import-creator"
              type="text"
              maxLength={80}
              value={guestCreator}
              onChange={(e) => setGuestCreator(e.target.value)}
              placeholder="Nama pembuat untuk tautan impor"
              className={INPUT_BASE_CLASS}
            />
          </div>
        )}

        {importError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-[#9B2226] dark:text-[#F5A8AB] text-xs font-medium flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        {importSuccess && (
          <div
            role="status"
            className="p-3 rounded-xl bg-[#E5F2EB] dark:bg-[#152B21] border border-[#BEDDCB] dark:border-[#27523D] text-[#1F5E3F] dark:text-[#6CC496] text-xs font-medium flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0 stroke-[2.5]" />
            <span>{importSuccess}</span>
          </div>
        )}

        {importPreview && importPreview.newItems.length > 0 && (
          <div className="p-3.5 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#DFD5C6] dark:border-[#332B25] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                Pratinjau: {importFileName}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E5F2EB] text-[#1F5E3F] border border-[#BEDDCB] dark:bg-[#152B21] dark:text-[#6CC496] dark:border-[#27523D]">
                  <Sparkles className="w-3 h-3" />
                  <span>{importPreview.newItems.length} siap diimpor</span>
                </span>
                {importPreview.duplicateCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EFE9DF] text-[#5B4D42] border border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#C4B9AE] dark:border-[#463B33]">
                    {importPreview.duplicateCount} duplikat dilewati
                  </span>
                )}
                {importPreview.skippedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F8EAE6] text-[#9A422B] border border-[#E4BFB4] dark:bg-[#2D1D19] dark:text-[#E59A84] dark:border-[#5C362C]">
                    {importPreview.skippedCount} dilewati
                  </span>
                )}
              </div>
            </div>

            <ul className="divide-y divide-[#ECE4D8] dark:divide-[#29231F] max-h-40 overflow-y-auto">
              {importPreview.newItems.slice(0, 5).map((entry, idx) => (
                <li key={`${entry.url}-${idx}`} className="py-1.5 first:pt-0 last:pb-0">
                  <span className="text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] block truncate">
                    {entry.title}
                  </span>
                  <span className="text-[11px] font-mono text-[#345C84] dark:text-[#7AA7D4] block truncate">
                    {formatDisplayUrl(entry.url)}
                  </span>
                </li>
              ))}
            </ul>

            {importPreview.newItems.length > 5 && (
              <p className="text-[11px] text-[#746457] dark:text-[#968B81]">
                Dan {importPreview.newItems.length - 5} tautan lainnya siap ditambahkan.
              </p>
            )}

            {isImporting && (
              <WoodcraftLoader
                size="sm"
                label="Mengimpor tautan ke brankas..."
                className="py-2"
              />
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={isImporting}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer disabled:opacity-55"
              >
                {isImporting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#FFFFFF] dark:border-[#14110F] border-t-transparent rounded-full animate-spin" />
                    <span>Mengimpor...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Impor Sekarang ({importPreview.newItems.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
