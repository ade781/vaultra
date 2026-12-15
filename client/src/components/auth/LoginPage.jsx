import React, { useState, startTransition, useId, useRef, useEffect, useCallback } from 'react';
import { ArrowLeft, AlertCircle, UserPlus, LogIn } from 'lucide-react';
import VaultraLogo from '../ui/VaultraLogo';
import AtelierLamp from './AtelierLamp';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import SetupAdminForm from './SetupAdminForm';
import * as api from '../../services/api';
import { WOOD_MEDIA } from '../../utils/woodTextures';
import { useWoodBackdrop } from '../../hooks/useWoodBackdrop';
import CrossFadeWoodLayer from '../ui/CrossFadeWoodLayer';

const INPUT_CLASS =
  'w-full min-h-[44px] py-2.5 rounded-xl bg-[#160E09] border border-[#8E7458] text-sm text-[#FAF4EA] placeholder-[#B8A38C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus:border-[#E2B574] aria-[invalid=true]:border-[#E4787B] aria-[invalid=true]:focus-visible:ring-[#E4787B] transition-colors duration-100';

const LABEL_CLASS = 'block text-[13px] font-medium text-[#F3DEC0] mb-1.5';

export default function LoginPage({ onBack, onLoginSuccess, initialAdminUser = null }) {
  const { backdrops } = useWoodBackdrop();
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');
  const ade7GoldId = `ade7Gold_${safeId}`;
  const ade7LineId = `ade7Line_${safeId}`;

  const loginUsernameRef = useRef(null);
  const registerUsernameRef = useRef(null);
  const collapseTimerRef = useRef(null);
  const cardSectionRef = useRef(null);
  const lampRef = useRef(null);
  const cabinetLightRef = useRef(null);

  const isInitialAdminSession = Boolean(
    initialAdminUser?.isInitial && initialAdminUser?.role === 'admin'
  );

  const [authMode, setAuthMode] = useState('login');
  const [isLampOn, setIsLampOn] = useState(isInitialAdminSession);
  const [hasInteractedLamp, setHasInteractedLamp] = useState(isInitialAdminSession);
  const [isCardSpaceExpanded, setIsCardSpaceExpanded] = useState(isInitialAdminSession);
  const [isSetupAdminStep, setIsSetupAdminStep] = useState(isInitialAdminSession);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  useEffect(() => {
    if (isInitialAdminSession) {
      setIsLampOn(true);
      setHasInteractedLamp(true);
      setIsCardSpaceExpanded(true);
      setIsSetupAdminStep(true);
    }
  }, [isInitialAdminSession]);

  useEffect(() => {
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }

    if (isLampOn) {
      setIsCardSpaceExpanded(true);
    } else if (hasInteractedLamp) {
      collapseTimerRef.current = setTimeout(() => {
        setIsCardSpaceExpanded(false);
        collapseTimerRef.current = null;
      }, 380);
    } else {
      setIsCardSpaceExpanded(false);
    }

    return () => {
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current);
        collapseTimerRef.current = null;
      }
    };
  }, [isLampOn, hasInteractedLamp]);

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
    setHasInteractedLamp(true);
    if (isLampOn && typeof document !== 'undefined') {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        cardSectionRef.current?.contains(activeEl) &&
        typeof activeEl.blur === 'function'
      ) {
        activeEl.blur();
      }
      lampRef.current?.setInspectMode(false);
    }
    startTransition(() => {
      setIsLampOn((prev) => !prev);
    });
  }, [isLampOn]);

  const handleCardAnimationEnd = useCallback(
    (e) => {
      if (
        e.target === e.currentTarget &&
        e.animationName === 'vaultra-card-dismiss' &&
        !isLampOn
      ) {
        if (collapseTimerRef.current) {
          clearTimeout(collapseTimerRef.current);
          collapseTimerRef.current = null;
        }
        setIsCardSpaceExpanded(false);
      }
    },
    [isLampOn]
  );

  const handleClearError = useCallback(() => setError(''), []);

  const handleFormError = useCallback((message) => {
    setError(message);
    lampRef.current?.triggerTransient('error-dip');
  }, []);

  const handleInspectChange = useCallback(
    (active) => {
      lampRef.current?.setInspectMode(Boolean(isLampOn && active));
    },
    [isLampOn]
  );

  const handleAuthSuccess = useCallback(
    (user, meta) => {
      lampRef.current?.triggerTransient('unlock-surge');
      onLoginSuccess?.(user, meta);
    },
    [onLoginSuccess]
  );

  const handleRequireAdminSetup = useCallback(() => {
    lampRef.current?.triggerTransient('unlock-surge');
    setError('');
    startTransition(() => setIsSetupAdminStep(true));
  }, []);

  const handleCancelSetupAdmin = useCallback(() => {
    api.logout();
    lampRef.current?.setInspectMode(false);
    startTransition(() => {
      setIsSetupAdminStep(false);
      setError('');
    });
  }, []);

  const handleSwitchMode = (nextMode) => {
    if (nextMode === authMode || loading) return;
    setAuthMode(nextMode);
    setError('');
  };

  const roomFalloffOrigin = isMobileViewport ? '50% 20%' : '31% 46%';
  const cardLightOrigin = isMobileViewport ? '50% 0%' : '0% 34%';

  return (
    <main className="min-h-[100dvh] w-full flex items-start md:items-center justify-center pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] px-4 sm:px-6 md:p-8 bg-[#0D0704] relative overflow-x-clip">
      {onBack && !isSetupAdminStep && (
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-3 sm:top-5 sm:left-5 z-30 min-h-[44px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold text-[#F3DEC0] hover:text-[#FAF4EA] bg-[#1D120B] hover:bg-[#2E1D12] shadow-sm border border-[#8E7458]/55 hover:border-[#E2B574]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#E2B574] shrink-0" />
          <span>Beranda</span>
        </button>
      )}

      {/* Smoked-Walnut Room Backdrop + Inverse-Square Falloff */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 min-h-screen h-[100lvh] pointer-events-none z-0 overflow-hidden [transform:translate3d(0,0,0)] [backface-visibility:hidden] [contain:strict]"
      >
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            isLampOn ? 'opacity-70' : 'opacity-10'
          }`}
        >
          <CrossFadeWoodLayer imageUrl={backdrops.loginDark} />
        </div>

        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: isLampOn
              ? `radial-gradient(ellipse 64% 70% at ${roomFalloffOrigin}, rgba(36, 21, 10, 0.12) 0%, rgba(25, 14, 7, 0.36) 24%, rgba(16, 9, 5, 0.68) 50%, rgba(10, 5, 3, 0.88) 74%, rgba(6, 3, 1, 0.96) 100%)`
              : 'linear-gradient(180deg, rgba(9, 5, 2, 0.86) 0%, rgba(11, 6, 3, 0.92) 100%)',
          }}
        />
      </div>

      {/* Main Stage */}
      <div className="w-full max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-start md:justify-center gap-5 sm:gap-6 md:gap-8 lg:gap-14 relative z-10">
        <AtelierLamp
          ref={lampRef}
          isLampOn={isLampOn}
          onToggle={toggleLamp}
          isMobileViewport={isMobileViewport}
          cabinetLightRef={cabinetLightRef}
        />

        <div
          className={`relative w-full max-w-[440px] ${
            isCardSpaceExpanded ? '' : 'max-h-24 overflow-hidden md:max-h-none md:overflow-visible'
          }`}
        >
          <div
            aria-hidden={isLampOn}
            className={`md:hidden absolute top-6 inset-x-0 px-4 text-center transition-opacity duration-300 select-none ${
              isLampOn
                ? 'opacity-0 pointer-events-none'
                : `${hasInteractedLamp ? 'delay-200 ' : ''}opacity-100 vaultra-cord-hint`
            }`}
          >
            <p className="text-xs font-medium text-[#E2B574]/95 leading-relaxed">
              Tarik rantai kuningan atau ketuk kap lampu di atas untuk menyalakan
            </p>
          </div>

          <section
            ref={cardSectionRef}
            onAnimationEnd={handleCardAnimationEnd}
            aria-label="Autentikasi akun Vaultra"
            aria-hidden={!isLampOn}
            inert={!isLampOn}
            className={`w-full rounded-3xl p-4 sm:p-7 relative overflow-hidden border will-change-[transform,opacity] ${
              isLampOn
                ? 'vaultra-card-popup pointer-events-auto border-[#E2B574]/55 shadow-[0_24px_56px_-12px_rgba(0,0,0,0.88)]'
                : hasInteractedLamp
                  ? 'vaultra-card-dismiss pointer-events-none border-[#472D1C] shadow-none'
                  : 'vaultra-card-hidden pointer-events-none border-[#472D1C] shadow-none'
            }`}
            style={{
              backgroundImage: `linear-gradient(150deg, rgba(38, 24, 15, 0.92) 0%, rgba(18, 10, 6, 0.98) 100%), url(${WOOD_MEDIA.oak})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* Isolated Directional Light Falloff & Rim Catchlight (driven imperatively by AtelierLamp) */}
            <div
              ref={cabinetLightRef}
              aria-hidden="true"
              className="absolute -inset-3 pointer-events-none will-change-[transform,opacity]"
              style={{
                opacity: isLampOn ? 0.88 : 0,
                background: isMobileViewport
                  ? `radial-gradient(ellipse 85% 60% at ${cardLightOrigin}, rgba(252, 218, 156, 0.23) 0%, rgba(226, 174, 98, 0.095) 28%, rgba(164, 106, 44, 0.025) 56%, transparent 82%), linear-gradient(180deg, transparent 48%, rgba(8, 4, 2, 0.30) 100%)`
                  : `radial-gradient(ellipse 68% 82% at ${cardLightOrigin}, rgba(252, 218, 156, 0.24) 0%, rgba(226, 174, 98, 0.10) 26%, rgba(164, 106, 44, 0.03) 52%, transparent 80%), linear-gradient(90deg, transparent 46%, rgba(8, 4, 2, 0.34) 100%)`,
              }}
            >
              <div
                className="hidden md:block absolute inset-y-6 left-3 w-[1.5px] rounded-full"
                style={{
                  background:
                    'linear-gradient(180deg, transparent 0%, rgba(255, 236, 194, 0.46) 38%, rgba(226, 181, 116, 0.18) 76%, transparent 100%)',
                }}
              />
            </div>

            <div
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-2 border-b border-[#E2B574]/35"
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(38, 24, 15, 0.55), rgba(20, 12, 7, 0.72)), url(${WOOD_MEDIA.walnutSeamlessBanner})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />

            <div
              aria-hidden="true"
              className="absolute inset-2.5 border border-[#E2B574]/20 rounded-2xl pointer-events-none"
            />

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 mb-4 rounded-xl bg-[#3A1416] border border-[#C95C60] text-[#FDF2F2] text-xs font-medium relative z-10"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-[#F4A5A8] mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {isSetupAdminStep ? (
              <SetupAdminForm
                loading={loading}
                setLoading={setLoading}
                inputClass={INPUT_CLASS}
                labelClass={LABEL_CLASS}
                onClearError={handleClearError}
                onError={handleFormError}
                onInspectChange={handleInspectChange}
                onLoginSuccess={handleAuthSuccess}
                onCancel={handleCancelSetupAdmin}
              />
            ) : (
              <div className="relative z-10">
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
                    className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] ${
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
                    className={`min-h-[40px] px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-100 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] ${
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
                  <LoginForm
                    usernameRef={loginUsernameRef}
                    loading={loading}
                    setLoading={setLoading}
                    inputClass={INPUT_CLASS}
                    labelClass={LABEL_CLASS}
                    onClearError={handleClearError}
                    onError={handleFormError}
                    onInspectChange={handleInspectChange}
                    onRequireAdminSetup={handleRequireAdminSetup}
                    onLoginSuccess={handleAuthSuccess}
                  />
                ) : (
                  <RegisterForm
                    usernameRef={registerUsernameRef}
                    loading={loading}
                    setLoading={setLoading}
                    inputClass={INPUT_CLASS}
                    labelClass={LABEL_CLASS}
                    onClearError={handleClearError}
                    onError={handleFormError}
                    onInspectChange={handleInspectChange}
                    onLoginSuccess={handleAuthSuccess}
                  />
                )}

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
