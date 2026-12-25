import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Upload,
  FileText,
  FileImage,
  FileArchive,
  File,
  Download,
  Eye,
  Pencil,
  Trash2,
  X,
  Check,
  Search,
  Globe,
  Lock,
  Users,
  Loader2,
  RefreshCw,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import WoodcraftLoader from '../ui/WoodcraftLoader';
import VisibilityPicker, {
  encodeVisibility,
  decodeVisibility,
} from '../ui/VisibilityPicker';
import * as api from '../../services/api';
import { getChronologicalBucket } from '../../hooks/useQuickLinks';
import { formatLedgerTimestamp } from '../../utils/dateFormat';

const PAGE_SIZE = 30;
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const BLOCKED_EXTS = new Set([
  'exe', 'sh', 'bat', 'cmd', 'msi', 'ps1', 'com', 'scr', 'pif',
  'php', 'js', 'mjs', 'cjs', 'html', 'htm', 'xhtml', 'svg', 'vbs', 'jar', 'dll',
]);

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileIcon(mimeType = '') {
  const m = String(mimeType).toLowerCase();
  if (m.startsWith('image/')) return FileImage;
  if (m.includes('zip') || m.includes('rar') || m.includes('tar') || m.includes('7z')) return FileArchive;
  if (m.includes('pdf') || m.startsWith('text/') || m.includes('document') || m.includes('sheet')) return FileText;
  return File;
}

const INPUT_CLASS =
  'w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C5B6A2] bg-[#F3ECE2]/65 text-sm text-[#1E1713] placeholder-[#746457] focus:bg-[#FFFDF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] focus:border-[#9B5B22] dark:border-[#463B33] dark:bg-[#14110F] dark:text-[#F4F1EC] dark:placeholder-[#968B81] dark:focus:bg-[#171311] dark:focus-visible:ring-[#E2B574] dark:focus:border-[#E2B574] transition-colors duration-100';

