import React, { useState, useRef, useEffect } from 'react';
import { Lock, User, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import * as api from '../../services/api';

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;

export default function RegisterForm({
  usernameRef,
  loading,
  setLoading,
  inputClass,
  labelClass,
  onClearError,
  onError,
  onInspectChange,
  onLoginSuccess,
}) {
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [invalidField, setInvalidField] = useState('');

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

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser) {
      return fail('Username wajib diisi.', 'reg-username', usernameRef);
    }
    if (cleanUser.length < 3 || cleanUser.length > 30) {
      return fail('Username harus terdiri dari 3 hingga 30 karakter.', 'reg-username', usernameRef);
    }
    if (!USERNAME_PATTERN.test(cleanUser)) {
      return fail(
        'Username hanya boleh berisi huruf kecil, angka, titik (.), garis bawah (_), atau tanda hubung (-).',
        'reg-username',
        usernameRef
      );
    }
    if (cleanUser === 'admin') {
      return fail('Username "admin" dicadangkan oleh sistem. Gunakan username lain.', 'reg-username', usernameRef);
    }
    if (!password || password.length < 6) {
      return fail('Kata sandi minimal 6 karakter.', 'reg-password', passwordRef);
    }
    if (password !== confirmPassword) {
      return fail('Konfirmasi kata sandi tidak cocok.', 'reg-confirm', confirmRef);
    }

    try {
      setLoading(true);
      const res = await api.register({
        username: cleanUser,
        name: name.trim() || undefined,
        password,
      });
      onLoginSuccess?.(res.user, { isNewUser: true });
    } catch (err) {
      onError?.(err.message || 'Gagal mendaftar. Coba lagi beberapa saat.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="reg-username" className={labelClass}>
            Username <span className="text-[#E2B574]">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#E2B574]">
              <User className="w-4 h-4" />
            </div>
            <input
              id="reg-username"
              ref={usernameRef}
              type="text"
              required
              aria-invalid={invalidField === 'reg-username'}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (invalidField === 'reg-username') setInvalidField('');
              }}
              placeholder="contoh: budi.s"
              className={`${inputClass} pl-9 pr-3 font-mono`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-name" className={labelClass}>
            Nama tampilan
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Opsional"
            className={`${inputClass} px-3.5`}
          />
        </div>
      </div>

      <div>
        <label htmlFor="reg-password" className={labelClass}>
          Kata sandi <span className="text-[#E2B574]">*</span>{' '}
          <span className="text-[#E2B574] text-xs">(min. 6 karakter)</span>
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
            <Lock className="w-4 h-4" />
          </div>
          <input
            id="reg-password"
            ref={passwordRef}
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            aria-invalid={invalidField === 'reg-password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (invalidField === 'reg-password') setInvalidField('');
            }}
            placeholder="Buat kata sandi"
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
        <label htmlFor="reg-confirm" className={labelClass}>
          Konfirmasi kata sandi <span className="text-[#E2B574]">*</span>
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
            <Lock className="w-4 h-4" />
          </div>
          <input
            id="reg-confirm"
            ref={confirmRef}
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            aria-invalid={invalidField === 'reg-confirm'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (invalidField === 'reg-confirm') setInvalidField('');
            }}
            placeholder="Ulangi kata sandi"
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
        {confirmPassword.length > 0 && (
          <div className="flex items-center gap-1.5 mt-1.5 text-xs">
            {password === confirmPassword && password.length >= 6 ? (
              <span className="flex items-center gap-1.5 text-[#9EE0B6] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Kata sandi cocok</span>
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
        className="w-full min-h-[44px] py-3 px-4 mt-1 rounded-xl text-sm font-bold text-[#1F140D] bg-[#E2B574] hover:bg-[#EBC48A] border border-[#F3DEC0] shadow-md hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF4EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#26180F] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2 touch-manipulation"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-[#1F140D] border-t-transparent rounded-full animate-spin" />
            <span>Membuat Akun...</span>
          </>
        ) : (
          <span>Daftar &amp; Masuk</span>
        )}
      </button>
    </form>
  );
}
