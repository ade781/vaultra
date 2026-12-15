import React, { useState, useRef, useEffect } from 'react';
import { Lock, User, Eye, EyeOff } from 'lucide-react';
import * as api from '../../services/api';

export default function LoginForm({
  usernameRef,
  loading,
  setLoading,
  inputClass,
  labelClass,
  onClearError,
  onError,
  onInspectChange,
  onRequireAdminSetup,
  onLoginSuccess,
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [invalidField, setInvalidField] = useState('');
  const passwordRef = useRef(null);

  useEffect(() => {
    onInspectChange?.(showPassword);
    return () => onInspectChange?.(false);
  }, [showPassword, onInspectChange]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    onClearError?.();
    setInvalidField('');

    if (!username.trim()) {
      setInvalidField('login-username');
      onError?.('Username wajib diisi.');
      usernameRef?.current?.focus();
      return;
    }
    if (!password) {
      setInvalidField('login-password');
      onError?.('Kata sandi wajib diisi.');
      passwordRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      const res = await api.login({ username: username.trim(), password });

      if (res.user?.isInitial && res.user?.role === 'admin') {
        onRequireAdminSetup?.();
        return;
      }

      onLoginSuccess?.(res.user);
    } catch (err) {
      onError?.(err.message || 'Gagal masuk. Periksa kembali username dan kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
      <div>
        <label htmlFor="login-username" className={labelClass}>
          Username
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
            <User className="w-4 h-4" />
          </div>
          <input
            id="login-username"
            ref={usernameRef}
            type="text"
            required
            aria-invalid={invalidField === 'login-username'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            autoComplete="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (invalidField === 'login-username') setInvalidField('');
            }}
            placeholder="Masukkan username"
            className={`${inputClass} pl-10 pr-4 font-mono`}
          />
        </div>
      </div>

      <div>
        <label htmlFor="login-password" className={labelClass}>
          Kata sandi
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
            <Lock className="w-4 h-4" />
          </div>
          <input
            id="login-password"
            ref={passwordRef}
            type={showPassword ? 'text' : 'password'}
            required
            aria-invalid={invalidField === 'login-password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (invalidField === 'login-password') setInvalidField('');
            }}
            placeholder="Masukkan kata sandi"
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

      <button
        type="submit"
        disabled={loading}
        className="w-full min-h-[44px] py-3 px-4 mt-1 rounded-xl text-sm font-bold text-[#1F140D] bg-[#E2B574] hover:bg-[#EBC48A] border border-[#F3DEC0] shadow-md hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF4EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#26180F] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2 touch-manipulation"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-[#1F140D] border-t-transparent rounded-full animate-spin" />
            <span>Memproses Masuk...</span>
          </>
        ) : (
          <span>Masuk</span>
        )}
      </button>
    </form>
  );
}
