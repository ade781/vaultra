import React, { useState, startTransition, useId, useRef, useEffect } from 'react';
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
  Lightbulb,
} from 'lucide-react';
import VaultraLogo from './VaultraLogo';
import PullCord from './PullCord';
import * as api from '../services/api';
import { playSwitchSound, playTumblerTick, triggerHaptic } from '../utils/soundHelper';
import { WOOD_MEDIA } from '../utils/woodTextures';

export default function LoginPage({ onBack, onLoginSuccess }) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const ade7GoldId = `ade7Gold_${safeId}`;
  const ade7LineId = `ade7Line_${safeId}`;
  const ade7GlowId = `ade7Glow_${safeId}`;
  const usernameInputRef = useRef(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Interactive Lamp State (Starts false: form revealed when lamp is turned on)
  const [isLampOn, setIsLampOn] = useState(false);

  // Setup New Admin state (triggered when logging in with temporary seed admin)
  const [isSetupAdminStep, setIsSetupAdminStep] = useState(false);
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminConfirmPassword, setNewAdminConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Autofocus username input when lamp is switched on
  useEffect(() => {
    if (isLampOn && !isSetupAdminStep) {
      const timer = setTimeout(() => {
        usernameInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isLampOn, isSetupAdminStep]);

  const toggleLamp = () => {
    playSwitchSound(!isLampOn);
    startTransition(() => {
      setIsLampOn((prev) => !prev);
    });
  };

  // 1. Initial Login Handler (preserves exact password characters without trimming)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      triggerHaptic([40]);
      setError('Username wajib diisi');
      return;
    }
    if (!password) {
      triggerHaptic([40]);
      setError('Kata sandi wajib diisi');
      return;
    }

    try {
      setLoading(true);
      const res = await api.login({
        username: username.trim(),
        password,
      });

      triggerHaptic([20, 30]);

      if (res.user?.isInitial && res.user?.role === 'admin') {
        startTransition(() => {
          setIsSetupAdminStep(true);
        });
        setError('');
        return;
      }

      if (onLoginSuccess) {
        onLoginSuccess(res.user);
      }
    } catch (err) {
      triggerHaptic([50, 50]);
      setError(err.message || 'Gagal masuk. Periksa kembali username dan kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Setup New Permanent Admin Handler
  const handleSetupAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!newAdminUsername.trim()) {
      triggerHaptic([40]);
      setError('Username admin baru wajib diisi');
      return;
    }
    if (newAdminUsername.trim().toLowerCase() === 'admin') {
      triggerHaptic([40]);
      setError('Gunakan username selain "admin" untuk akun administrator permanen Anda');
      return;
    }
    if (!newAdminPassword || newAdminPassword.length < 6) {
      triggerHaptic([40]);
      setError('Kata sandi admin baru minimal 6 karakter');
      return;
    }
    if (newAdminPassword !== newAdminConfirmPassword) {
      triggerHaptic([40]);
      setError('Konfirmasi kata sandi tidak cocok');
      return;
    }

    try {
      setLoading(true);
      const res = await api.replaceInitialAdmin({
        newUsername: newAdminUsername.trim(),
        newName: newAdminName.trim() || 'Administrator',
        newPassword: newAdminPassword,
      });

      triggerHaptic([25, 40]);

      if (onLoginSuccess) {
        onLoginSuccess(res.user);
      }
    } catch (err) {
      triggerHaptic([50, 50]);
      setError(err.message || 'Gagal membuat akun admin baru.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSetupAdmin = () => {
    playTumblerTick();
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
    });
  };

  const darkInputClass =
    'w-full py-2.5 rounded-xl bg-[#160E09] border border-[#8E7458] text-sm text-[#FAF4EA] placeholder-[#B8A38C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus:border-[#E2B574] transition-colors duration-100';

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center p-4 sm:p-6 md:p-8 bg-[#120A06] relative overflow-hidden">
      {/* 1. Clean Smoked-Walnut WebP Backdrop (Zero CSS blur filter, pure opacity transition) */}
      <div
        className={`absolute inset-0 pointer-events-none z-0 transition-opacity duration-300 ${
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
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16, 9, 5, 0.78) 0%, rgba(28, 16, 9, 0.52) 50%, rgba(12, 7, 4, 0.88) 100%)',
        }}
      />

      {/* 3. Dim Room Layer when Lamp is OFF */}
      <div
        className={`absolute inset-0 pointer-events-none z-0 bg-[#0A0503] transition-opacity duration-300 ${
          isLampOn ? 'opacity-0' : 'opacity-80'
        }`}
      />

      {/* Main Stage: Standing Lamp on Left, Woodcraft Cabinet Card on Right */}
      <div className="w-full max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-center gap-6 sm:gap-8 md:gap-12 lg:gap-16 relative z-10">
        {/* LEFT: Standing Floor Lamp with Pull Cord + Accessible Keyboard Switch */}
        <div className="w-full max-w-[320px] sm:max-w-[360px] md:max-w-[380px] relative flex flex-col items-center justify-start md:justify-end shrink-0 pt-2 pb-2 md:py-0 select-none">
          {/* Purposeful Volumetric Light Cone (Direct indicator of Lamp ON/OFF state) */}
          <div
            className={`absolute top-[62px] sm:top-[76px] md:top-[104px] left-1/2 -translate-x-1/2 w-[280px] sm:w-[340px] md:w-[380px] h-[270px] sm:h-[320px] md:h-[370px] pointer-events-none transition-opacity duration-300 z-0 ${
              isLampOn ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              clipPath: 'polygon(33% 0%, 67% 0%, 100% 100%, 0% 100%)',
              background:
                'linear-gradient(180deg, rgba(226, 181, 116, 0.55) 0%, rgba(188, 132, 62, 0.28) 42%, rgba(140, 90, 30, 0.10) 75%, transparent 100%)',
            }}
          />

          {/* Lamp Assembly */}
          <div className="relative z-10 flex flex-col items-center">
            {/* Ceiling Suspension Cable on Mobile */}
            <div className="block md:hidden w-1 h-5 sm:h-6 bg-gradient-to-b from-[#0A0604] to-[#26180F] rounded-full mb-0.5 pointer-events-none" />

            {/* Lamp Dome Shade & Diffuser */}
            <div className="relative flex flex-col items-center z-20">
              <button
                type="button"
                onClick={toggleLamp}
                aria-pressed={isLampOn}
                aria-label={isLampOn ? 'Matikan Lampu' : 'Nyalakan Lampu Brankas'}
                title="Klik kap lampu atau tarik tali saklar"
                className="group flex flex-col items-center rounded-t-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-4 focus-visible:ring-offset-[#120A06] cursor-pointer touch-manipulation"
              >
                {/* Dome Shade */}
                <span className="block w-32 sm:w-38 md:w-44 h-14 sm:h-17 md:h-20 rounded-t-full bg-gradient-to-b from-[#2B241E] via-[#1C1612] to-[#0E0A08] relative overflow-hidden border-t border-[#FAF4EA]/20 shadow-[0_10px_22px_rgba(0,0,0,0.85)]">
                  <span className="block absolute inset-x-5 top-1.5 h-3 rounded-t-full bg-gradient-to-b from-[#FAF4EA]/18 to-transparent pointer-events-none" />
                  <span className="block absolute inset-x-0 bottom-0 h-2 bg-gradient-to-t from-black/75 to-transparent pointer-events-none" />
                </span>

                {/* Glowing Underside Diffuser Lens */}
                <span
                  className={`block w-30 sm:w-36 md:w-42 h-4.5 sm:h-5 md:h-5.5 rounded-full transition-colors duration-200 -mt-2 relative z-20 ${
                    isLampOn
                      ? 'bg-gradient-to-r from-[#E2B574] via-[#FAF4EA] to-[#E2B574] border border-[#F3DEC0]'
                      : 'bg-[#1D1510] border border-[#3B2A1E]'
                  }`}
                />
              </button>

              {/* Purposeful Lamp Diffuser Glow (Single layer, ON state only) */}
              <div
                className={`absolute -bottom-2 w-44 h-7 rounded-full bg-[#E2B574]/40 blur-md pointer-events-none transition-opacity duration-200 ${
                  isLampOn ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {/* Signature Interactive Physics Spring Pull Cord */}
              <PullCord isLampOn={isLampOn} onToggle={toggleLamp} />
            </div>

            {/* Vertical Lamp Rod (Desktop) */}
            <div className="hidden md:block w-2.5 h-[260px] bg-gradient-to-r from-[#0E0A08] via-[#2F261F] to-[#0B0806] relative z-10" />

            {/* Lamp Base (Desktop) */}
            <div
              className={`hidden md:block w-36 h-5 rounded-t-2xl relative z-20 -mt-0.5 transition-colors duration-200 overflow-hidden ${
                isLampOn
                  ? 'bg-gradient-to-r from-[#17120E] via-[#2E241C] to-[#130E0B] border-t-2 border-[#E2B574]/60'
                  : 'bg-gradient-to-r from-[#14100D] via-[#221B15] to-[#100C0A] border-t border-[#FAF4EA]/10'
              }`}
            >
              <div className="absolute inset-x-4 top-0.5 h-1.5 rounded-t-xl bg-gradient-to-b from-[#FAF4EA]/18 to-transparent pointer-events-none" />
            </div>

            {/* Crisp Non-Blurred Contact Shadow */}
            <div
              className="hidden md:block w-48 h-3 -mt-1 pointer-events-none z-0"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.85) 0%, transparent 72%)',
              }}
            />
          </div>

          {/* Explicit Accessible Lamp Switch Control for Keyboard & Touch Users */}
          <div
            className={`flex flex-col items-center gap-2.5 relative z-20 transition-[margin] duration-200 ${
              isLampOn ? 'mt-16 md:mt-4' : 'mt-20 md:mt-5'
            }`}
          >
            {/* Calm, High-Contrast Hint when Lamp is Unlit (Hidden smoothly when Lamp is ON) */}
            <div
              aria-hidden={isLampOn}
              className={`max-w-[296px] overflow-hidden transition-[opacity,max-height] duration-200 ${
                isLampOn
                  ? 'opacity-0 max-h-0 pointer-events-none'
                  : 'opacity-100 max-h-24'
              }`}
            >
              <p className="px-3.5 py-2 rounded-xl bg-[#21150E]/95 border border-[#432D1F] text-center text-xs font-medium leading-relaxed text-[#E6D5BE] shadow-sm">
                Tarik tali saklar atau klik lampu untuk membuka form masuk
              </p>
            </div>

            <button
              type="button"
              onClick={toggleLamp}
              aria-pressed={isLampOn}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-2 focus-visible:ring-offset-[#120A06] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation ${
                isLampOn
                  ? 'bg-[#26180F] hover:bg-[#472D1C] text-[#F3DEC0] border-[#8E7458]'
                  : 'bg-[#E2B574] hover:bg-[#EBC48A] text-[#160E09] border-[#F3DEC0] shadow-md'
              }`}
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>{isLampOn ? 'Matikan Lampu' : 'Nyalakan Lampu Brankas'}</span>
            </button>

            {!isLampOn && onBack && (
              <button
                type="button"
                onClick={() => {
                  playTumblerTick();
                  onBack();
                }}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#F3DEC0] hover:text-[#FAF4EA] hover:bg-[#26180F]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#E2B574]" />
                <span>Kembali ke Beranda</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT: Woodcraft Login / Setup Cabinet Card */}
        <div
          aria-hidden={!isLampOn}
          inert={!isLampOn}
          className={`w-full max-w-[440px] rounded-3xl p-5 sm:p-7 md:p-8 transition-opacity duration-300 relative overflow-hidden border ${
            isLampOn
              ? 'opacity-100 pointer-events-auto border-[#E2B574]/60 shadow-[0_24px_56px_-12px_rgba(0,0,0,0.85)]'
              : 'opacity-0 pointer-events-none border-[#472D1C] shadow-none'
          }`}
          style={{
            backgroundImage: `linear-gradient(150deg, rgba(38, 24, 15, 0.90) 0%, rgba(20, 12, 7, 0.96) 100%), url(${WOOD_MEDIA.oak})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Top Woodcraft Atelier Moulding Strip */}
          <div
            className="absolute top-0 left-0 right-0 h-2.5 border-b border-[#E2B574]/35"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(38, 24, 15, 0.55), rgba(20, 12, 7, 0.72)), url(${WOOD_MEDIA.atelierBanner})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />

          {/* Inner Brass Inlay Frame */}
          <div className="absolute inset-2.5 border border-[#E2B574]/22 rounded-2xl pointer-events-none" />

          {/* Error Notice */}
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-[#3A1416] border border-[#C95C60] text-[#FDF2F2] text-xs font-medium relative z-10"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-[#F4A5A8]" />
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

              <div className="text-center mb-5">
                <div className="flex justify-center mb-3">
                  <VaultraLogo variant="icon" size={44} />
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#FAF4EA] flex items-center justify-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#E2B574]" />
                  <span>Daftarkan Admin Baru</span>
                </h2>
                <p className="text-xs text-[#F3DEC0] mt-1">
                  Pengalihan akun administrator permanen sistem
                </p>
              </div>

              <form onSubmit={handleSetupAdminSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="setup-admin-username"
                    className="block text-xs font-semibold text-[#F3DEC0] uppercase tracking-wider mb-1.5"
                  >
                    Username Admin Baru <span className="text-[#E2B574]">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="setup-admin-username"
                      type="text"
                      required
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck="false"
                      autoComplete="username"
                      value={newAdminUsername}
                      onChange={(e) => setNewAdminUsername(e.target.value)}
                      placeholder="Contoh: ade7 atau superadmin"
                      className={`${darkInputClass} pl-10 pr-3.5 font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setup-admin-name"
                    className="block text-xs font-semibold text-[#F3DEC0] uppercase tracking-wider mb-1.5"
                  >
                    Nama Lengkap Admin
                  </label>
                  <input
                    id="setup-admin-name"
                    type="text"
                    autoComplete="name"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="Contoh: Ade Pratama"
                    className={`${darkInputClass} px-3.5`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-admin-password"
                    className="block text-xs font-semibold text-[#F3DEC0] uppercase tracking-wider mb-1.5"
                  >
                    Kata Sandi Baru <span className="text-[#E2B574]">* (Min. 6 Karakter)</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="setup-admin-password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      placeholder="Kata sandi baru"
                      className={`${darkInputClass} pl-10 pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playTumblerTick();
                        setShowNewPassword((prev) => !prev);
                      }}
                      className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-[#F3DEC0] hover:text-[#FAF4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] rounded-r-xl cursor-pointer"
                      aria-label={showNewPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setup-admin-confirm"
                    className="block text-xs font-semibold text-[#F3DEC0] uppercase tracking-wider mb-1.5"
                  >
                    Konfirmasi Kata Sandi <span className="text-[#E2B574]">*</span>
                  </label>
                  <input
                    id="setup-admin-confirm"
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newAdminConfirmPassword}
                    onChange={(e) => setNewAdminConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className={`${darkInputClass} px-3.5`}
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
                  className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer text-center touch-manipulation"
                >
                  Batal &amp; Keluar Sesi
                </button>
              </form>
            </div>
          ) : (
            /* CONDITION 2: STANDARD LOGIN FORM */
            <div className="relative z-10">
              <div className="text-center mb-5 pt-2">
                <div className="flex justify-center mb-3">
                  <VaultraLogo variant="icon" size={52} />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#FAF4EA]">
                  Masuk ke Brankas
                </h1>
                <p className="text-xs sm:text-sm text-[#F3DEC0] mt-1.5">
                  Akses kompartemen pribadi dan arsip tautan Anda
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-semibold text-[#F3DEC0] uppercase tracking-wider mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="login-username"
                      ref={usernameInputRef}
                      type="text"
                      required
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck="false"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Masukkan username"
                      className={`${darkInputClass} pl-10 pr-4 font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#F3DEC0] uppercase tracking-wider mb-1.5"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#E2B574]">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className={`${darkInputClass} pl-10 pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playTumblerTick();
                        setShowPassword((prev) => !prev);
                      }}
                      className="absolute inset-y-0 right-0 min-w-[44px] flex items-center justify-center text-[#F3DEC0] hover:text-[#FAF4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] rounded-r-xl cursor-pointer touch-manipulation"
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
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

                <button
                  type="button"
                  onClick={() => {
                    playTumblerTick();
                    if (onBack) onBack();
                  }}
                  disabled={loading}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-[#FAF4EA] bg-[#26180F] hover:bg-[#472D1C] border border-[#8E7458] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer touch-manipulation"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#E2B574]" />
                  <span>Kembali ke Beranda</span>
                </button>

                <div className="pt-2 flex justify-center items-center">
                  <svg
                    viewBox="0 0 220 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-48 sm:w-52 h-auto opacity-85 hover:opacity-100 transition-opacity duration-150 select-none"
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
                      <filter id={ade7GlowId} x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#8C5A1E" floodOpacity="0.35" />
                      </filter>
                    </defs>

                    <line
                      x1="10"
                      y1="16"
                      x2="48"
                      y2="16"
                      stroke={`url(#${ade7LineId})`}
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                    <polygon points="53,16 56,13 59,16 56,19" fill="#E2B574" opacity="0.9" />

                    <g filter={`url(#${ade7GlowId})`}>
                      <text
                        x="110"
                        y="20"
                        fontFamily="'IBM Plex Sans', system-ui, -apple-system, sans-serif"
                        fontSize="10.5"
                        fontWeight="700"
                        letterSpacing="3.2"
                        textAnchor="middle"
                        fill={`url(#${ade7GoldId})`}
                      >
                        MADE BY ADE7
                      </text>
                    </g>

                    <polygon points="161,16 164,13 167,16 164,19" fill="#E2B574" opacity="0.9" />
                    <line
                      x1="172"
                      y1="16"
                      x2="210"
                      y2="16"
                      stroke={`url(#${ade7LineId})`}
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </form>
            </div>
          )}

          {/* Bottom Wood Inlay Edge */}
          <div
            className="absolute bottom-0 left-0 right-0 h-2 opacity-80"
            style={{
              backgroundImage: `url(${WOOD_MEDIA.oak})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        </div>
      </div>
    </div>
  );
}
