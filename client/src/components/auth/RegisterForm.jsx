import React from 'react';
import { Lock, User, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';

export default function RegisterForm({
  username,
  onUsernameChange,
  name,
  onNameChange,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  showPassword,
  onToggleShowPassword,
  usernameRef,
  passwordRef,
  confirmRef,
  invalidField,
  loading,
  inputClass,
  labelClass,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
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
              onChange={(e) => onUsernameChange(e.target.value)}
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
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Opsional"
            className={`${inputClass} px-3.5`}
          />
        </div>
      </div>

      <div>
        <label htmlFor="reg-password" className={labelClass}>
          Kata sandi <span className="text-[#E2B574] text-xs">(min. 6 karakter)</span>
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
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Buat kata sandi"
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

      <div>
        <label htmlFor="reg-confirm" className={labelClass}>
          Konfirmasi kata sandi <span className="text-[#E2B574]">*</span>
        </label>
        <input
          id="reg-confirm"
          ref={confirmRef}
          type={showPassword ? 'text' : 'password'}
          required
          minLength={6}
          aria-invalid={invalidField === 'reg-confirm'}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => onConfirmPasswordChange(e.target.value)}
          placeholder="Ulangi kata sandi"
          className={`${inputClass} px-3.5`}
        />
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
