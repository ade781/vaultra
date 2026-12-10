import React, { useRef, useEffect, useCallback, useId } from 'react';
import PullCord from './PullCord';

/**
 * AtelierLamp - Sculptural Woodcraft & Brushed-Brass Lamp for Vaultra Login
 * - Physical inverse-square distance-based light falloff (brightest at filament, smoothly decaying into dark)
 * - Zero sharp polygonal cutouts, zero heavy SVG filters, zero backdrop-blur
 * - Synchronized with PullCord spring physics & keyboard accessible
 */
export default function AtelierLamp({
  isLampOn,
  onToggle,
  isMobileViewport = false,
}) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');

  const shadeOuterId = `lampShadeOuter_${safeId}`;
  const shadeSpecId = `lampShadeSpec_${safeId}`;
  const shadeRimBounceId = `lampShadeRimBounce_${safeId}`;
  const shadeClipId = `lampShadeClip_${safeId}`;
  const shadeInnerId = `lampShadeInner_${safeId}`;
  const brassGradId = `lampBrass_${safeId}`;
  const brassDarkId = `lampBrassDark_${safeId}`;
  const baseBrassGradId = `lampBaseBrass_${safeId}`;
  const walnutGradId = `lampWalnut_${safeId}`;
  const walnutBottomDarkId = `lampWalnutBottomDark_${safeId}`;
  const bulbGlowId = `lampBulbGlow_${safeId}`;
  const stemGradId = `lampStemGrad_${safeId}`;
  const stemCatchlightId = `lampStemCatchlight_${safeId}`;

  const headPivotRef = useRef(null);
  const pullCordRef = useRef(null);

  const physicsRef = useRef({
    angle: 0,
    angularVel: 0,
    offsetY: 0,
    velY: 0,
    targetAngle: 0,
    targetOffsetY: 0,
    accumulator: 0,
    rafId: null,
    lastTime: 0,
  });

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const applyTransform = useCallback((angle, offsetY) => {
    if (!headPivotRef.current) return;
    if (Math.abs(angle) < 0.004 && Math.abs(offsetY) < 0.02) {
      headPivotRef.current.style.transform = '';
      return;
    }
    headPivotRef.current.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0) rotate(${angle.toFixed(3)}deg)`;
  }, []);

  const startPhysics = useCallback(() => {
    if (prefersReducedMotion()) return;
    const p = physicsRef.current;
    if (p.rafId) return;

    p.lastTime = performance.now();
    p.accumulator = 0;

    const FIXED_DT = 1 / 120;
    const MAX_SUBSTEPS = 4;
    const stiffnessAngle = 185;
    const dampingAngle = 11.2;
    const stiffnessY = 240;
    const dampingY = 15;

    const step = (now) => {
      const dt = Math.min((now - p.lastTime) / 1000, 0.032);
      p.lastTime = now;

      p.accumulator = Math.min(p.accumulator + dt, FIXED_DT * MAX_SUBSTEPS);
      let substeps = 0;
      while (p.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
        const daSub = p.angle - p.targetAngle;
        const aAngle = -stiffnessAngle * daSub - dampingAngle * p.angularVel;
        p.angularVel += aAngle * FIXED_DT;
        p.angle += p.angularVel * FIXED_DT;

        const dySub = p.offsetY - p.targetOffsetY;
        const aY = -stiffnessY * dySub - dampingY * p.velY;
        p.velY += aY * FIXED_DT;
        p.offsetY += p.velY * FIXED_DT;

        p.accumulator -= FIXED_DT;
        substeps++;
      }

      const da = p.angle - p.targetAngle;
      const dy = p.offsetY - p.targetOffsetY;
      applyTransform(p.angle, p.offsetY);

      const moving =
        Math.abs(da) > 0.008 ||
        Math.abs(p.angularVel) > 0.25 ||
        Math.abs(dy) > 0.04 ||
        Math.abs(p.velY) > 0.6;

      if (moving) {
        p.rafId = requestAnimationFrame(step);
      } else {
        p.angle = p.targetAngle;
        p.angularVel = 0;
        p.offsetY = p.targetOffsetY;
        p.velY = 0;
        p.accumulator = 0;
        applyTransform(p.angle, p.offsetY);
        p.rafId = null;
      }
    };

    p.rafId = requestAnimationFrame(step);
  }, [applyTransform, prefersReducedMotion]);

  const handlePullMove = useCallback(
    ({ dx, dy, stretchRatio }) => {
      if (prefersReducedMotion()) return;
      const p = physicsRef.current;
      const torque = stretchRatio * 2.2 + dx * 0.055;
      p.targetAngle = Math.max(-4.2, Math.min(4.2, torque));
      p.targetOffsetY = Math.min(2.2, dy * 0.024);
      startPhysics();
    },
    [prefersReducedMotion, startPhysics]
  );

  const handleImpulse = useCallback(
    ({ angularVel = 52, verticalKick = 26 }) => {
      if (prefersReducedMotion()) return;
      const p = physicsRef.current;
      p.angularVel += angularVel;
      p.velY += verticalKick;
      startPhysics();
    },
    [prefersReducedMotion, startPhysics]
  );

  useEffect(() => {
    const p = physicsRef.current;
    return () => {
      if (p.rafId) cancelAnimationFrame(p.rafId);
    };
  }, []);

  const handleShadeClick = () => {
    handleImpulse({ angularVel: isLampOn ? -68 : 78, verticalKick: 30 });
    pullCordRef.current?.triggerRecoil(isLampOn ? -1 : 1);
    onToggle();
  };

  return (
    <div className="w-full max-w-[280px] sm:max-w-[320px] md:max-w-[260px] lg:max-w-[340px] relative flex flex-col items-center justify-start md:justify-end shrink-0 select-none">
      {/* Layer 1: Wide Inverse-Square Ambient Wall Halo (warm falloff below shade, naturally dim above dome) */}
      <div
        aria-hidden="true"
        className={`absolute -top-16 sm:-top-20 md:-top-28 left-1/2 -translate-x-1/2 w-[540px] sm:w-[680px] md:w-[860px] h-[520px] sm:h-[600px] md:h-[740px] pointer-events-none transition-opacity duration-500 z-0 ${
          isLampOn ? 'opacity-100 vaultra-lamp-ignite' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 46% 44% at 50% 52%, rgba(255, 224, 166, 0.30) 0%, rgba(240, 186, 108, 0.19) 16%, rgba(208, 144, 66, 0.095) 34%, rgba(162, 100, 38, 0.042) 52%, rgba(114, 66, 20, 0.015) 68%, rgba(78, 42, 12, 0.004) 80%, transparent 88%)',
        }}
      />

      {/* Subtle OFF-state inviting ember behind shade */}
      <div
        aria-hidden="true"
        className={`absolute -top-4 sm:-top-6 md:-top-10 left-1/2 -translate-x-1/2 w-72 sm:w-80 h-56 sm:h-64 pointer-events-none transition-opacity duration-500 z-0 ${
          isLampOn ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 44% 42% at 50% 48%, rgba(226, 181, 116, 0.11) 0%, rgba(140, 90, 30, 0.032) 48%, transparent 82%)',
        }}
      />

      {/* Unified Lamp Stage */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Mobile Ceiling Canopy + Braided Drop Cord */}
        <div className="flex md:hidden flex-col items-center pointer-events-none relative z-20 -mb-1">
          <div className="w-12 h-2 rounded-b-full bg-gradient-to-r from-[#2A1C12] via-[#8E6534] to-[#2A1C12] border-b border-[#E2B574]/30" />
          <div className="w-[3px] h-7 sm:h-9 bg-gradient-to-b from-[#1A120C] via-[#3A281B] to-[#6E4D28]" />
        </div>

        {/* Pivoting Lamp Head Assembly */}
        <div
          ref={headPivotRef}
          className="relative z-20 flex flex-col items-center origin-[50%_10px] will-change-transform"
        >
          {/* Layer 2: Conic Optical Beam (apex inside shade cavity, zero horizontal cut along y = 0) */}
          <div
            aria-hidden="true"
            className={`vaultra-lamp-beam absolute top-[40px] sm:top-[46px] md:top-[52px] left-1/2 -translate-x-1/2 origin-top w-[420px] sm:w-[520px] md:w-[640px] h-[300px] sm:h-[350px] md:h-[420px] pointer-events-none z-0 ${
              isLampOn ? 'opacity-100 [transform:scale3d(1,1,1)]' : 'opacity-0 [transform:scale3d(0.92,0.88,1)]'
            }`}
            style={{
              background:
                'conic-gradient(at 50% 0%, transparent 0deg, transparent 116deg, rgba(196, 130, 52, 0.08) 134deg, rgba(238, 182, 102, 0.24) 150deg, rgba(252, 224, 166, 0.44) 166deg, rgba(255, 245, 218, 0.56) 180deg, rgba(252, 224, 166, 0.44) 194deg, rgba(238, 182, 102, 0.24) 210deg, rgba(196, 130, 52, 0.08) 226deg, transparent 244deg, transparent 360deg)',
              maskImage:
                'radial-gradient(ellipse 60% 94% at 50% 6%, black 0%, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.58) 38%, rgba(0,0,0,0.24) 58%, rgba(0,0,0,0.06) 76%, rgba(0,0,0,0.01) 88%, transparent 98%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 60% 94% at 50% 6%, black 0%, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.58) 38%, rgba(0,0,0,0.24) 58%, rgba(0,0,0,0.06) 76%, rgba(0,0,0,0.01) 88%, transparent 98%)',
            }}
          />

          {/* Interactive Sculptural Bell-Dome Shade + Edison Bulb SVG */}
          <button
            type="button"
            onClick={handleShadeClick}
            aria-pressed={isLampOn}
            aria-label={isLampOn ? 'Matikan lampu brankas' : 'Nyalakan lampu brankas'}
            title="Ketuk kap lampu atau tarik tali saklar"
            className="group relative z-20 rounded-t-[96px] rounded-b-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-4 focus-visible:ring-offset-[#120A06] cursor-pointer touch-manipulation"
          >
            <svg
              viewBox="0 0 240 132"
              className="w-[186px] sm:w-[210px] md:w-[236px] h-auto overflow-visible block"
              aria-hidden="true"
            >
              <defs>
                {/* 6-stop anisotropic brushed brass */}
                <linearGradient id={brassGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={isLampOn ? '#3B220B' : '#221509'} />
                  <stop offset="22%" stopColor={isLampOn ? '#B47B30' : '#644522'} />
                  <stop offset="42%" stopColor={isLampOn ? '#FFF2CC' : '#A88352'} />
                  <stop offset="62%" stopColor={isLampOn ? '#D29848' : '#73522C'} />
                  <stop offset="82%" stopColor={isLampOn ? '#523111' : '#2D1C0C'} />
                  <stop offset="100%" stopColor={isLampOn ? '#9A6626' : '#543A1D'} />
                </linearGradient>

                <linearGradient id={brassDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={isLampOn ? '#E8C587' : '#725433'} />
                  <stop offset="55%" stopColor={isLampOn ? '#A8702A' : '#4E371F'} />
                  <stop offset="100%" stopColor={isLampOn ? '#583410' : '#26180C'} />
                </linearGradient>

                <clipPath id={shadeClipId}>
                  <path d="M 98 21 C 54 25, 24 58, 16 96 C 15 101, 18 104, 24 104 L 216 104 C 222 104, 225 101, 224 96 C 216 58, 186 25, 142 21 Z" />
                </clipPath>

                {/* 3D radial dome shading */}
                <radialGradient id={shadeOuterId} cx="38%" cy="26%" r="76%">
                  <stop offset="0%" stopColor={isLampOn ? '#3E2C1F' : '#2A1F17'} />
                  <stop offset="34%" stopColor={isLampOn ? '#23170F' : '#1B130D'} />
                  <stop offset="72%" stopColor="#110B07" />
                  <stop offset="100%" stopColor="#070403" />
                </radialGradient>

                {/* Soft feathered studio specular highlight on dome */}
                <radialGradient id={shadeSpecId} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFF2DA" stopOpacity={isLampOn ? '0.22' : '0.10'} />
                  <stop offset="48%" stopColor="#FFECC8" stopOpacity={isLampOn ? '0.06' : '0.025'} />
                  <stop offset="100%" stopColor="#FFECC8" stopOpacity="0" />
                </radialGradient>

                {/* Warm underside outer rim bounce along dome lip */}
                <linearGradient id={shadeRimBounceId} x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#F0C076" stopOpacity={isLampOn ? '0.22' : '0.04'} />
                  <stop offset="55%" stopColor="#D69A4C" stopOpacity={isLampOn ? '0.07' : '0.01'} />
                  <stop offset="100%" stopColor="#D69A4C" stopOpacity="0" />
                </linearGradient>

                {/* Illuminated brass inner cavity */}
                <radialGradient id={shadeInnerId} cx="50%" cy="38%" r="60%">
                  <stop offset="0%" stopColor={isLampOn ? '#FFFDF6' : '#312319'} />
                  <stop offset="38%" stopColor={isLampOn ? '#FAD288' : '#20160F'} />
                  <stop offset="74%" stopColor={isLampOn ? '#BA7224' : '#140D09'} />
                  <stop offset="100%" stopColor={isLampOn ? '#4D2808' : '#0C0805'} />
                </radialGradient>

                {/* Translucent Edison bulb glass glow */}
                <radialGradient id={bulbGlowId} cx="50%" cy="46%" r="54%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isLampOn ? '0.96' : '0.10'} />
                  <stop offset="38%" stopColor="#FFEBBA" stopOpacity={isLampOn ? '0.86' : '0.05'} />
                  <stop offset="74%" stopColor="#E5A042" stopOpacity={isLampOn ? '0.46' : '0.02'} />
                  <stop offset="100%" stopColor="#B86D1E" stopOpacity={isLampOn ? '0.20' : '0.01'} />
                </radialGradient>
              </defs>

              {/* Top Turned Brass Finial Assembly */}
              <rect x="111" y="2" width="18" height="9" rx="4.5" fill={`url(#${brassGradId})`} />
              <line
                x1="114.5"
                y1="3.4"
                x2="124"
                y2="3.4"
                stroke={isLampOn ? 'rgba(255, 246, 224, 0.62)' : 'rgba(186, 150, 104, 0.25)'}
                strokeWidth="0.8"
                strokeLinecap="round"
              />
              <path
                d="M 103 11 C 103 8.5, 137 8.5, 137 11 L 140 20 C 140 22, 100 22, 100 20 Z"
                fill={`url(#${brassGradId})`}
              />
              <rect x="98" y="18" width="44" height="3.5" rx="1.75" fill={`url(#${brassDarkId})`} />
              <line
                x1="101"
                y1="21.6"
                x2="139"
                y2="21.6"
                stroke="rgba(4, 2, 1, 0.72)"
                strokeWidth="1"
                strokeLinecap="round"
              />

              {/* 3D Sculpted Bell-Dome Outer Shell (clipped cleanly, zero contour outline) */}
              <g clipPath={`url(#${shadeClipId})`}>
                <path
                  d="M 98 21 C 54 25, 24 58, 16 96 C 15 101, 18 104, 24 104 L 216 104 C 222 104, 225 101, 224 96 C 216 58, 186 25, 142 21 Z"
                  fill={`url(#${shadeOuterId})`}
                />
                <ellipse
                  cx="74"
                  cy="54"
                  rx="46"
                  ry="20"
                  transform="rotate(-34 74 54)"
                  fill={`url(#${shadeSpecId})`}
                />
                <rect x="14" y="95" width="212" height="10" fill={`url(#${shadeRimBounceId})`} />
              </g>

              {/* Rolled Anisotropic Brass Lip & Illuminated Inner Cavity */}
              <ellipse cx="120" cy="104" rx="104" ry="16" fill={`url(#${brassGradId})`} />
              <ellipse cx="120" cy="104.5" rx="98" ry="13" fill={`url(#${shadeInnerId})`} />

              {/* Dark Bronze Socket Riser & Threaded E27 Brass Socket */}
              <rect x="115" y="83" width="10" height="7" rx="1.5" fill="#1C110A" />
              <path
                d="M 111.5 88.5 C 111.5 87.2, 128.5 87.2, 128.5 88.5 L 128 92 L 112 92 Z"
                fill={`url(#${brassGradId})`}
              />
              <path d="M 112.5 92 L 127.5 92 L 126 101 L 114 101 Z" fill={`url(#${brassDarkId})`} />
              <line x1="113.2" y1="95" x2="126.8" y2="95" stroke="#3A210B" strokeWidth="0.9" strokeLinecap="round" />
              <line x1="113.8" y1="98" x2="126.2" y2="98" stroke="#3A210B" strokeWidth="0.9" strokeLinecap="round" />

              {/* Edison Bulb Glass Envelope */}
              <path
                d="M 114 100 C 107 104, 106 116, 114 121 C 117.5 123, 122.5 123, 126 121 C 134 116, 133 104, 126 100 Z"
                fill={`url(#${bulbGlowId})`}
                stroke={isLampOn ? 'rgba(255, 234, 190, 0.42)' : 'rgba(186, 148, 102, 0.26)'}
                strokeWidth="0.75"
              />

              {/* Dual-Layer Tungsten Filament */}
              {isLampOn && (
                <path
                  d="M 117.2 101 L 117.8 111.5 Q 120 116.5 122.2 111.5 L 122.8 101"
                  fill="none"
                  stroke="#FFB84D"
                  strokeWidth="2.6"
                  strokeOpacity="0.48"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              <path
                d="M 117.2 101 L 117.8 111.5 Q 120 116.5 122.2 111.5 L 122.8 101"
                fill="none"
                stroke={isLampOn ? '#FFFFFF' : '#8C6638'}
                strokeWidth={isLampOn ? '1.15' : '0.95'}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={isLampOn ? '1' : '0.62'}
              />

              {/* Subtle Glass Specular Crescent */}
              <path
                d="M 113.4 103.5 C 110.2 106.5, 109.8 112.2, 112.4 116.4"
                fill="none"
                stroke={isLampOn ? 'rgba(255, 252, 244, 0.56)' : 'rgba(240, 214, 176, 0.24)'}
                strokeWidth="1.1"
                strokeLinecap="round"
              />

              {/* Brass Pull-Cord Grommet */}
              <circle
                cx="176"
                cy="109"
                r="4"
                fill={`url(#${brassGradId})`}
                stroke="#2A1B10"
                strokeWidth="0.9"
              />
              <circle cx="176" cy="109" r="1.4" fill="#160E09" />
            </svg>
          </button>

          {/* Layer 3: Intense Near-Field Bulb Core Bloom (contained strictly inside brass rim span) */}
          <div
            aria-hidden="true"
            className={`absolute top-[78px] sm:top-[88px] md:top-[98px] left-1/2 -translate-x-1/2 origin-top w-36 sm:w-44 md:w-48 h-20 rounded-full pointer-events-none transition-opacity duration-300 z-10 ${
              isLampOn ? 'opacity-100 vaultra-lamp-ignite' : 'opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(ellipse 48% 46% at 50% 42%, rgba(255, 250, 236, 0.78) 0%, rgba(250, 214, 146, 0.40) 26%, rgba(224, 166, 86, 0.14) 52%, rgba(168, 108, 42, 0.035) 72%, transparent 88%)',
            }}
          />

          <PullCord
            ref={pullCordRef}
            isLampOn={isLampOn}
            onToggle={onToggle}
            onPullMove={handlePullMove}
            onImpulse={handleImpulse}
            restLength={isMobileViewport ? 46 : 74}
            className="top-[80%] left-[73.3%] -translate-x-1/2"
          />
        </div>

        {/* Desktop Standing Atelier Stem & Stepped Walnut-Brass Base */}
        <div className="hidden md:flex flex-col items-center relative z-10 -mt-5 pointer-events-none">
          {/* Layer A: Outer Warm Ambient Floor Bounce (occluded under plinth, glowing around perimeter) */}
          <div
            aria-hidden="true"
            className={`vaultra-lamp-pool absolute -bottom-[26px] left-1/2 -translate-x-1/2 w-[380px] h-[72px] pointer-events-none z-0 ${
              isLampOn ? 'opacity-100 [transform:scale3d(1,1,1)]' : 'opacity-0 [transform:scale3d(0.86,0.86,1)]'
            }`}
            style={{
              background:
                'radial-gradient(ellipse 48% 46% at 50% 50%, rgba(10, 5, 2, 0.14) 0%, rgba(16, 8, 4, 0.10) 20%, rgba(236, 178, 98, 0.24) 36%, rgba(188, 122, 48, 0.12) 54%, rgba(124, 72, 24, 0.032) 74%, transparent 94%)',
            }}
          />

          {/* Layer B: Grounded Elliptical Cast Shadow (deeper when overhead lamp is ON) */}
          <div
            aria-hidden="true"
            className="absolute -bottom-[15px] left-1/2 -translate-x-1/2 w-[238px] h-[34px] pointer-events-none z-[2] transition-opacity duration-500"
            style={{
              background: isLampOn
                ? 'radial-gradient(ellipse 50% 48% at 50% 44%, rgba(2, 1, 0, 0.92) 0%, rgba(4, 2, 1, 0.72) 38%, rgba(6, 3, 1, 0.34) 64%, rgba(8, 4, 2, 0.09) 82%, transparent 96%)'
                : 'radial-gradient(ellipse 50% 48% at 50% 44%, rgba(3, 1, 0, 0.72) 0%, rgba(5, 2, 1, 0.42) 48%, rgba(7, 3, 1, 0.12) 76%, transparent 94%)',
            }}
          />

          {/* Layer C: Razor-Tight Contact Occlusion Crease directly along plinth underside */}
          <div
            aria-hidden="true"
            className="absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-[166px] h-[13px] pointer-events-none z-[4]"
            style={{
              background:
                'radial-gradient(ellipse 49% 46% at 50% 48%, rgba(0, 0, 0, 0.98) 0%, rgba(2, 1, 0, 0.88) 48%, rgba(5, 2, 1, 0.36) 76%, transparent 96%)',
            }}
          />

          <svg
            viewBox="0 0 180 268"
            className="w-[180px] h-auto overflow-visible block relative z-10"
            aria-hidden="true"
          >
            <defs>
              {/* Self-contained 6-stop anisotropic brushed brass for column fittings */}
              <linearGradient id={baseBrassGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isLampOn ? '#3B220B' : '#221509'} />
                <stop offset="22%" stopColor={isLampOn ? '#B47B30' : '#644522'} />
                <stop offset="42%" stopColor={isLampOn ? '#FFF2CC' : '#A88352'} />
                <stop offset="62%" stopColor={isLampOn ? '#D29848' : '#73522C'} />
                <stop offset="82%" stopColor={isLampOn ? '#523111' : '#2D1C0C'} />
                <stop offset="100%" stopColor={isLampOn ? '#9A6626' : '#543A1D'} />
              </linearGradient>

              {/* Cylindrical warm bronze column shading */}
              <linearGradient id={stemGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0D0805" />
                <stop offset="24%" stopColor={isLampOn ? '#2E1E13' : '#1E140E'} />
                <stop offset="42%" stopColor={isLampOn ? '#6C4C2E' : '#38281D'} />
                <stop offset="64%" stopColor="#21160F" />
                <stop offset="86%" stopColor="#0F0906" />
                <stop offset="100%" stopColor="#080503" />
              </linearGradient>

              {/* Distance-attenuated top-down inverse-square catchlight along column */}
              <linearGradient id={stemCatchlightId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF0CE" stopOpacity={isLampOn ? '0.56' : '0'} />
                <stop offset="20%" stopColor="#F5CD88" stopOpacity={isLampOn ? '0.28' : '0'} />
                <stop offset="48%" stopColor="#D69A4C" stopOpacity={isLampOn ? '0.10' : '0'} />
                <stop offset="76%" stopColor="#9C6424" stopOpacity={isLampOn ? '0.025' : '0'} />
                <stop offset="100%" stopColor="#6E4214" stopOpacity="0" />
              </linearGradient>

              {/* Turned walnut horizontal shading */}
              <linearGradient id={walnutGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#160D08" />
                <stop offset="28%" stopColor={isLampOn ? '#563621' : '#342115'} />
                <stop offset="52%" stopColor={isLampOn ? '#3E2617' : '#261810'} />
                <stop offset="80%" stopColor="#1B100A" />
                <stop offset="100%" stopColor="#0E0805" />
              </linearGradient>

              {/* Smooth bottom-lip darkening melting tier 2 underside into contact occlusion */}
              <linearGradient id={walnutBottomDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#080402" stopOpacity="0" />
                <stop offset="62%" stopColor="#080402" stopOpacity="0" />
                <stop offset="86%" stopColor="#080402" stopOpacity="0.68" />
                <stop offset="100%" stopColor="#080402" stopOpacity="0.96" />
              </linearGradient>
            </defs>

            {/* Tapered Cylindrical Bronze Stem */}
            <path d="M 86 0 L 94 0 L 95.5 232 L 84.5 232 Z" fill={`url(#${stemGradId})`} />

            {/* Smooth Inverse-Square Vertical Catchlight */}
            <path d="M 87.2 0 L 92.8 0 L 93.4 224 L 86.6 224 Z" fill={`url(#${stemCatchlightId})`} />

            {/* Mid Brass Ring + Top-Bevel Highlight + Underside Cast Shadow */}
            <rect x="83" y="188" width="14" height="6" rx="2" fill={`url(#${baseBrassGradId})`} />
            <line
              x1="84.5"
              y1="188.5"
              x2="95.5"
              y2="188.5"
              stroke={isLampOn ? 'rgba(255, 245, 218, 0.72)' : 'rgba(180, 142, 96, 0.26)'}
              strokeWidth="0.7"
              strokeLinecap="round"
            />
            <line
              x1="84.5"
              y1="194.5"
              x2="95.5"
              y2="194.5"
              stroke="rgba(4, 2, 1, 0.78)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />

            {/* Flared Lower Brass Collar + Top-Bevel Specular Highlight */}
            <path
              d="M 74 226 C 74 222, 106 222, 106 226 L 112 238 L 68 238 Z"
              fill={`url(#${baseBrassGradId})`}
            />
            <path
              d="M 76.5 224.5 Q 90 223.2 103.5 224.5"
              fill="none"
              stroke={isLampOn ? 'rgba(255, 244, 216, 0.68)' : 'rgba(180, 142, 96, 0.24)'}
              strokeWidth="0.8"
              strokeLinecap="round"
            />

            {/* Walnut Plinth Tier 1 (top-only warm catchlight bevel, zero surrounding outline) */}
            <rect x="36" y="237" width="108" height="10" rx="5" fill={`url(#${walnutGradId})`} />
            <path
              d="M 41 237.6 L 139 237.6"
              fill="none"
              stroke={isLampOn ? 'rgba(255, 224, 168, 0.52)' : 'rgba(196, 158, 114, 0.18)'}
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            {/* Contact Shadow from Brass Collar onto Tier 1 */}
            <ellipse cx="90" cy="238.5" rx="23" ry="1.4" fill="rgba(4, 2, 1, 0.76)" />

            {/* Walnut Plinth Tier 2 (smooth bottom-edge darkening into #080402 Contact Occlusion) */}
            <path
              d="M 22 246 C 22 243, 158 243, 158 246 L 164 257 C 164 261, 159 263.5, 152 264 Q 90 267.5 28 264 C 21 263.5, 16 261, 16 257 Z"
              fill={`url(#${walnutGradId})`}
            />
            <path
              d="M 22 246 C 22 243, 158 243, 158 246 L 164 257 C 164 261, 159 263.5, 152 264 Q 90 267.5 28 264 C 21 263.5, 16 261, 16 257 Z"
              fill={`url(#${walnutBottomDarkId})`}
            />

            {/* Top-Only Warm Catchlight Bevel on Tier 2 */}
            <path
              d="M 25 245.5 Q 90 244.4 155 245.5"
              fill="none"
              stroke={isLampOn ? 'rgba(248, 212, 152, 0.44)' : 'rgba(186, 148, 106, 0.15)'}
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Soft Contact Shadow from Tier 1 onto Tier 2 */}
            <ellipse cx="90" cy="246.5" rx="55" ry="2.0" fill="rgba(4, 2, 1, 0.72)" />

            {/* Subtle Upper Chamfer Sheen */}
            <path
              d="M 32 252.5 Q 90 254.2 148 252.5"
              fill="none"
              stroke={isLampOn ? 'rgba(243, 214, 168, 0.16)' : 'rgba(243, 222, 192, 0.06)'}
              strokeWidth="0.75"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* Quiet Desktop OFF-State Interaction Cue */}
      <p
        aria-hidden={isLampOn}
        className={`hidden md:block relative z-20 h-5 mt-4 text-center text-xs font-medium text-[#E2B574]/90 transition-opacity duration-300 select-none ${
          isLampOn ? 'opacity-0 pointer-events-none' : 'opacity-100 vaultra-cord-hint'
        }`}
      >
        Tarik tali kuningan atau ketuk kap lampu untuk menyalakan
      </p>
    </div>
  );
}
