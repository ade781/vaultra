import React from 'react';
import { Lock, User, Eye, EyeOff } from 'lucide-react';

export default function LoginForm({
  username,
  onUsernameChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  usernameRef,
  passwordRef,
  invalidField,
  loading,
  inputClass,
  labelClass,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3.5">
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
            onChange={(e) => onUsernameChange(e.target.value)}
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
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Masukkan kata sandi"
            className={`${inputClass} pl-10 pr-12`}
          />
          <button
            type="button"
            onClick={onToggleShowPassword}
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
