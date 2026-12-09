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
  Volume2,
  VolumeX,
} from 'lucide-react';
import VaultraLogo from './VaultraLogo';
import PullCord from './PullCord';
import * as api from '../services/api';
import {
  playSwitchSound,
  playTumblerTick,
  triggerHaptic,
  isSoundMuted,
  toggleSoundMute,
} from '../utils/soundHelper';
import { WOOD_MEDIA } from '../utils/woodTextures';

// Smooth G1-continuous offset swan-neck brass tube (clears dome shade rim with 18px air gap)
const GOOSENECK_PATH =
  'M 122 380 C 82 342, 60 286, 60 210 C 60 110, 64 42, 122 22 C 148.1 13, 177 14, 180 28';

export default function LoginPage({ onBack, onLoginSuccess }) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');

  // Sanitized SVG gradient IDs (prevents gradient ID collisions across SPA mounts)
  const lampBrassTubeId = `lampBrassTube_${safeId}`;
  const lampBrassCollarId = `lampBrassCollar_${safeId}`;
  const lampWalnutPlinthId = `lampWalnutPlinth_${safeId}`;
  const lampWalnutSleeveId = `lampWalnutSleeve_${safeId}`;
  const lampPlinthGlowId = `lampPlinthGlow_${safeId}`;
  const pendantBrassId = `pendantBrass_${safeId}`;
  const ade7GoldId = `ade7Gold_${safeId}`;
  const ade7LineId = `ade7Line_${safeId}`;

  const lampHeadRef = useRef(null);
  const isLampOnRef = useRef(false);
  const usernameInputRef = useRef(null);
  const setupUsernameInputRef = useRef(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Interactive Lamp State (Starts false: vault room begins dark until switch is pulled/tapped)
  const [isLampOn, setIsLampOn] = useState(false);

  // Sound mute state synced with global Vaultra sound preference
  const [isMuted, setIsMuted] = useState(() => isSoundMuted());

  // Setup New Admin state (triggered when logging in with temporary seed admin)
  const [isSetupAdminStep, setIsSetupAdminStep] = useState(false);
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminConfirmPassword, setNewAdminConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  useEffect(() => {
    const handleMuteChange = (e) => {
      if (e.detail && typeof e.detail.muted === 'boolean') {
        setIsMuted(e.detail.muted);
      } else {
        setIsMuted(isSoundMuted());
      }
    };
    window.addEventListener('vaultra:sound-mute-changed', handleMuteChange);
    return () => window.removeEventListener('vaultra:sound-mute-changed', handleMuteChange);
  }, []);

  // Autofocus active primary field when lamp illuminates or setup step activates
  useEffect(() => {
    if (!isLampOn) return undefined;
    const timer = setTimeout(() => {
      if (isSetupAdminStep) {
        setupUsernameInputRef.current?.focus();
      } else {
        usernameInputRef.current?.focus();
      }
    }, 80);
    return () => clearTimeout(timer);
  }, [isLampOn, isSetupAdminStep]);

  const handleToggleSound = () => {
    const nextMuted = toggleSoundMute();
    setIsMuted(nextMuted);
    if (!nextMuted) {
      playTumblerTick();
    }
  };

  const toggleLamp = useCallback(() => {
    const next = !isLampOnRef.current;
    isLampOnRef.current = next;
    playSwitchSound(next);
    startTransition(() => {
      setIsLampOn(next);
    });
  }, []);

  // Direct DOM physics coupling from PullCord to hinged lamp head (zero React re-renders)
  const handlePullMove = useCallback((normX, normY) => {
    const el = lampHeadRef.current;
    if (!el) return;
    if (Math.abs(normX) < 0.005 && Math.abs(normY) < 0.005) {
      el.style.transform = '';
      return;
    }
    const shiftX = (normX * 2.0).toFixed(2);
    const shiftY = Math.max(-1.5, normY * 4.2).toFixed(2);
    const tiltDeg = (-normY * 1.6 - normX * 2.2).toFixed(2);
    el.style.transform = `translate3d(${shiftX}px, ${shiftY}px, 0) rotate(${tiltDeg}deg)`;
  }, []);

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

  // Strict low-INP input styling (< 16ms response, lightweight color transition)
  const darkInputClass =
    'w-full min-h-[46px] py-2.5 rounded-xl bg-[#130B07] border border-[#785E47] hover:border-[#9E8264] text-sm text-[#FAF4EA] placeholder-[#8C755E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus:border-[#E2B574] transition-colors duration-100';

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden"
      style={{
        background:
          'radial-gradient(ellipse 92% 82% at 36% 44%, #150D08 0%, #100906 54%, #0B0604 100%)',
      }}
    >
      {/* 1. Subtle Smoked-Walnut WebP Accent Layer (pure opacity transition, zero CSS blur) */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none z-0 transition-opacity duration-500 ${
          isLampOn ? 'opacity-35' : 'opacity-0'
        }`}
        style={{
          backgroundImage: `url(${WOOD_MEDIA.smoked})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* 2. Deep Walnut Vignette Scrim for Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(11, 6, 4, 0.72) 0%, rgba(21, 13, 8, 0.44) 48%, rgba(9, 5, 3, 0.86) 100%)',
        }}
      />

      {/* 3. Ambient Room Warmth Bounce Layer when Lamp is Illuminated */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none z-0 transition-opacity duration-500 ${
          isLampOn ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 34% 46%, rgba(226, 181, 116, 0.14) 0%, rgba(140, 90, 30, 0.05) 45%, transparent 75%)',
        }}
      />

      {/* TOP UTILITY BAR: Permanently accessible whether lamp is OFF or ON */}
      <header className="relative z-30 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-3.5 sm:pt-5 flex items-center justify-between gap-3 select-none">
        <button
          type="button"
          onClick={() => {
            playTumblerTick();
            onBack?.();
          }}
          disabled={loading}
          className="min-h-[44px] px-3.5 py-2 rounded-xl inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#FAF4EA] bg-[#1E130C]/90 hover:bg-[#2E1D13] border border-[#8E7458]/60 hover:border-[#E2B574]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer disabled:opacity-55 touch-manipulation"
        >
          <ArrowLeft className="w-4 h-4 text-[#E2B574] shrink-0" />
          <span>Kembali ke Beranda</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline text-xs font-medium text-[#D6C3AE]">
            {isLampOn ? 'Lampu Brankas: Menyala' : 'Lampu Brankas: Padam'}
          </span>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={!isMuted}
            title={
              isMuted
                ? 'Efek suara saklar nonaktif (Klik untuk aktifkan)'
                : 'Efek suara saklar aktif (Klik untuk bisukan)'
            }
            aria-label={isMuted ? 'Aktifkan efek suara saklar' : 'Bisukan efek suara saklar'}
            className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl inline-flex items-center justify-center bg-[#1E130C]/90 hover:bg-[#2E1D13] text-[#FAF4EA] border border-[#8E7458]/60 hover:border-[#E2B574]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer touch-manipulation"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#BBA289]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#E2B574]" />
            )}
          </button>
        </div>
      </header>

      {/* MAIN STAGE: Atelier Lamp on Left, Woodcraft Login Cabinet on Right */}
      <main className="w-full max-w-5xl mx-auto flex-1 flex flex-col md:flex-row items-center justify-center gap-5 sm:gap-6 md:gap-10 lg:gap-16 px-4 sm:px-6 py-3 sm:py-5 md:py-6 relative z-10">
        {/* LEFT COLUMN: Architectural Offset Brass-Arm Atelier Lamp (Desktop) & Brass Pendant (Mobile) */}
        <div
          className={`flex flex-col items-center shrink-0 select-none vaultra-stage-shift ${
            isLampOn
              ? 'md:[transform:translate3d(0,0,0)]'
              : 'md:[transform:translate3d(230px,0,0)] lg:[transform:translate3d(248px,0,0)]'
          }`}
        >
          {/* Precision Stage Box: Mobile Pendant (280x220 / 310x230) | Desktop Atelier Lamp (340x420) */}
          <div className="relative w-[280px] h-[220px] sm:w-[310px] sm:h-[230px] md:w-[340px] md:h-[420px]">
            {/* DESKTOP FLOOR/TABLE SHADOW & LIGHT POOL SYSTEM (Grounded at Plinth Base y = 408) */}
            {/* Layer 1 (z-0): Grounded Penumbra Shadow */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute bottom-[2px] left-[46px] w-[244px] h-[22px] pointer-events-none z-0"
              style={{
                background:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(5, 3, 1, 0.90) 0%, rgba(8, 4, 2, 0.50) 48%, rgba(8, 4, 2, 0.14) 74%, transparent 100%)',
              }}
            />

            {/* Layer 2 (z-[5]): Warm Workbench / Floor Light Pool + Table Horizon Glint */}
            <div
              aria-hidden="true"
              className={`hidden md:flex items-center justify-center absolute -bottom-[6px] left-[22px] w-[316px] h-[64px] pointer-events-none z-[5] vaultra-lamp-pool ${
                isLampOn
                  ? 'opacity-100 [transform:scale3d(1,1,1)]'
                  : 'opacity-0 [transform:scale3d(0.9,0.9,1)]'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse 50% 48% at 50% 50%, rgba(247, 214, 158, 0.44) 0%, rgba(226, 181, 116, 0.23) 42%, rgba(164, 104, 38, 0.08) 72%, transparent 100%)',
              }}
            >
              <span
                className="block w-[260px] h-[1px] translate-y-[4px]"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(226, 181, 116, 0.36) 50%, transparent 100%)',
                }}
              />
            </div>

            {/* Layer 3 (z-10): Tight Base Crease Umbra right under Stepped Walnut Plinth */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute bottom-[7px] left-[78px] w-[180px] h-[9px] pointer-events-none z-10"
              style={{
                background:
                  'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(2, 1, 0, 0.96) 0%, rgba(6, 3, 1, 0.62) 60%, transparent 100%)',
              }}
            />

            {/* Layer 4A (z-[12], Mobile < md): Suspended Brass Ceiling Canopy & Braided Cable */}
            <svg
              aria-hidden="true"
              viewBox="0 0 80 28"
              className="block md:hidden absolute top-0 left-1/2 -translate-x-1/2 w-[80px] h-[28px] pointer-events-none z-[12]"
            >
              <defs>
                <linearGradient id={pendantBrassId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#4D3114" />
                  <stop offset="48%" stopColor={isLampOn ? '#FCE5B4' : '#B9925E'} />
                  <stop offset="100%" stopColor="#3B240E" />
                </linearGradient>
              </defs>
              {/* Stepped Brass Ceiling Canopy */}
              <path
                d="M 24 0 L 56 0 L 53 5.5 C 52.5 6.5, 51 7, 49.5 7 L 30.5 7 C 29 7, 27.5 6.5, 27 5.5 Z"
                fill={`url(#${pendantBrassId})`}
                stroke="#26170A"
                strokeWidth="0.6"
              />
              <rect
                x="36"
                y="7"
                width="8"
                height="2.5"
                rx="1"
                fill={`url(#${pendantBrassId})`}
              />
              {/* Braided Suspension Cord into Swivel Hinge */}
              <line
                x1="40"
                y1="9.5"
                x2="40"
                y2="23"
                stroke="#3A2617"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <line
                x1="40"
                y1="9.5"
                x2="40"
                y2="23"
                stroke={isLampOn ? '#D9A85C' : '#8E7050'}
                strokeWidth="1.4"
                strokeDasharray="2 3"
                strokeLinecap="round"
              />
            </svg>

            {/* Layer 4B (z-[12], Desktop md+): Offset Gooseneck Brass Tube & Stepped Walnut-Brass Plinth */}
            <svg
              aria-hidden="true"
              viewBox="0 0 340 420"
              className="hidden md:block absolute inset-0 w-[340px] h-[420px] pointer-events-none z-[12]"
            >
              <defs>
                <linearGradient id={lampBrassTubeId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={isLampOn ? '#FCE3AE' : '#B9925E'} />
                  <stop offset="35%" stopColor={isLampOn ? '#D69E4E' : '#8D693C'} />
                  <stop offset="72%" stopColor={isLampOn ? '#8F5E22' : '#583E21'} />
                  <stop offset="100%" stopColor="#3D2712" />
                </linearGradient>

                <linearGradient id={lampBrassCollarId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#4D3114" />
                  <stop offset="24%" stopColor={isLampOn ? '#D69E4E' : '#9B7547'} />
                  <stop offset="48%" stopColor={isLampOn ? '#FFF1CC' : '#CAA472'} />
                  <stop offset="76%" stopColor={isLampOn ? '#B67E32' : '#7C5A32'} />
                  <stop offset="100%" stopColor="#3A230D" />
                </linearGradient>

                <linearGradient id={lampWalnutPlinthId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={isLampOn ? '#3F2819' : '#261810'} />
                  <stop offset="48%" stopColor={isLampOn ? '#26170E' : '#180F0A'} />
                  <stop offset="100%" stopColor="#0E0805" />
                </linearGradient>

                <linearGradient id={lampWalnutSleeveId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#160D08" />
                  <stop offset="36%" stopColor={isLampOn ? '#4E311D' : '#311F13'} />
                  <stop offset="56%" stopColor={isLampOn ? '#623E25' : '#3D2718'} />
                  <stop offset="100%" stopColor="#120A06" />
                </linearGradient>

                <linearGradient id={lampPlinthGlowId} x1="15%" y1="0%" x2="95%" y2="0%">
                  <stop offset="0%" stopColor="#E2B574" stopOpacity="0.14" />
                  <stop offset="58%" stopColor="#FFF0CE" stopOpacity="0.90" />
                  <stop offset="100%" stopColor="#E2B574" stopOpacity="0.22" />
                </linearGradient>
              </defs>

              {/* Offset Gooseneck Multi-Layered Brass Tube (100% open air beneath bulb y = 96..384) */}
              <path
                d={GOOSENECK_PATH}
                fill="none"
                stroke={isLampOn ? '#3A2410' : '#23160B'}
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d={GOOSENECK_PATH}
                fill="none"
                stroke={`url(#${lampBrassTubeId})`}
                strokeWidth="6.8"
                strokeLinecap="round"
              />
              <path
                d={GOOSENECK_PATH}
                fill="none"
                stroke={isLampOn ? '#FFF4D4' : '#CFA876'}
                strokeOpacity={isLampOn ? '0.68' : '0.28'}
                strokeWidth="1.4"
                strokeLinecap="round"
              />

              {/* Turned Walnut Handle Grip & Machined Brass Ferrules on Outer Bend */}
              <rect
                x="53.6"
                y="188"
                width="13.2"
                height="46"
                rx="4.5"
                fill={`url(#${lampWalnutSleeveId})`}
                stroke={isLampOn ? '#8E6943' : '#4A3423'}
                strokeWidth="0.8"
              />
              <line
                x1="54.8"
                y1="203"
                x2="65.6"
                y2="203"
                stroke="#E2B574"
                strokeOpacity={isLampOn ? '0.40' : '0.18'}
                strokeWidth="0.8"
              />
              <line
                x1="54.8"
                y1="219"
                x2="65.6"
                y2="219"
                stroke="#E2B574"
                strokeOpacity={isLampOn ? '0.40' : '0.18'}
                strokeWidth="0.8"
              />
              <rect
                x="52.8"
                y="185.5"
                width="14.8"
                height="4.2"
                rx="1.8"
                fill={`url(#${lampBrassCollarId})`}
                stroke="#2B1A0A"
                strokeWidth="0.55"
              />
              <rect
                x="52.8"
                y="232.3"
                width="14.8"
                height="4.2"
                rx="1.8"
                fill={`url(#${lampBrassCollarId})`}
                stroke="#2B1A0A"
                strokeWidth="0.55"
              />

              {/* Top Pivot Brass Yoke at (180, 27) */}
              <circle
                cx="180"
                cy="26.5"
                r="4.6"
                fill={`url(#${lampBrassCollarId})`}
                stroke="#2B1A0A"
                strokeWidth="0.7"
              />
              <circle cx="180" cy="26.5" r="1.7" fill="#1C1108" />

              {/* Left Base Brass Turret Socket at (116..132, 374..385) */}
              <path
                d="M 114 381 C 114 373, 132 373, 132 381 Z"
                fill={`url(#${lampBrassCollarId})`}
                stroke="#2B1A0A"
                strokeWidth="0.65"
              />
              <rect
                x="111"
                y="380.5"
                width="24"
                height="4"
                rx="1.6"
                fill={`url(#${lampBrassCollarId})`}
                stroke="#2B1A0A"
                strokeWidth="0.6"
              />

              {/* Stepped Walnut & Brushed Brass Plinth (x = 86..250, y = 384..408) */}
              {/* Upper Walnut Deck Cap */}
              <rect
                x="104"
                y="384"
                width="128"
                height="7.5"
                rx="3.2"
                fill={`url(#${lampWalnutPlinthId})`}
                stroke={isLampOn ? '#9E784B' : '#3E2B1D'}
                strokeWidth="0.8"
              />
              {/* Direct Bulb Light Reflection on Upper Walnut Deck */}
              <rect
                x="110"
                y="384.6"
                width="116"
                height="1.8"
                rx="0.9"
                fill={`url(#${lampPlinthGlowId})`}
                opacity={isLampOn ? '0.9' : '0.14'}
              />

              {/* Middle Recessed Brushed Brass Inlay Ring */}
              <rect
                x="97"
                y="391"
                width="142"
                height="5.2"
                rx="2"
                fill={`url(#${lampBrassCollarId})`}
                stroke="#241508"
                strokeWidth="0.65"
              />

              {/* Lower Wide Walnut Plinth Tier */}
              <rect
                x="86"
                y="396"
                width="164"
                height="12"
                rx="4.8"
                fill={`url(#${lampWalnutPlinthId})`}
                stroke={isLampOn ? '#8C6A43' : '#38261A'}
                strokeWidth="0.85"
              />
              {/* Warm Bevel Highlight on Lower Plinth Step */}
              <rect
                x="93"
                y="396.8"
                width="150"
                height="1.4"
                rx="0.7"
                fill={`url(#${lampPlinthGlowId})`}
                opacity={isLampOn ? '0.68' : '0.12'}
              />
            </svg>

            {/* Layer 5 (z-[15]): Feathered Volumetric Light Beam (Optical radial mask feathering, stops cleanly at plinth y = 394) */}
            <div
              aria-hidden="true"
              className={`absolute top-[78px] sm:top-[84px] md:top-[92px] left-1/2 md:left-[180px] -translate-x-1/2 w-[256px] sm:w-[284px] md:w-[304px] h-[175px] md:h-[302px] pointer-events-none z-[15] vaultra-lamp-beam ${
                isLampOn
                  ? 'opacity-100 [transform:scale3d(1,1,1)]'
                  : 'opacity-0 [transform:scale3d(0.95,0.9,1)]'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse 58% 96% at 50% 0%, rgba(250, 222, 172, 0.46) 0%, rgba(226, 181, 116, 0.22) 44%, rgba(168, 108, 42, 0.07) 76%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 68% 98% at 50% 4%, #000 30%, rgba(0,0,0,0.55) 66%, transparent 97%)',
                maskImage:
                  'radial-gradient(ellipse 68% 98% at 50% 4%, #000 30%, rgba(0,0,0,0.55) 66%, transparent 97%)',
              }}
            />

            {/* Layer 6 (z-20): Hinged Lamp Head Wrapper coupled to PullCord physics */}
            <div className="absolute top-[18px] md:top-[24px] left-1/2 md:left-[180px] -translate-x-1/2 z-20">
              <div
                ref={lampHeadRef}
                className="relative w-[144px] sm:w-[160px] md:w-[176px] flex flex-col items-center will-change-transform"
                style={{ transformOrigin: '50% 4px' }}
              >
                {/* Top Machined Brass Swivel Hinge Collar */}
                <div
                  aria-hidden="true"
                  className="w-7 h-2.5 -mb-0.5 rounded-t-md border border-[#9C7348]/60 relative z-20 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, #4D3114 0%, #D69E4E 28%, #FFF0CA 50%, #B57D32 76%, #3A230D 100%)',
                  }}
                />

                {/* Accessible Lamp Shade Switch Button */}
                <button
                  type="button"
                  onClick={toggleLamp}
                  aria-pressed={isLampOn}
                  aria-label={isLampOn ? 'Matikan lampu brankas' : 'Nyalakan lampu brankas'}
                  title="Ketuk kap lampu atau tarik tali saklar"
                  className="group w-full flex flex-col items-center rounded-t-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-4 focus-visible:ring-offset-[#120A06] cursor-pointer touch-manipulation"
                >
                  {/* Atelier Dome Shade (Warm brass rim when lit, ambient contour when dark, zero black block shadow) */}
                  <span
                    className={`block w-full h-[48px] sm:h-[54px] md:h-[58px] rounded-t-full relative overflow-hidden transition-colors duration-300 ${
                      isLampOn
                        ? 'border-t border-[#FAF4EA]/25 border-x border-[#B89264]/45 border-b border-[#F3DEC0]/75'
                        : 'border border-[#8E7458]/35 group-hover:border-[#B89264]/55'
                    }`}
                    style={{
                      background: isLampOn
                        ? 'linear-gradient(180deg, #38291E 0%, #241A12 58%, #17100B 100%)'
                        : 'linear-gradient(180deg, #251B14 0%, #18110C 62%, #100B08 100%)',
                    }}
                  >
                    {/* Upper Crown Specular Sheen */}
                    <span className="block absolute inset-x-6 top-1.5 h-2.5 rounded-t-full bg-gradient-to-b from-[#FAF4EA]/14 to-transparent pointer-events-none" />

                    {/* Lower Inner Brass Lip Reflection */}
                    <span
                      className="block absolute inset-x-0 bottom-0 h-[2px] pointer-events-none"
                      style={{
                        background: isLampOn
                          ? 'linear-gradient(90deg, rgba(226,181,116,0.32) 0%, rgba(255,244,214,0.92) 50%, rgba(226,181,116,0.32) 100%)'
                          : 'linear-gradient(90deg, rgba(142,116,88,0.16) 0%, rgba(184,148,104,0.38) 50%, rgba(142,116,88,0.16) 100%)',
                      }}
                    />
                  </span>

                  {/* Warm Filament Diffuser Lens */}
                  <span
                    className={`block w-[124px] sm:w-[138px] md:w-[152px] h-[11px] sm:h-[12px] md:h-[14px] rounded-full -mt-[5px] sm:-mt-[6px] relative z-20 transition-[box-shadow,border-color] duration-300 ${
                      isLampOn ? 'border border-[#FFF6E0]/90' : 'border border-[#6D533E]/55'
                    }`}
                    style={{
                      background: isLampOn
                        ? 'radial-gradient(ellipse 65% 80% at 50% 42%, #FFFDF7 0%, #FCE3B4 48%, #DF9F4C 86%, #B67629 100%)'
                        : 'radial-gradient(ellipse 65% 80% at 50% 45%, #2A1E16 0%, #1B130E 70%, #120C08 100%)',
                      boxShadow: isLampOn
                        ? '0 4px 18px rgba(248, 211, 148, 0.50), 0 1px 5px rgba(255, 250, 235, 0.62)'
                        : 'inset 0 1px 2px rgba(0, 0, 0, 0.65)',
                    }}
                  />
                </button>

                {/* Signature Elastic Physics Pull Cord flush with right underside rim of shade */}
                <PullCord
                  isLampOn={isLampOn}
                  onToggle={toggleLamp}
                  onPullMove={handlePullMove}
                  className="absolute top-[56px] sm:top-[62px] md:top-[66px] -right-2 sm:-right-1 md:right-0 z-30"
                />
              </div>
            </div>
          </div>

          {/* Unlit Vault Room Prompt Plaque (Collapses on mobile when lit so zero dead gap remains) */}
          <div
            aria-hidden={isLampOn}
            className={`mt-2 md:mt-3 max-w-[296px] sm:max-w-[320px] px-4 py-2.5 rounded-xl bg-[#1A100A]/92 border border-[#8E7458]/45 text-center transition-opacity duration-300 ${
              isLampOn
                ? 'hidden md:block md:opacity-0 pointer-events-none'
                : 'block opacity-100'
            }`}
          >
            <p className="text-xs leading-relaxed text-[#E6D5C1]">
              Ruang brankas masih gelap. Tarik tali saklar atau ketuk kap lampu untuk membuka panel
              masuk.
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Woodcraft Login & Seed Admin Setup Cabinet Card */}
        <div
          aria-hidden={!isLampOn}
          inert={!isLampOn}
          className={`w-full max-w-[436px] vaultra-stage-shift ${
            isLampOn
              ? 'block vaultra-card-reveal md:opacity-100 md:[transform:translate3d(0,0,0)_scale(1)] pointer-events-auto'
              : 'hidden md:block md:opacity-0 md:[transform:translate3d(20px,0,0)_scale(0.985)] pointer-events-none'
          }`}
        >
          <div
            className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-8 overflow-hidden border border-[#E2B574]/55"
            style={{
              backgroundImage: `linear-gradient(145deg, rgba(44, 28, 17, 0.93) 0%, rgba(24, 15, 9, 0.97) 55%, rgba(16, 10, 6, 0.99) 100%), url(${WOOD_MEDIA.oak})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              boxShadow:
                '0 26px 56px -14px rgba(0, 0, 0, 0.88), 0 0 32px -12px rgba(226, 181, 116, 0.14), inset 1px 1px 0 rgba(247, 224, 186, 0.24)',
            }}
          >
            {/* Single Clean Top Woodcraft Crown Strip */}
            <div
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-1.5 border-b border-[#E2B574]/40 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(46, 29, 17, 0.42), rgba(20, 12, 7, 0.68)), url(${WOOD_MEDIA.atelierBanner})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />

            {/* Spaced Inner Brass Hairline Frame (8px below crown strip, never collides with borders or content) */}
            <div
              aria-hidden="true"
              className="absolute inset-3.5 border border-[#E2B574]/16 rounded-[14px] sm:rounded-[18px] pointer-events-none"
            />

            {/* Error Alert Banner */}
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2.5 p-3 mb-4 rounded-xl bg-[#3A1416] border border-[#C95C60] text-[#FDF2F2] text-xs font-medium relative z-10"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-[#F4A5A8]" />
                <span>{error}</span>
              </div>
            )}

            {/* CONDITION 1: SETUP NEW PERMANENT ADMIN */}
            {isSetupAdminStep ? (
              <div className="relative z-10">
                <div className="flex items-start gap-2.5 p-3 mb-4 rounded-xl bg-[#24160D] border border-[#E2B574]/50 text-[#F3DEC0] text-xs">
                  <ShieldAlert className="w-5 h-5 shrink-0 text-[#E2B574] mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="font-semibold text-[#FAF4EA] block mb-0.5">
                      Akun Seed Admin Sementara Aktif
                    </span>
                    Buat akun Admin baru Anda. Akun sementara (
                    <code className="text-[#E2B574] font-mono">admin</code>) akan dihapus otomatis
                    setelah akun baru disimpan.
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
                  <p className="text-xs text-[#E6D5C1] mt-1">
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
                        ref={setupUsernameInputRef}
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
                        className="absolute inset-y-0 right-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#F3DEC0] hover:text-[#FAF4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] rounded-r-xl transition-colors duration-100 cursor-pointer touch-manipulation"
                        aria-label={showNewPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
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
                        {newAdminPassword === newAdminConfirmPassword &&
                        newAdminPassword.length >= 6 ? (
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
                    className="w-full min-h-[48px] py-3 px-4 mt-2 rounded-xl text-xs sm:text-sm font-bold text-[#1A100A] bg-[#E2B574] hover:bg-[#EBC48A] border border-[#F3DEC0]/85 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.7)] active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF4EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C110A] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2 touch-manipulation"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-[#1A100A] border-t-transparent rounded-full animate-spin" />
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
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-semibold text-[#FAF4EA] bg-[#1E130C] hover:bg-[#2F1E13] border border-[#8E7458]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] transition-colors duration-100 cursor-pointer text-center touch-manipulation"
                  >
                    Batal &amp; Keluar Sesi
                  </button>
                </form>
              </div>
            ) : (
              /* CONDITION 2: STANDARD LOGIN FORM */
              <div className="relative z-10">
                <div className="text-center mb-6 pt-1">
                  <div className="flex justify-center mb-3">
                    <VaultraLogo variant="icon" size={50} />
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#FAF4EA]">
                    Masuk ke Brankas
                  </h1>
                  <p className="text-xs sm:text-sm text-[#E6D5C1] mt-1.5">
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
                        className="absolute inset-y-0 right-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#F3DEC0] hover:text-[#FAF4EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] rounded-r-xl transition-colors duration-100 cursor-pointer touch-manipulation"
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[48px] py-3 px-4 mt-2 rounded-xl text-sm font-bold text-[#1A100A] bg-[#E2B574] hover:bg-[#EBC48A] border border-[#F3DEC0]/85 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.7)] active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF4EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C110A] transition-[transform,box-shadow,background-color] duration-150 cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2 touch-manipulation"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-[#1A100A] border-t-transparent rounded-full animate-spin" />
                        <span>Memproses Masuk...</span>
                      </>
                    ) : (
                      <span>Masuk</span>
                    )}
                  </button>

                  {/* Crisp Lightweight SVG Colophon (Pure vector gradient, zero SVG filter overhead) */}
                  <div className="pt-3 flex justify-center items-center">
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
          </div>
        </div>
      </main>

      {/* Subtle Bottom Spacer to Balance Flex-Between Vertical Centering */}
      <div aria-hidden="true" className="h-2 sm:h-4 shrink-0 pointer-events-none" />
    </div>
  );
}
