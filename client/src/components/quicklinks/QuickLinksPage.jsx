import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { X, Search, Loader2, RefreshCw, AlertCircle, ChevronDown } from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import QuickLinkRow from './QuickLinkRow';
import QuickLinksCaptureBar from './QuickLinksCaptureBar';
import WoodcraftLoader from '../ui/WoodcraftLoader';
import {
  useQuickLinks,
  parseEntryContent,
  getChronologicalBucket,
} from '../../hooks/useQuickLinks';
import { copyToClipboardSafe } from '../../utils/clipboardHelper';

function canManageEntry(entry, currentUser) {
  if (!entry || !currentUser) return false;
  if (entry.userId != null && entry.userId === currentUser.id) return true;
  if (currentUser.role === 'admin' && (!entry.isPrivate || entry.userId == null)) return true;
  return false;
}

function canChangeEntryPrivacy(entry, currentUser) {
  if (!entry || !currentUser) return false;
  if (entry.userId != null && entry.userId === currentUser.id) return true;
  if (entry.userId == null && currentUser.role === 'admin') return true;
  return false;
}

export default function QuickLinksPage({
  currentUser = null,
  showToast,
  focusCaptureSignal = 0,
  onNavigateLogin,
  onPromoteToVault,
}) {
  const {
    entries,
    totalEntries,
    hasMore,
    serverHasAnyPrivate,
    loading,
    loadingMore,
    error,
    loadEntries,
    loadMoreEntries,
    createEntry,
    updateEntry,
    deleteEntry,
  } = useQuickLinks({ currentUser, showToast });

  const [draft, setDraft] = useState('');
  const [isPrivateDraft, setIsPrivateDraft] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCaptureHighlighted, setIsCaptureHighlighted] = useState(false);
  const captureInputRef = useRef(null);
  const captureSectionRef = useRef(null);

  const [filterQuery, setFilterQuery] = useState('');
  const [privacyFilter, setPrivacyFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editIsPrivate, setEditIsPrivate] = useState(false);
  const [savingEditId, setSavingEditId] = useState(null);
  const editInputRef = useRef(null);

  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    if (!currentUser) {
      setIsPrivateDraft(false);
      setPrivacyFilter('all');
      setEditingId(null);
      setEditText('');
    }
  }, [currentUser]);

  useEffect(() => {
    if (!focusCaptureSignal) return;
    captureSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setIsCaptureHighlighted(true);
    const focusTimer = setTimeout(() => captureInputRef.current?.focus(), 120);
    const pulseTimer = setTimeout(() => setIsCaptureHighlighted(false), 1000);
    return () => {
      clearTimeout(focusTimer);
      clearTimeout(pulseTimer);
    };
  }, [focusCaptureSignal]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (editingId !== null && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const handlePasteFromClipboard = async () => {
    if (isSubmitting) return;
    try {
      if (!navigator?.clipboard?.readText) throw new Error('Clipboard API unsupported');
      const rawText = await navigator.clipboard.readText();
      const pasted = String(rawText || '').trim();
      if (!pasted) {
        showToast?.('Papan klip kosong', 'error');
        captureInputRef.current?.focus();
        return;
      }

      setDraft((prev) => {
        const existing = prev.trim();
        const combined = existing ? `${existing} ${pasted}` : pasted;
        return combined.slice(0, 5000);
      });
      requestAnimationFrame(() => captureInputRef.current?.focus());
    } catch {
      showToast?.('Izin papan klip ditolak. Gunakan Ctrl+V atau tempel manual.', 'error');
      captureInputRef.current?.focus();
    }
  };

  const handleCaptureSubmit = async (e) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await createEntry(cleaned, Boolean(currentUser && isPrivateDraft));
      setDraft('');
      captureInputRef.current?.focus();
    } catch (err) {
      showToast?.(err.message || 'Gagal menyimpan catatan', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyEntry = async (entry) => {
    const ok = await copyToClipboardSafe(entry.content);
    if (ok) {
      setCopiedId(entry.id);
      showToast?.('Catatan tersalin ke papan klip', 'success');
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        setCopiedId((cur) => (cur === entry.id ? null : cur));
      }, 1800);
    } else {
      showToast?.('Gagal menyalin catatan', 'error');
    }
  };

  const handleStartEdit = (entry) => {
    setEditingId(entry.id);
    setEditText(entry.content || '');
    setEditIsPrivate(Boolean(entry.isPrivate));
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
    setEditIsPrivate(false);
  };

  const handleSaveEdit = async (id) => {
    const cleaned = editText.trim();
    if (!cleaned || savingEditId === id) return;
    const targetEntry = entries.find((row) => row.id === id);
    const nextIsPrivate = canChangeEntryPrivacy(targetEntry, currentUser)
      ? editIsPrivate
      : undefined;
    try {
      setSavingEditId(id);
      await updateEntry(id, cleaned, nextIsPrivate);
      setEditingId(null);
      setEditText('');
      setEditIsPrivate(false);
    } catch (err) {
      showToast?.(err.message || 'Gagal memperbarui catatan', 'error');
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDeleteEntry = useCallback(
    (entry) => {
      if (editingId === entry.id) {
        setEditingId(null);
        setEditText('');
      }
      deleteEntry(entry);
    },
    [deleteEntry, editingId]
  );

  const hasPrivateEntries = useMemo(() => {
    if (!currentUser) return false;
    if (entries.some((entry) => Boolean(entry.isPrivate))) return true;
    return Boolean(hasMore && serverHasAnyPrivate);
  }, [currentUser, entries, hasMore, serverHasAnyPrivate]);

  useEffect(() => {
    if (!hasPrivateEntries && privacyFilter !== 'all') {
      setPrivacyFilter('all');
    }
  }, [hasPrivateEntries, privacyFilter]);

  const filteredEntries = useMemo(() => {
    const q = filterQuery.toLowerCase().trim();
    return entries.filter((entry) => {
      if (privacyFilter === 'public' && entry.isPrivate) return false;
      if (privacyFilter === 'private' && !entry.isPrivate) return false;
      if (!q) return true;
      return entry.content?.toLowerCase().includes(q);
    });
  }, [entries, filterQuery, privacyFilter]);

  const groupedEntries = useMemo(() => {
    const now = new Date();
    const buckets = { today: [], yesterday: [], older: [] };

    for (const entry of filteredEntries) {
      buckets[getChronologicalBucket(entry.createdAt, now)].push(entry);
    }

    return [
      { key: 'today', title: 'Hari Ini', items: buckets.today },
      { key: 'yesterday', title: 'Kemarin', items: buckets.yesterday },
      { key: 'older', title: 'Sebelumnya', items: buckets.older },
    ].filter((group) => group.items.length > 0);
  }, [filteredEntries]);

  const isRefreshing = loading && entries.length > 0;
  const showInitialSkeleton = loading && entries.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Catatan Link"
        description="Tempel tautan web, nomor resi, atau potongan teks singkat dalam satu kolom."
        count={totalEntries || entries.length}
        countLabel="Catatan Tersimpan"
        isRefreshing={isRefreshing}
      />

      <QuickLinksCaptureBar
        draft={draft}
        onDraftChange={setDraft}
        isSubmitting={isSubmitting}
        isHighlighted={isCaptureHighlighted}
        captureSectionRef={captureSectionRef}
        captureInputRef={captureInputRef}
        onSubmit={handleCaptureSubmit}
        onPaste={handlePasteFromClipboard}
        currentUser={currentUser}
        isPrivate={isPrivateDraft}
        onTogglePrivate={() => setIsPrivateDraft((prev) => !prev)}
        onNavigateLogin={onNavigateLogin}
      />

      {hasPrivateEntries && (
        <div
          role="group"
          aria-label="Filter visibilitas catatan"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFE9DF] dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25]"
        >
          {[
            { id: 'all', label: 'Semua' },
            { id: 'public', label: 'Publik' },
            { id: 'private', label: 'Privat' },
          ].map((tab) => {
            const active = privacyFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPrivacyFilter(tab.id)}
                aria-pressed={active}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors duration-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] ${
                  active
                    ? 'bg-[#FFFDF9] text-[#1E1713] shadow-xs border border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#463B33]'
                    : 'text-[#5B4D42] hover:text-[#1E1713] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="sm:hidden flex items-center justify-between text-xs text-[#5B4D42] dark:text-[#C4B9AE] px-0.5">
        <span className="inline-flex items-center gap-1.5 font-medium">
          {isRefreshing && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
          )}
          <span className="font-mono font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
            {totalEntries || entries.length}
          </span>
          <span>Catatan Tersimpan</span>
        </span>
      </div>

      {entries.length > 3 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#746457] dark:text-[#968B81] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="quicklinks-filter-input" className="sr-only">
            Cari catatan link
          </label>
          <input
            id="quicklinks-filter-input"
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Saring catatan atau tautan..."
            className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl border border-[#C5B6A2] bg-[#FFFDF9] text-sm text-[#1E1713] placeholder-[#746457] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] focus:border-[#9B5B22] dark:border-[#463B33] dark:bg-[#201B18] dark:text-[#F4F1EC] dark:placeholder-[#968B81] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] transition-colors duration-100"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Bersihkan saringan"
              className="min-w-[44px] min-h-[44px] absolute right-0.5 top-1/2 -translate-y-1/2 rounded-lg text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF2F2] border border-[#E4A5A8] text-[#9B2226] dark:bg-[#2D1719] dark:border-[#6B2C30] dark:text-[#F5A8AB] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadEntries}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white dark:bg-[#F5A8AB] dark:hover:bg-[#F9C6C8] dark:text-[#2D1719] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors duration-100"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {showInitialSkeleton && (
        <WoodcraftLoader size="md" label="Memuat catatan link..." className="py-10" />
      )}

      {!showInitialSkeleton && !error && groupedEntries.length === 0 && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] p-8 text-center space-y-2">
            <p className="font-display text-base font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
              {filterQuery.trim()
                ? 'Tidak ada catatan yang cocok'
                : privacyFilter === 'public'
                  ? 'Belum ada catatan publik'
                  : privacyFilter === 'private'
                    ? 'Belum ada catatan privat'
                    : 'Belum ada catatan link'}
            </p>
            <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE]">
              {filterQuery.trim()
                ? 'Coba kata kunci lain atau bersihkan saringan pencarian.'
                : privacyFilter === 'public'
                  ? 'Catatan publik yang Anda atau pengguna lain tambahkan akan tampil di sini.'
                  : privacyFilter === 'private'
                    ? 'Aktifkan tombol Privat pada kolom di atas untuk menyimpan catatan pribadi.'
                    : 'Tempel tautan atau tulis catatan singkat pada kolom di atas untuk mulai menyimpan.'}
            </p>
          </section>

          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={loadMoreEntries}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE9DF] dark:bg-[#201B18] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
              >
                {loadingMore ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                )}
                <span>
                  Muat Lebih Banyak ({entries.length} / {totalEntries})
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {!showInitialSkeleton && groupedEntries.length > 0 && (
        <div className="space-y-4">
          {groupedEntries.map((group) => (
            <section
              key={group.key}
              aria-label={group.title}
              className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] overflow-hidden"
            >
              <div className="px-4 py-2.5 sm:px-5 bg-[#FAF6EF] dark:bg-[#171311] border-b border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5B4D42] dark:text-[#C4B9AE]">
                  {group.title}
                </h2>
                <span className="font-mono text-[11px] text-[#746457] dark:text-[#968B81]">
                  {group.items.length}
                </span>
              </div>

              <ul className="divide-y divide-[#ECE4D8] dark:divide-[#332B25]">
                {group.items.map((entry) => (
                  <QuickLinkRow
                    key={entry.id}
                    entry={entry}
                    classification={parseEntryContent(entry.content)}
                    canManage={canManageEntry(entry, currentUser)}
                    isEditing={editingId === entry.id}
                    editText={editText}
                    onEditTextChange={setEditText}
                    editIsPrivate={editIsPrivate}
                    onEditIsPrivateChange={
                      canChangeEntryPrivacy(entry, currentUser) ? setEditIsPrivate : null
                    }
                    editInputRef={editInputRef}
                    isSavingEdit={savingEditId === entry.id}
                    isCopied={copiedId === entry.id}
                    onCopy={handleCopyEntry}
                    onStartEdit={handleStartEdit}
                    onCancelEdit={handleCancelEdit}
                    onSaveEdit={handleSaveEdit}
                    onDelete={handleDeleteEntry}
                    onPromoteToVault={onPromoteToVault}
                  />
                ))}
              </ul>
            </section>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={loadMoreEntries}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE9DF] dark:bg-[#201B18] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-2 transition-colors duration-100 cursor-pointer disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
              >
                {loadingMore ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                )}
                <span>
                  Muat Lebih Banyak ({entries.length} / {totalEntries})
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
