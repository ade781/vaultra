import React, { useState, useEffect, useCallback } from 'react';
import {
  UserPlus,
  KeyRound,
  Trash2,
  Crown,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Check,
  X,
  Loader2,
} from 'lucide-react';
import PageHeader from '../layout/PageHeader';
import WoodcraftLoader from '../ui/WoodcraftLoader';
import * as api from '../../services/api';

function formatShortDate(dateString) {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return '-';
  }
}

export default function AdminUsersPanel({ currentUser, showToast }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create user form
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [submitting, setSubmitting] = useState(false);

  // Inline password reset
  const [resetTargetId, setResetTargetId] = useState(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetting, setResetting] = useState(false);

  // Inline delete confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const list = await api.getUsers();
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err?.message || 'Gagal memuat daftar pengguna');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      loadUsers();
    }
  }, [currentUser, loadUsers]);

  if (currentUser?.role !== 'admin') {
    if (!currentUser && api.getCurrentUser()?.role === 'admin') {
      return (
        <div className="space-y-5">
          <PageHeader
            title="Kelola Pengguna"
            description="Tambah akun, atur ulang kata sandi, dan kelola akses berbagi tautan privat."
          />
          <WoodcraftLoader size="md" label="Memuat daftar pengguna..." className="py-10" />
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <PageHeader
          title="Kelola Pengguna"
          description="Akses terbatas untuk administrator sistem."
        />
        <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] p-8 text-center text-sm text-[#5B4D42] dark:text-[#C4B9AE]">
          Anda memerlukan akun administrator untuk membuka halaman ini.
        </div>
      </div>
    );
  }

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      showToast?.('Username dan kata sandi wajib diisi', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const created = await api.createUserByAdmin({
        username: username.trim().toLowerCase(),
        name: name.trim() || undefined,
        password,
        role,
      });
      setUsers((prev) => [...prev, created]);
      setUsername('');
      setName('');
      setPassword('');
      setRole('user');
      showToast?.(`Akun @${created.username} berhasil dibuat`, 'success');
    } catch (err) {
      showToast?.(err?.message || 'Gagal membuat pengguna baru', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (id) => {
    if (!resetPasswordValue || resetPasswordValue.length < 6) {
      showToast?.('Kata sandi baru minimal 6 karakter', 'error');
      return;
    }
    try {
      setResetting(true);
      const res = await api.resetUserPasswordByAdmin(id, resetPasswordValue);
      setResetTargetId(null);
      setResetPasswordValue('');
      showToast?.(res?.message || 'Kata sandi diperbarui', 'success');
    } catch (err) {
      showToast?.(err?.message || 'Gagal memperbarui kata sandi', 'error');
    } finally {
      setResetting(false);
    }
  };

  const handleDeleteUser = async (id) => {
    try {
      setDeletingId(id);
      const res = await api.deleteUserByAdmin(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setConfirmDeleteId(null);
      showToast?.(res?.message || 'Pengguna dihapus', 'success');
    } catch (err) {
      showToast?.(err?.message || 'Gagal menghapus pengguna', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF9] dark:bg-[#14110F] border border-[#C5B6A2] dark:border-[#463B33] text-sm text-[#1E1713] dark:text-[#F4F1EC] placeholder-[#746457] dark:placeholder-[#968B81] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574] focus:border-[#9B5B22] dark:focus:border-[#E2B574] transition-colors duration-100';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kelola Pengguna"
        description="Tambah akun, atur ulang kata sandi, dan kelola akses berbagi tautan privat."
        count={users.length}
        countLabel="Pengguna Terdaftar"
        isRefreshing={loading && users.length > 0}
      />

      {/* Add New User Form */}
      <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] p-4 sm:p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5B4D42] dark:text-[#C4B9AE] mb-3 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#9B5B22] dark:text-[#E2B574]" />
          <span>Tambah Pengguna Baru</span>
        </h2>

        <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            aria-label="Username baru"
            placeholder="username (huruf kecil)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            className={`${inputClass} font-mono`}
          />
          <input
            type="text"
            aria-label="Nama lengkap"
            placeholder="Nama tampilan (opsional)"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
          <input
            type="password"
            aria-label="Kata sandi awal"
            placeholder="Kata sandi (min. 6)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          <select
            aria-label="Peran akun"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className={`${inputClass} cursor-pointer`}
          >
            <option value="user">Pengguna Biasa</option>
            <option value="admin">Administrator</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] border border-[#844B1A]/60 dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] dark:border-[#F2D5A3]/70 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B5B22] dark:focus-visible:ring-[#E2B574]"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>Tambah</span>
          </button>
        </form>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-xs sm:text-sm text-[#9B2226] dark:text-[#F5A8AB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadUsers}
            className="min-h-[40px] px-3 rounded-xl bg-[#9B2226] hover:bg-[#7E1B1E] text-white dark:bg-[#F5A8AB] dark:hover:bg-[#F9C6C8] dark:text-[#2D1719] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-100"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat Ulang</span>
          </button>
        </div>
      )}

      {/* Hairline Ledger List */}
      <section className="rounded-2xl bg-[#FFFDF9] dark:bg-[#201B18] border border-[#DFD5C6] dark:border-[#332B25] shadow-[0_2px_10px_-3px_rgba(31,20,13,0.06)] dark:shadow-[inset_0_1px_0_rgba(242,212,166,0.12),0_14px_30px_-10px_rgba(0,0,0,0.75)] overflow-hidden">
        <div className="px-4 py-2.5 sm:px-5 bg-[#FAF6EF] dark:bg-[#171311] border-b border-[#DFD5C6] dark:border-[#332B25] flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5B4D42] dark:text-[#C4B9AE]">
            Daftar Akun Aktif
          </h2>
          <button
            type="button"
            onClick={loadUsers}
            className="min-w-[36px] min-h-[36px] rounded-lg text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
            title="Segarkan daftar"
            aria-label="Segarkan daftar pengguna"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {loading && users.length === 0 ? (
          <WoodcraftLoader size="md" label="Memuat daftar pengguna..." className="py-10" />
        ) : (
          <ul className="divide-y divide-[#ECE4D8] dark:divide-[#332B25]">
          {users.map((u) => {
            const isSelf = u.id === currentUser.id;
            const isAdminRole = u.role === 'admin';
            const isResettingThis = resetTargetId === u.id;
            const isConfirmingDelete = confirmDeleteId === u.id;

            return (
              <li key={u.id} className="px-4 py-3.5 sm:px-5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0 border ${
                        isAdminRole
                          ? 'bg-[#9B5B22] text-[#FFFFFF] border-[#844B1A] dark:bg-[#2B2318] dark:text-[#E2B574] dark:border-[#4A3A24]'
                          : 'bg-[#EFE9DF] text-[#1E1713] border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#F4F1EC] dark:border-[#463B33]'
                      }`}
                    >
                      {u.username ? u.username.slice(0, 2) : 'US'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-[#1E1713] dark:text-[#F4F1EC] truncate">
                          {u.name || u.username}
                        </span>
                        {isAdminRole ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F5EAD9] text-[#7A4414] border border-[#DFC4A0] dark:bg-[#2B2318] dark:text-[#E2B574] dark:border-[#4A3A24] text-[10px] font-bold uppercase">
                            <Crown className="w-3 h-3" />
                            Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EFE9DF] text-[#5B4D42] border border-[#DFD5C6] dark:bg-[#29231F] dark:text-[#C4B9AE] dark:border-[#463B33] text-[10px] font-semibold uppercase">
                            <ShieldCheck className="w-3 h-3" />
                            User
                          </span>
                        )}
                        {isSelf && (
                          <span className="text-[11px] font-mono text-[#746457] dark:text-[#968B81]">
                            (Anda)
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-[#746457] dark:text-[#968B81] flex items-center gap-2 mt-0.5">
                        <span>@{u.username}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(u.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(null);
                        setResetTargetId(isResettingThis ? null : u.id);
                        setResetPasswordValue('');
                      }}
                      className="min-h-[40px] px-3 rounded-lg border border-[#C5B6A2] dark:border-[#463B33] text-xs font-semibold text-[#5B4D42] hover:text-[#1E1713] hover:bg-[#EFE9DF] dark:text-[#C4B9AE] dark:hover:text-[#F4F1EC] dark:hover:bg-[#29231F] inline-flex items-center gap-1.5 cursor-pointer transition-colors duration-100"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#9B5B22] dark:text-[#E2B574]" />
                      <span>Reset Sandi</span>
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => {
                          setResetTargetId(null);
                          setConfirmDeleteId(isConfirmingDelete ? null : u.id);
                        }}
                        className="min-w-[40px] min-h-[40px] rounded-lg text-[#9B2226] hover:bg-[#FDF2F2] dark:text-[#F5A8AB] dark:hover:bg-[#2D1719] inline-flex items-center justify-center cursor-pointer transition-colors duration-100"
                        title={`Hapus @${u.username}`}
                        aria-label={`Hapus @${u.username}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isResettingThis && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-xl bg-[#F3ECE2]/90 dark:bg-[#171311] border border-[#DFD5C6] dark:border-[#332B25]">
                    <input
                      type="password"
                      aria-label={`Kata sandi baru untuk @${u.username}`}
                      placeholder="Masukkan kata sandi baru (min. 6 karakter)"
                      value={resetPasswordValue}
                      onChange={(e) => setResetPasswordValue(e.target.value)}
                      className={`${inputClass} flex-1`}
                    />
                    <div className="flex items-center gap-1.5 justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTargetId(null);
                          setResetPasswordValue('');
                        }}
                        className="min-h-[40px] px-3 rounded-lg border border-[#C5B6A2] dark:border-[#463B33] text-xs font-semibold text-[#5B4D42] dark:text-[#C4B9AE] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] inline-flex items-center gap-1 cursor-pointer transition-colors duration-100"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Batal</span>
                      </button>
                      <button
                        type="button"
                        disabled={resetting}
                        onClick={() => handleResetPassword(u.id)}
                        className="min-h-[40px] px-3.5 rounded-lg bg-[#9B5B22] hover:bg-[#844B1A] text-[#FFFFFF] dark:bg-[#E2B574] dark:hover:bg-[#ECC68E] dark:text-[#14110F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors duration-100"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Simpan</span>
                      </button>
                    </div>
                  </div>
                )}

                {isConfirmingDelete && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FDF2F2] dark:bg-[#2D1719] border border-[#E4A5A8] dark:border-[#6B2C30] text-xs">
                    <span className="font-semibold text-[#9B2226] dark:text-[#F5A8AB]">
                      Hapus akun <code className="font-mono">@{u.username}</code> secara permanen?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] px-3 rounded-lg bg-[#FFFDF9] dark:bg-[#201B18] border border-[#C5B6A2] dark:border-[#463B33] text-[#1E1713] dark:text-[#F4F1EC] hover:bg-[#EFE9DF] dark:hover:bg-[#29231F] font-semibold cursor-pointer transition-colors duration-100"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === u.id}
                        onClick={() => handleDeleteUser(u.id)}
                        className="min-h-[38px] px-3.5 rounded-lg bg-[#9B2226] hover:bg-[#7E1B1E] text-white font-semibold cursor-pointer disabled:opacity-50 transition-colors duration-100"
                      >
                        {deletingId === u.id ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
          </ul>
        )}
      </section>
    </div>
  );
}
