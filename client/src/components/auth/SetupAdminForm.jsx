import React, { useState, useRef, useEffect } from 'react';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  UserPlus,
} from 'lucide-react';
import VaultraLogo from '../ui/VaultraLogo';
import * as api from '../../services/api';

export default function SetupAdminForm({
  loading,
  setLoading,
  inputClass,
  labelClass,
  onClearError,
  onError,
  onInspectChange,
  onLoginSuccess,
  onCancel,
}) {
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminConfirmPassword, setNewAdminConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [invalidField, setInvalidField] = useState('');

  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  useEffect(() => {
    onInspectChange?.(showPassword);
    return () => onInspectChange?.(false);
  }, [showPassword, onInspectChange]);

  const fail = (message, field, targetRef) => {
    setInvalidField(field);
    onError?.(message);
    targetRef?.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onClearError?.();
    setInvalidField('');

    if (!newAdminUsername.trim()) {
      return fail('Username admin baru wajib diisi.', 'setup-admin-username', usernameRef);
    }
    if (newAdminUsername.trim().toLowerCase() === 'admin') {
      return fail(
        'Gunakan username selain "admin" untuk akun administrator permanen Anda.',
        'setup-admin-username',
        usernameRef
      );
    }
    if (!newAdminPassword || newAdminPassword.length < 6) {
      return fail('Kata sandi admin baru minimal 6 karakter.', 'setup-admin-password', passwordRef);
    }
    if (newAdminPassword !== newAdminConfirmPassword) {
      return fail('Konfirmasi kata sandi tidak cocok.', 'setup-admin-confirm', confirmRef);
    }

    try {
      setLoading(true);
      const res = await api.replaceInitialAdmin({
        newUsername: newAdminUsername.trim(),
        newName: newAdminName.trim() || 'Administrator',
        newPassword: newAdminPassword,
      });
      onLoginSuccess?.(res.user);
    } catch (err) {
      onError?.(err.message || 'Gagal membuat akun admin baru.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10">
      <div className="flex items-start gap-2.5 p-3 mb-4 rounded-xl bg-[#26180F] border border-[#E2B574]/55 text-[#F3DEC0] text-xs">
        <ShieldAlert className="w-5 h-5 shrink-0 text-[#E2B574] mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-semibold text-[#FAF4EA] block mb-0.5">
            Akun Seed Admin Sementara Aktif
          </span>
          Buat akun Admin baru Anda. Akun sementara (
          <code className="text-[#E2B574] font-mono">admin</code>) akan dihapus otomatis setelah akun baru disimpan.
        </div>
      </div>

      <div className="text-center mb-4">
        <div className="flex justify-center mb-2.5">
          <VaultraLogo variant="icon" size={42} />
        </div>
        <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#FAF4EA] flex items-center justify-center gap-2 min-w-0 break-words">
          <UserPlus className="w-5 h-5 text-[#E2B574] shrink-0" />
          <span>Daftarkan Admin Baru</span>
        </h1>
        <p className="text-xs text-[#F3DEC0] mt-1">
          Pengalihan akun administrator permanen sistem
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div>
          <label htmlFor="setup-admin-username" className={labelClass}>
            Username admin baru <span className="text-[#E2B574]">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
              <User className="w-4 h-4" />
            </div>
            <input
              id="setup-admin-username"
              ref={usernameRef}
              type="text"
              required
              aria-invalid={invalidField === 'setup-admin-username'}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              autoComplete="username"
              value={newAdminUsername}
              onChange={(e) => {
                setNewAdminUsername(e.target.value);
                if (invalidField === 'setup-admin-username') setInvalidField('');
              }}
              placeholder="Contoh: ade7 atau superadmin"
              className={`${inputClass} pl-10 pr-3.5 font-mono`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="setup-admin-name" className={labelClass}>
            Nama lengkap admin
          </label>
          <input
            id="setup-admin-name"
            type="text"
            autoComplete="name"
            value={newAdminName}
            onChange={(e) => setNewAdminName(e.target.value)}
            placeholder="Contoh: Ade Pratama"
            className={`${inputClass} px-3.5`}
          />
        </div>

        <div>
          <label htmlFor="setup-admin-password" className={labelClass}>
            Kata sandi baru <span className="text-[#E2B574] text-xs">(min. 6 karakter)</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
              <Lock className="w-4 h-4" />
            </div>
            <input
              id="setup-admin-password"
              ref={passwordRef}
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              aria-invalid={invalidField === 'setup-admin-password'}
              autoComplete="new-password"
              value={newAdminPassword}
              onChange={(e) => {
                setNewAdminPassword(e.target.value);
                if (invalidField === 'setup-admin-password') setInvalidField('');
              }}
              placeholder="Kata sandi baru"
              className={`${inputClass} pl-10 pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
              className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-[#F3DEC0] hover:text-[#FAF4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] rounded-r-xl cursor-pointer touch-manipulation"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="setup-admin-confirm" className={labelClass}>
            Konfirmasi kata sandi <span className="text-[#E2B574]">*</span>
          </label>
          <input
            id="setup-admin-confirm"
            ref={confirmRef}
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            aria-invalid={invalidField === 'setup-admin-confirm'}
            autoComplete="new-password"
            value={newAdminConfirmPassword}
            onChange={(e) => {
              setNewAdminConfirmPassword(e.target.value);
              if (invalidField === 'setup-admin-confirm') setInvalidField('');
            }}
            placeholder="Ulangi kata sandi baru"
            className={`${inputClass} px-3.5`}
          />
          {newAdminConfirmPassword.length > 0 && (
            <div className="flex items-center gap-1.5 mt-1.5 text-xs">
              {newAdminPassword === newAdminConfirmPassword && newAdminPassword.length >= 6 ? (
                <span className="flex items-center gap-1.5 text-[#9EE0B6] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Kata sandi cocok dan memenuhi syarat</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-[#F3DEC0] font-medium">
                  <AlertCircle className="w-3.5 h-3.5 text-[#E2B574] shrink-0" />
                  <span>Kata sandi belum cocok</span>
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px] py-3 px-4 mt-2 rounded-xl text-xs sm:text-sm font-bold text-[#1F140D] bg-[#E2B574] hover:bg-[#EBC48A] border border-[#F3DEC0] shadow-md hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF4EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#26180F] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2 touch-manipulation"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-[#1F140D] border-t-transparent rounded-full animate-spin" />
              <span>Menyimpan Admin Baru...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />
              <span>Simpan Admin &amp; Hapus Akun Seed</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-[background-color,border-color] duration-150 cursor-pointer text-center touch-manipulation"
        >
          Batal &amp; Keluar Sesi
        </button>
      </form>
    </div>
  );
}
