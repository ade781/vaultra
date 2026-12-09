import React, { useState, startTransition, useId, useRef, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldAlert,
  CheckCircle2,
  UserPlus,
  LogIn,
} from 'lucide-react';
import VaultraLogo from './VaultraLogo';
import AtelierLamp from './AtelierLamp';
import * as api from '../services/api';
import { WOOD_MEDIA } from '../utils/woodTextures';

const USERNAME_PATTERN = /^[a-z0-9._-]+$/;

export default function LoginPage({ onBack, onLoginSuccess, initialAdminUser = null }) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const ade7GoldId = `ade7Gold_${safeId}`;
  const ade7LineId = `ade7Line_${safeId}`;

  const loginUsernameRef = useRef(null);
  const loginPasswordRef = useRef(null);
  const registerUsernameRef = useRef(null);
  const registerPasswordRef = useRef(null);
  const registerConfirmRef = useRef(null);
  const setupAdminUsernameRef = useRef(null);
  const setupAdminPasswordRef = useRef(null);
  const setupAdminConfirmRef = useRef(null);

  const isInitialAdminSession = Boolean(
    initialAdminUser?.isInitial && initialAdminUser?.role === 'admin'
  );

  // Auth Mode: 'login' | 'register'
  const [authMode, setAuthMode] = useState('login');

  // Interactive Lamp State (Starts OFF unless resuming an initial-admin setup session)
  const [isLampOn, setIsLampOn] = useState(isInitialAdminSession);

  // Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register Form State
  const [regUsername, setRegUsername] = useState('');
  const [regName, setRegName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Setup New Admin State (triggered when logging in with temporary seed admin)
  const [isSetupAdminStep, setIsSetupAdminStep] = useState(isInitialAdminSession);
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminConfirmPassword, setNewAdminConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Shared Submit & Error State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState('');

  // Responsive viewport detection for mobile pendant cord length
  const [isMobileViewport, setIsMobileViewport] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Sync if initialAdminUser arrives asynchronously from getMe()
  useEffect(() => {
    if (isInitialAdminSession) {
      setIsLampOn(true);
      setIsSetupAdminStep(true);
    }
  }, [isInitialAdminSession]);

  // Autofocus primary input after lamp ignition & card pop-up complete (or auth tab switches)
  useEffect(() => {
    if (!isLampOn || isSetupAdminStep) return;
    const timer = setTimeout(() => {
      if (authMode === 'register') {
        registerUsernameRef.current?.focus({ preventScroll: true });
      } else {
        loginUsernameRef.current?.focus({ preventScroll: true });
      }
    }, 540);
    return () => clearTimeout(timer);
  }, [isLampOn, isSetupAdminStep, authMode]);

  const toggleLamp = useCallback(() => {
    startTransition(() => {
      setIsLampOn((prev) => !prev);
    });
  }, []);

  const handleSwitchMode = (nextMode) => {
    if (nextMode === authMode || loading) return;
    setAuthMode(nextMode);
    setError('');
    setInvalidField('');
  };

  // 1. Login Submit Handler
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInvalidField('');

    if (!username.trim()) {
      setError('Username wajib diisi.');
      setInvalidField('login-username');
      loginUsernameRef.current?.focus();
      return;
    }
    if (!password) {
      setError('Kata sandi wajib diisi.');
      setInvalidField('login-password');
      loginPasswordRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      const res = await api.login({
        username: username.trim(),
        password,
      });

      if (res.user?.isInitial && res.user?.role === 'admin') {
        startTransition(() => {
          setIsSetupAdminStep(true);
        });
        setError('');
        setInvalidField('');
        return;
      }

      if (onLoginSuccess) {
        onLoginSuccess(res.user);
      }
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa kembali username dan kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Register Submit Handler
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInvalidField('');

    const cleanUser = regUsername.trim().toLowerCase();
    if (!cleanUser) {
      setError('Username wajib diisi.');
      setInvalidField('reg-username');
      registerUsernameRef.current?.focus();
      return;
    }
    if (cleanUser.length < 3 || cleanUser.length > 30) {
      setError('Username harus terdiri dari 3 hingga 30 karakter.');
      setInvalidField('reg-username');
      registerUsernameRef.current?.focus();
      return;
    }
    if (!USERNAME_PATTERN.test(cleanUser)) {
      setError('Username hanya boleh berisi huruf kecil, angka, titik (.), garis bawah (_), atau tanda hubung (-).');
      setInvalidField('reg-username');
      registerUsernameRef.current?.focus();
      return;
    }
    if (cleanUser === 'admin') {
      setError('Username "admin" dicadangkan oleh sistem. Gunakan username lain.');
      setInvalidField('reg-username');
      registerUsernameRef.current?.focus();
      return;
    }
    if (!regPassword || regPassword.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      setInvalidField('reg-password');
      registerPasswordRef.current?.focus();
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      setInvalidField('reg-confirm');
      registerConfirmRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      const res = await api.register({
        username: cleanUser,
        name: regName.trim() || undefined,
        password: regPassword,
      });

      if (onLoginSuccess) {
        onLoginSuccess(res.user, { isNewUser: true });
      }
    } catch (err) {
      setError(err.message || 'Gagal mendaftar. Coba lagi beberapa saat.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Setup New Permanent Admin Handler
  const handleSetupAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInvalidField('');

    if (!newAdminUsername.trim()) {
      setError('Username admin baru wajib diisi.');
      setInvalidField('setup-admin-username');
      setupAdminUsernameRef.current?.focus();
      return;
    }
    if (newAdminUsername.trim().toLowerCase() === 'admin') {
      setError('Gunakan username selain "admin" untuk akun administrator permanen Anda.');
      setInvalidField('setup-admin-username');
      setupAdminUsernameRef.current?.focus();
      return;
    }
    if (!newAdminPassword || newAdminPassword.length < 6) {
      setError('Kata sandi admin baru minimal 6 karakter.');
      setInvalidField('setup-admin-password');
      setupAdminPasswordRef.current?.focus();
      return;
    }
    if (newAdminPassword !== newAdminConfirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      setInvalidField('setup-admin-confirm');
      setupAdminConfirmRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      const res = await api.replaceInitialAdmin({
        newUsername: newAdminUsername.trim(),
        newName: newAdminName.trim() || 'Administrator',
        newPassword: newAdminPassword,
      });

      if (onLoginSuccess) {
        onLoginSuccess(res.user);
      }
    } catch (err) {
      setError(err.message || 'Gagal membuat akun admin baru.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSetupAdmin = () => {
    api.logout();
    startTransition(() => {
      setIsSetupAdminStep(false);
      setUsername('');
      setPassword('');
      setNewAdminUsername('');
      setNewAdminName('');
      setNewAdminPassword('');
      setNewAdminConfirmPassword('');
      setError('');
      setInvalidField('');
    });
  };

  const inputClass =
    'w-full min-h-[44px] py-2.5 rounded-xl bg-[#160E09] border border-[#8E7458] text-sm text-[#FAF4EA] placeholder-[#B8A38C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus:border-[#E2B574] aria-[invalid=true]:border-[#E4787B] aria-[invalid=true]:focus-visible:ring-[#E4787B] transition-colors duration-100';

  const labelClass = 'block text-[13px] font-medium text-[#F3DEC0] mb-1.5';

  return (
    <main className="min-h-[100dvh] w-full flex items-start md:items-center justify-center pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] px-4 sm:px-6 md:p-8 bg-[#120A06] relative overflow-x-clip">
      {/* Always-accessible Back to Dashboard button (works even when lamp is OFF) */}
      {onBack && !isSetupAdminStep && (
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-3 sm:top-5 sm:left-5 z-30 min-h-[44px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold text-[#F3DEC0] hover:text-[#FAF4EA] bg-[#1D120B]/88 hover:bg-[#2E1D12] backdrop-blur-xs shadow-sm border border-[#8E7458]/55 hover:border-[#E2B574]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-[background-color,border-color,color] duration-150 cursor-pointer touch-manipulation"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#E2B574] shrink-0" />
          <span>Beranda</span>
        </button>
      )}

      {/* 1. Clean Smoked-Walnut WebP Backdrop (Pure opacity transition, zero heavy blur) */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none z-0 transition-opacity duration-500 ${
          isLampOn ? 'opacity-45' : 'opacity-10'
        }`}
        style={{
          backgroundImage: `url(${WOOD_MEDIA.smoked})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* 2. Purposeful Warm Room Gradient Scrim */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16, 9, 5, 0.78) 0%, rgba(28, 16, 9, 0.48) 50%, rgba(12, 7, 4, 0.88) 100%)',
        }}
      />

      {/* 3. Dim Room Layer when Lamp is OFF */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none z-0 bg-[#0A0503] transition-opacity duration-500 ${
          isLampOn ? 'opacity-0' : 'opacity-80'
        }`}
      />

      {/* Main Stage: Sculptural Atelier Lamp on Left (Desktop) / Static Top Pendant (Mobile) */}
      <div className="w-full max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-start md:justify-center gap-5 sm:gap-6 md:gap-8 lg:gap-14 relative z-10">
        {/* LEFT / TOP: Redesigned Sculptural Atelier Lamp (100% static position on mobile) */}
        <AtelierLamp
          isLampOn={isLampOn}
          onToggle={toggleLamp}
          isMobileViewport={isMobileViewport}
        />

        {/* RIGHT / BOTTOM: Woodcraft Auth Cabinet Stage (Collapsed on mobile when OFF to prevent blank scroll void) */}
        <div
          className={`relative w-full max-w-[440px] ${
            isLampOn
              ? ''
              : 'max-h-24 overflow-hidden md:max-h-none md:overflow-visible'
          }`}
        >
          {/* Quiet Mobile OFF-State Cue centered cleanly beneath the static pendant */}
          <div
            aria-hidden={isLampOn}
            className={`md:hidden absolute top-6 inset-x-0 px-4 text-center transition-opacity duration-300 select-none ${
              isLampOn ? 'opacity-0 pointer-events-none' : 'opacity-100 vaultra-cord-hint'
            }`}
          >
            <p className="text-xs font-medium text-[#E2B574]/95 leading-relaxed">
              Tarik tali kuningan atau ketuk kap lampu di atas untuk menyalakan
            </p>
          </div>

          <section
            aria-label="Autentikasi akun Vaultra"
            aria-hidden={!isLampOn}
            inert={!isLampOn}
            className={`w-full rounded-3xl p-4 sm:p-7 relative overflow-hidden border will-change-[transform,opacity] ${
              isLampOn
                ? 'vaultra-card-popup pointer-events-auto border-[#E2B574]/60 shadow-[0_24px_56px_-12px_rgba(0,0,0,0.85)]'
                : 'transition-[opacity,transform] duration-200 ease-in opacity-0 translate-y-2 scale-[0.96] pointer-events-none border-[#472D1C] shadow-none'
            }`}
          style={{
            backgroundImage: `linear-gradient(150deg, rgba(38, 24, 15, 0.92) 0%, rgba(20, 12, 7, 0.97) 100%), url(${WOOD_MEDIA.oak})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Subtle Directional Warm Sheen from Lamp Side */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${
              isLampOn ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(ellipse 65% 80% at 0% 35%, rgba(226, 181, 116, 0.14) 0%, rgba(226, 181, 116, 0.04) 45%, transparent 78%)',
            }}
          />

          {/* Top Woodcraft Atelier Moulding Strip */}
          <div
            aria-hidden="true"
            className="absolute top-0 left-0 right-0 h-2 border-b border-[#E2B574]/35"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(38, 24, 15, 0.55), rgba(20, 12, 7, 0.72)), url(${WOOD_MEDIA.atelierBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />

          {/* Inner Brass Inlay Frame */}
          <div
            aria-hidden="true"
            className="absolute inset-2.5 border border-[#E2B574]/20 rounded-2xl pointer-events-none"
          />

          {/* Error Notice */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 mb-4 rounded-xl bg-[#3A1416] border border-[#C95C60] text-[#FDF2F2] text-xs font-medium relative z-10"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-[#F4A5A8] mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* CONDITION 1: SETUP NEW PERMANENT ADMIN */}
          {isSetupAdminStep ? (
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

              <form onSubmit={handleSetupAdminSubmit} noValidate className="space-y-3">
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
                      ref={setupAdminUsernameRef}
                      type="text"
                      required
                      aria-invalid={invalidField === 'setup-admin-username'}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck="false"
                      autoComplete="username"
                      value={newAdminUsername}
                      onChange={(e) => setNewAdminUsername(e.target.value)}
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
                      ref={setupAdminPasswordRef}
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      aria-invalid={invalidField === 'setup-admin-password'}
                      autoComplete="new-password"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      placeholder="Kata sandi baru"
                      className={`${inputClass} pl-10 pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-pressed={showNewPassword}
                      aria-label={showNewPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                      className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-[#F3DEC0] hover:text-[#FAF4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] rounded-r-xl cursor-pointer touch-manipulation"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="setup-admin-confirm" className={labelClass}>
                    Konfirmasi kata sandi <span className="text-[#E2B574]">*</span>
                  </label>
                  <input
                    id="setup-admin-confirm"
                    ref={setupAdminConfirmRef}
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    aria-invalid={invalidField === 'setup-admin-confirm'}
                    autoComplete="new-password"
                    value={newAdminConfirmPassword}
                    onChange={(e) => setNewAdminConfirmPassword(e.target.value)}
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
                  onClick={handleCancelSetupAdmin}
                  disabled={loading}
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-[background-color,border-color] duration-150 cursor-pointer text-center touch-manipulation"
                >
                  Batal &amp; Keluar Sesi
                </button>
              </form>
            </div>
          ) : (
            /* CONDITION 2: LOGIN & REGISTER TABBED CABINET */
            <div className="relative z-10">
              {/* Header */}
              <div className="text-center mb-3.5 sm:mb-4 pt-1">
                <div className="flex justify-center mb-2">
                  <VaultraLogo variant="icon" size={isMobileViewport ? 38 : 46} />
                </div>
                <h1 className="font-display text-xl sm:text-[26px] font-semibold tracking-tight text-[#FAF4EA] min-w-0 break-words leading-tight">
                  {authMode === 'register' ? 'Buat Akun Brankas' : 'Masuk ke Brankas'}
                </h1>
                <p className="text-xs sm:text-[13px] text-[#F3DEC0]/90 mt-1">
                  {authMode === 'register'
                    ? 'Simpan tautan privat dan bagikan akses dengan aman'
                    : 'Akses kompartemen pribadi dan arsip tautan Anda'}
                </p>
              </div>

              {/* Masuk / Daftar Segmented Tab Switcher */}
              <div
                role="tablist"
                aria-label="Pilih mode autentikasi"
                className="grid grid-cols-2 gap-1 p-1 mb-4 rounded-xl bg-[#160E09] border border-[#8E7458]/60"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  onClick={() => handleSwitchMode('login')}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-[background-color,color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] ${
                    authMode === 'login'
                      ? 'bg-[#E2B574] text-[#1F140D] shadow-xs'
                      : 'text-[#F3DEC0] hover:text-[#FAF4EA] hover:bg-[#26180F]'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Masuk</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'register'}
                  onClick={() => handleSwitchMode('register')}
                  className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-[background-color,color] duration-150 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] ${
                    authMode === 'register'
                      ? 'bg-[#E2B574] text-[#1F140D] shadow-xs'
                      : 'text-[#F3DEC0] hover:text-[#FAF4EA] hover:bg-[#26180F]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Daftar</span>
                </button>
              </div>

              {authMode === 'login' ? (
                /* LOGIN FORM */
                <form onSubmit={handleLoginSubmit} noValidate className="space-y-3.5">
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
                        ref={loginUsernameRef}
                        type="text"
                        required
                        aria-invalid={invalidField === 'login-username'}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck="false"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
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
                        ref={loginPasswordRef}
                        type={showPassword ? 'text' : 'password'}
                        required
                        aria-invalid={invalidField === 'login-password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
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
              ) : (
                /* REGISTER FORM */
                <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3">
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
                          ref={registerUsernameRef}
                          type="text"
                          required
                          aria-invalid={invalidField === 'reg-username'}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck="false"
                          autoComplete="username"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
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
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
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
                        ref={registerPasswordRef}
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        aria-invalid={invalidField === 'reg-password'}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Buat kata sandi"
                        className={`${inputClass} pl-10 pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        aria-pressed={showRegPassword}
                        aria-label={showRegPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                        className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-[#F3DEC0] hover:text-[#FAF4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] rounded-r-xl cursor-pointer touch-manipulation"
                      >
                        {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className={labelClass}>
                      Konfirmasi kata sandi <span className="text-[#E2B574]">*</span>
                    </label>
                    <input
                      id="reg-confirm"
                      ref={registerConfirmRef}
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      aria-invalid={invalidField === 'reg-confirm'}
                      autoComplete="new-password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi"
                      className={`${inputClass} px-3.5`}
                    />
                    {regConfirmPassword.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-1.5 text-xs">
                        {regPassword === regConfirmPassword && regPassword.length >= 6 ? (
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
              )}

              {/* Lightweight Pure-Vector Signature Badge (Zero SVG feDropShadow) */}
              <div className="pt-3.5 flex justify-center items-center">
                <svg
                  viewBox="0 0 220 28"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-44 sm:w-48 h-auto opacity-85 hover:opacity-100 transition-opacity duration-150 select-none"
                  aria-label="Made By Ade7"
                >
                  <defs>
                    <linearGradient id={ade7GoldId} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FAF4EA" />
                      <stop offset="50%" stopColor="#E2B574" />
                      <stop offset="100%" stopColor="#C48F45" />
                    </linearGradient>
                    <linearGradient id={ade7LineId} x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#8C5A1E" stopOpacity="0" />
                      <stop offset="50%" stopColor="#E2B574" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#8C5A1E" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  <line
                    x1="10"
                    y1="14"
                    x2="48"
                    y2="14"
                    stroke={`url(#${ade7LineId})`}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <polygon points="53,14 56,11 59,14 56,17" fill="#E2B574" opacity="0.9" />

                  <text
                    x="110"
                    y="18"
                    fontFamily="'IBM Plex Sans', system-ui, -apple-system, sans-serif"
                    fontSize="10"
                    fontWeight="700"
                    letterSpacing="3"
                    textAnchor="middle"
                    fill={`url(#${ade7GoldId})`}
                  >
                    MADE BY ADE7
                  </text>

                  <polygon points="161,14 164,11 167,14 164,17" fill="#E2B574" opacity="0.9" />
                  <line
                    x1="172"
                    y1="14"
                    x2="210"
                    y2="14"
                    stroke={`url(#${ade7LineId})`}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          )}

          {/* Bottom Wood Inlay Edge */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-1.5 opacity-80"
            style={{
              backgroundImage: `url(${WOOD_MEDIA.oak})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          </section>
        </div>
      </div>
    </main>
  );
}