export default function FilesPage({
  currentUser = null,
  groups = [],
  showToast,
  onNavigateLogin,
}) {
  const userId = currentUser?.id ?? null;

  const [files, setFiles] = useState([]);
  const [totalFiles, setTotalFiles] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [groupFilterId, setGroupFilterId] = useState('');

  // Upload form
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadVisibility, setUploadVisibility] = useState('public');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Edit inline state
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editVisibility, setEditVisibility] = useState('public');
  const [savingEditId, setSavingEditId] = useState(null);

  // Preview modal state (blob fetched with Bearer header — never leaks JWT in URL)
  const [previewFile, setPreviewFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const closePreview = useCallback(() => {
    setPreviewFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    setPreviewLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!userId) {
      setVisibilityFilter('all');
      setGroupFilterId('');
      setUploadVisibility('public');
      setEditingId(null);
    }
  }, [userId]);

  const loadFiles = useCallback(
    async ({ offset = 0, append = false } = {}) => {
      try {
        if (append) setLoadingMore(true);
        else setLoading(true);
        setError(null);

        const params = {
          paginated: 1,
          limit: PAGE_SIZE,
          offset,
        };
        if (groupFilterId) {
          params.groupId = groupFilterId;
        } else if (visibilityFilter !== 'all') {
          params.visibility = visibilityFilter;
        }
        if (searchQuery.trim()) {
          params.q = searchQuery.trim();
        }

        const data = await api.getFiles(params);
        const incoming = Array.isArray(data?.items) ? data.items : [];
        if (append) {
          setFiles((prev) => {
            const seen = new Set(prev.map((f) => f.id));
            return [...prev, ...incoming.filter((f) => !seen.has(f.id))];
          });
        } else {
          setFiles(incoming);
        }
        setTotalFiles(typeof data?.total === 'number' ? data.total : incoming.length);
        setHasMore(Boolean(data?.hasMore));
      } catch (err) {
        if (!append) setError(err.message || 'Gagal memuat daftar file.');
        else showToast?.(err.message || 'Gagal memuat file lainnya.', 'error');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [groupFilterId, searchQuery, showToast, visibilityFilter]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFiles({ offset: 0, append: false });
    }, searchQuery.trim() ? 220 : 0);
    return () => clearTimeout(timer);
  }, [loadFiles, searchQuery, userId]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    if (BLOCKED_EXTS.has(ext)) {
      showToast?.('Tipe file ini diblokir demi keamanan server.', 'error');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast?.('Ukuran file maksimal 25 MB.', 'error');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile || uploading) return;
    const { isPrivate, groupId } = decodeVisibility(uploadVisibility);
    try {
      setUploading(true);
      await api.uploadFile({
        file: selectedFile,
        title: uploadTitle.trim() || selectedFile.name,
        isPrivate,
        groupId,
      });
      setSelectedFile(null);
      setUploadTitle('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      showToast?.('File berhasil diunggah', 'success');
      loadFiles({ offset: 0, append: false });
    } catch (err) {
      showToast?.(err.message || 'Gagal mengunggah file', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (fileNote) => {
    try {
      const blob = await api.fetchFileBlob(fileNote.id, { preview: false });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileNote.originalName || 'file';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      showToast?.(err.message || 'Gagal mengunduh file', 'error');
    }
  };

  const handlePreview = async (fileNote) => {
    closePreview();
    setPreviewFile(fileNote);
    setPreviewLoading(true);
    try {
      const blob = await api.fetchFileBlob(fileNote.id, { preview: true });
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (err) {
      showToast?.(err.message || 'Gagal memuat pratinjau file', 'error');
      closePreview();
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleStartEdit = (fileNote) => {
    setEditingId(fileNote.id);
    setEditTitle(fileNote.title || '');
    setEditVisibility(encodeVisibility({ isPrivate: fileNote.isPrivate, groupId: fileNote.groupId }));
  };

  const handleSaveEdit = async (e, fileNote) => {
    e.preventDefault();
    if (!editTitle.trim() || savingEditId === fileNote.id) return;
    const { isPrivate, groupId } = decodeVisibility(editVisibility);
    try {
      setSavingEditId(fileNote.id);
      const updated = await api.updateFile(fileNote.id, {
        title: editTitle.trim(),
        isPrivate,
        groupId,
      });
      setFiles((prev) => prev.map((f) => (f.id === fileNote.id ? updated : f)));
      setEditingId(null);
      showToast?.('Info file diperbarui', 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal memperbarui file', 'error');
    } finally {
      setSavingEditId(null);
    }
  };

  const handleDelete = async (fileNote) => {
    if (!window.confirm(`Hapus file "${fileNote.title}" secara permanen?`)) return;
    try {
      await api.deleteFile(fileNote.id);
      setFiles((prev) => prev.filter((f) => f.id !== fileNote.id));
      setTotalFiles((prev) => Math.max(0, prev - 1));
      showToast?.('File dihapus', 'success');
    } catch (err) {
      showToast?.(err.message || 'Gagal menghapus file', 'error');
    }
  };

  const groupedFiles = useMemo(() => {
    const now = new Date();
    const buckets = { today: [], yesterday: [], older: [] };
    for (const f of files) {
      buckets[getChronologicalBucket(f.createdAt, now)].push(f);
    }
    return [
      { key: 'today', title: 'Hari Ini', items: buckets.today },
      { key: 'yesterday', title: 'Kemarin', items: buckets.yesterday },
      { key: 'older', title: 'Sebelumnya', items: buckets.older },
    ].filter((g) => g.items.length > 0);
  }, [files]);

  const isRefreshing = loading && files.length > 0;
  const showInitialSkeleton = loading && files.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Catatan File"
        description="Unggah, simpan, pratinjau, dan bagikan kumpulan file (maks 25 MB/file) ke publik, privat, atau grup."
        count={totalFiles || files.length}
        countLabel="File Tersimpan"
        isRefreshing={isRefreshing}
      />

      {/* Upload bar (logged-in users) or guest public note */}
      <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] p-4 sm:p-5">
        {currentUser ? (
          <form onSubmit={handleUpload} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
              <div>
                <label htmlFor="file-upload-input" className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                  Pilih File (maks 25 MB)
                </label>
                <input
                  ref={fileInputRef}
                  id="file-upload-input"
                  type="file"
                  onChange={handleFileChange}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C5B6A2] dark:border-[#463B33] bg-[#F3ECE2]/65 dark:bg-[#14110F] text-xs sm:text-sm text-[#1E1713] dark:text-[#F4F1EC] file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-[#EFE9DF] file:text-[#5B4D42] dark:file:bg-[#29231F] dark:file:text-[#E2B574] file:text-xs file:font-semibold file:cursor-pointer cursor-pointer transition-colors duration-100"
                />
              </div>
              <div>
                <label htmlFor="file-upload-title" className="block text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] mb-1">
                  Judul / Label File (opsional)
                </label>
                <input
                  id="file-upload-title"
                  type="text"
                  maxLength={140}
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Otomatis dari nama file"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="flex items-center gap-2">
                <VisibilityPicker
                  value={uploadVisibility}
                  onChange={setUploadVisibility}
                  groups={groups}
                  compact
                  ariaLabel="Visibilitas file baru"
                />
                <button
                  type="submit"
                  disabled={!selectedFile || uploading}
                  className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-white dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer transition-colors duration-100 shrink-0"
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>Unggah</span>
                </button>
              </div>
            </div>
            {selectedFile && (
              <p className="text-[11px] text-[#5B4D42] dark:text-[#C4B9AE] font-mono">
                Siap diunggah: {selectedFile.name} ({formatFileSize(selectedFile.size)})
              </p>
            )}
          </form>
        ) : (
          <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE] flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <Globe className="w-4 h-4 text-[#1F5E3F] dark:text-[#6CC496] shrink-0" />
            <span>
              Mode publik: Anda dapat melihat, pratinjau, dan mengunduh file publik. Untuk
              mengunggah file atau mengakses file grup/privat,
            </span>
            {onNavigateLogin ? (
              <button
                type="button"
                onClick={onNavigateLogin}
                className="font-semibold text-[#9B5B22] hover:underline dark:text-[#E2B574] cursor-pointer rounded"
              >
                masuk ke akun
              </button>
            ) : (
              <span>masuk ke akun.</span>
            )}
          </p>
        )}
      </section>

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#746457] dark:text-[#968B81] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul atau nama file..."
            aria-label="Cari catatan file"
            className={`${INPUT_CLASS} pl-10 pr-10`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Bersihkan pencarian"
              className="min-w-[40px] min-h-[40px] absolute right-1 top-1/2 -translate-y-1/2 rounded-lg text-[#5B4D42] dark:text-[#C4B9AE] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {currentUser && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFE9DF] dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25]">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'public', label: 'Publik' },
                { id: 'private', label: 'Privat' },
                ...(groups.length > 0 ? [{ id: 'group', label: 'Grup' }] : []),
              ].map((tab) => {
                const active = !groupFilterId && visibilityFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setGroupFilterId('');
                      setVisibilityFilter(tab.id);
                    }}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors duration-100 ${
                      active
                        ? 'bg-[#FFFDF9] text-[#1E1713] border border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#463B33]'
                        : 'text-[#5B4D42] dark:text-[#C4B9AE] border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {groups.length > 0 && (
              <select
                value={groupFilterId}
                onChange={(e) => setGroupFilterId(e.target.value)}
                aria-label="Filter berdasarkan grup"
                className="min-h-[42px] px-3 rounded-xl border border-[#C5B6A2] dark:border-[#463B33] bg-[#FFFDF9] dark:bg-[#201B18] text-xs font-semibold text-[#1E1713] dark:text-[#F4F1EC] cursor-pointer"
              >
                <option value="">Semua Grup</option>
                {groups.map((g) => (
                  <option key={g.id} value={String(g.id)}>
                    Grup: {g.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2F2] border border-[#E4A5A8] text-[#9B2226] dark:bg-[#2D1719] dark:border-[#6B2C30] dark:text-[#F5A8AB] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadFiles({ offset: 0, append: false })}
            className="min-h-[40px] px-4 rounded-xl bg-[#9B2226] text-white dark:bg-[#F5A8AB] dark:text-[#2D1719] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {showInitialSkeleton ? (
        <WoodcraftLoader size="md" label="Memuat catatan file..." className="py-10" />
      ) : groupedFiles.length === 0 && !error ? (
        <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] p-8 text-center space-y-1.5">
          <p className="font-display text-base font-semibold text-[#1E1713] dark:text-[#F4F1EC]">
            Belum ada file tersimpan
          </p>
          <p className="text-xs sm:text-sm text-[#5B4D42] dark:text-[#C4B9AE]">
            {searchQuery.trim()
              ? 'Coba kata kunci lain atau bersihkan saringan pencarian.'
              : 'Unggah file pertama Anda menggunakan formulir di atas.'}
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {groupedFiles.map((group) => (
            <section
              key={group.key}
              className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] overflow-hidden shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)]"
            >
              <div className="px-4 py-2.5 sm:px-5 bg-[#FAF6EF] dark:bg-[#171311] border-b border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5B4D42] dark:text-[#C4B9AE]">
                  {group.title}
                </h2>
                <span className="font-mono text-[11px] text-[#746457] dark:text-[#B5A99D]">
                  {group.items.length}
                </span>
              </div>
              <ul className="divide-y divide-[#ECE4D8] dark:divide-[#332B25]">
                {group.items.map((fileNote) => {
                  const IconComp = getFileIcon(fileNote.mimeType);
                  const isEditing = editingId === fileNote.id;

                  return (
                    <li
                      key={fileNote.id}
                      className="px-4 py-3 sm:px-5 sm:py-3.5 hover:bg-[#FAF6EF] dark:hover:bg-[#29231F]/65 transition-colors duration-100"
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => handleSaveEdit(e, fileNote)}
                          className="flex flex-col sm:flex-row sm:items-center gap-2"
                        >
                          <input
                            type="text"
                            maxLength={140}
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className={`${INPUT_CLASS} flex-1`}
                          />
                          <VisibilityPicker
                            value={editVisibility}
                            onChange={setEditVisibility}
                            groups={groups}
                            currentGroupId={fileNote.groupId}
                            compact
                          />
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="min-h-[44px] px-3 rounded-xl border border-[#C5B6A2] dark:border-[#463B33] text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Batal</span>
                            </button>
                            <button
                              type="submit"
                              disabled={savingEditId === fileNote.id || !editTitle.trim()}
                              className="min-h-[44px] px-3.5 rounded-xl bg-[#9B5B22] text-white dark:bg-[#E2B574] dark:text-[#14110F] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Simpan</span>
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="mt-0.5 w-9 h-9 rounded-lg border border-[#DFD5C6] dark:border-[#463B33] bg-[#EFE9DF] dark:bg-[#29231F] text-[#9B5B22] dark:text-[#E2B574] flex items-center justify-center shrink-0">
                              <IconComp className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-display text-sm sm:text-[15px] font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                                {fileNote.title}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#746457] dark:text-[#B5A99D] font-mono">
                                <span className="truncate max-w-[220px]">{fileNote.originalName}</span>
                                <span>·</span>
                                <span>{formatFileSize(fileNote.sizeBytes)}</span>
                                <span>·</span>
                                <time dateTime={fileNote.createdAt}>
                                  {formatLedgerTimestamp(fileNote.createdAt)}
                                </time>
                                {fileNote.group ? (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-sans text-[10px] font-semibold bg-[#E7EFF7] text-[#284D72] border border-[#B6CBE0] dark:bg-[#192431] dark:text-[#8FB7DF] dark:border-[#2F4763]">
                                    <Users className="w-2.5 h-2.5" />
                                    <span>{fileNote.group.name}</span>
                                  </span>
                                ) : fileNote.isPrivate ? (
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
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            {fileNote.canPreview && (
                              <button
                                type="button"
                                onClick={() => handlePreview(fileNote)}
                                title="Pratinjau file"
                                aria-label={`Pratinjau ${fileNote.title}`}
                                className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center bg-[#F5EAD9]/80 hover:bg-[#ECD8BC] text-[#7A4414] border border-[#DFC4A0] dark:bg-[#2B2318] dark:hover:bg-[#3A2F1F] dark:text-[#E2B574] dark:border-[#4A3A24] cursor-pointer transition-colors duration-100"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDownload(fileNote)}
                              title="Unduh file"
                              aria-label={`Unduh ${fileNote.title}`}
                              className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center bg-[#E7EFF7] hover:bg-[#345C84] text-[#345C84] hover:text-white border border-[#C4D6E8] dark:bg-[#1A2532] dark:hover:bg-[#7AA7D4] dark:text-[#7AA7D4] dark:hover:text-[#14110F] dark:border-[#2E435A] cursor-pointer transition-colors duration-100"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            {fileNote.canManage && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(fileNote)}
                                  title="Edit"
                                  aria-label={`Edit ${fileNote.title}`}
                                  className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#5B4D42] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:bg-[#29231F] cursor-pointer transition-colors duration-100"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(fileNote)}
                                  title="Hapus"
                                  aria-label={`Hapus ${fileNote.title}`}
                                  className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg flex items-center justify-center text-[#9B2226] hover:bg-[#FDF2F2] dark:text-[#F5A8AB] dark:hover:bg-[#2D1719] cursor-pointer transition-colors duration-100"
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
                })}
              </ul>
            </section>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => loadFiles({ offset: files.length, append: true })}
                disabled={loadingMore}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFFDF9] hover:bg-[#EFE9DF] dark:bg-[#201B18] dark:hover:bg-[#29231F] border border-[#C5B6A2] dark:border-[#463B33] text-xs sm:text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] inline-flex items-center gap-2 cursor-pointer disabled:opacity-55 transition-colors duration-100"
              >
                {loadingMore ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#9B5B22] dark:text-[#E2B574]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
                )}
                <span>
                  Muat Lebih Banyak ({files.length} / {totalFiles})
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Inline Preview Modal (no backdrop-blur per GEMINI.md) */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1F140D]/75 dark:bg-[#0A0503]/85"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${previewFile.title}`}
        >
          <div
            className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 sm:px-5 border-b border-[#DFD5C6] dark:border-[#332B25] bg-[#FAF6EF] dark:bg-[#171311] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                  {previewFile.title}
                </h2>
                <p className="font-mono text-[11px] text-[#746457] dark:text-[#B5A99D] truncate">
                  {previewFile.originalName} · {formatFileSize(previewFile.sizeBytes)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload(previewFile)}
                  className="min-h-[38px] px-3 rounded-xl bg-[#E7EFF7] text-[#345C84] dark:bg-[#1A2532] dark:text-[#7AA7D4] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Unduh</span>
                </button>
                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="Tutup pratinjau"
                  className="min-w-[38px] min-h-[38px] rounded-xl text-[#5B4D42] dark:text-[#C4B9AE] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4 flex items-center justify-center bg-[#F3EEE6] dark:bg-[#14110F]">
              {previewLoading ? (
                <WoodcraftLoader size="sm" label="Memuat pratinjau..." />
              ) : previewUrl ? (
                String(previewFile.mimeType).startsWith('image/') ? (
                  <img
                    src={previewUrl}
                    alt={previewFile.title}
                    className="max-w-full max-h-[72dvh] rounded-lg object-contain"
                  />
                ) : (
                  <iframe
                    src={previewUrl}
                    title={previewFile.title}
                    className="w-full h-[72dvh] rounded-lg border border-[#DFD5C6] dark:border-[#332B25] bg-white"
                  />
                )
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
