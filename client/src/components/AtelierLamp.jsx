import React, { useRef, useEffect, useCallback, useId } from 'react';
import PullCord from './PullCord';

/**
 * AtelierLamp - Sculptural Woodcraft & Brushed-Brass Lamp for Vaultra Login
 * - Pure lightweight SVG + GPU-composited opacity/transform animations (zero heavy blur/SVG filters)
 * - Desktop: Standing atelier floor/desk lamp where the shade head pivots naturally at the brass swivel joint
 * - Mobile: Compact ceiling pendant lamp that sways gently from the canopy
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
  const shadeInnerId = `lampShadeInner_${safeId}`;
  const brassGradId = `lampBrass_${safeId}`;
  const brassDarkId = `lampBrassDark_${safeId}`;
  const walnutGradId = `lampWalnut_${safeId}`;
  const bulbGlowId = `lampBulbGlow_${safeId}`;
  const coneGradId = `lampConeGrad_${safeId}`;
  const stemGradId = `lampStemGrad_${safeId}`;

  const headPivotRef = useRef(null);
  const pullCordRef = useRef(null);

  // Damped harmonic oscillator (dt-invariant) for lamp head swivel (desktop) / pendant sway (mobile)
  const physicsRef = useRef({
    angle: 0,
    angularVel: 0, // deg/s
    offsetY: 0,
    velY: 0, // px/s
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
      // Right-mounted pull cord tilts shade gently without shifting the grommet excessively under pointer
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
      {/* Layer 1: Warm Ambient Wall Halo (generous bounds + strict no-clip radial math) */}
      <div
        aria-hidden="true"
        className={`absolute -top-20 sm:-top-24 md:-top-40 left-1/2 -translate-x-1/2 w-[420px] sm:w-[540px] md:w-[680px] h-[440px] sm:h-[500px] md:h-[640px] pointer-events-none transition-opacity duration-500 z-0 ${
          isLampOn ? 'opacity-100 vaultra-lamp-ignite' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 45% 42% at 50% 44%, rgba(250, 212, 144, 0.28) 0%, rgba(224, 166, 86, 0.14) 28%, rgba(164, 108, 42, 0.05) 54%, rgba(118, 70, 22, 0.012) 72%, transparent 86%)',
        }}
      />

      {/* Subtle OFF-state inviting ember behind shade (strict no-clip bounds) */}
      <div
        aria-hidden="true"
        className={`absolute -top-4 sm:-top-6 md:-top-10 left-1/2 -translate-x-1/2 w-72 sm:w-80 h-56 sm:h-64 pointer-events-none transition-opacity duration-500 z-0 ${
          isLampOn ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 44% 42% at 50% 48%, rgba(226, 181, 116, 0.11) 0%, rgba(140, 90, 30, 0.035) 50%, transparent 84%)',
        }}
      />

      {/* Unified Lamp Stage */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Mobile Ceiling Canopy + Braided Drop Cord */}
        <div className="flex md:hidden flex-col items-center pointer-events-none relative z-20 -mb-1">
          <div className="w-12 h-2 rounded-b-full bg-gradient-to-r from-[#2A1C12] via-[#8E6534] to-[#2A1C12] border-b border-[#E2B574]/30" />
          <div className="w-[3px] h-7 sm:h-9 bg-gradient-to-b from-[#1A120C] via-[#3A281B] to-[#6E4D28]" />
        </div>

        {/* Pivoting Lamp Head Assembly (Swivels from top brass joint!) */}
        <div
          ref={headPivotRef}
          className="relative z-20 flex flex-col items-center origin-[50%_10px] will-change-transform"
        >
          {/* Layer 2: Soft Organic Volumetric Light Cone (origin-top so ignition expands naturally from bulb) */}
          <div
            aria-hidden="true"
            className={`absolute top-[74px] sm:top-[82px] md:top-[92px] left-1/2 -translate-x-1/2 origin-top w-[300px] sm:w-[360px] md:w-[440px] h-[220px] sm:h-[250px] md:h-[304px] pointer-events-none transition-opacity duration-500 z-0 ${
              isLampOn ? 'opacity-100 vaultra-lamp-ignite' : 'opacity-0'
            }`}
          >
            <svg
              viewBox="0 0 440 360"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
            >
              <defs>
                <radialGradient id={coneGradId} cx="50%" cy="0%" r="86%" fx="50%" fy="2%">
                  <stop offset="0%" stopColor="#FFF6DF" stopOpacity="0.54" />
                  <stop offset="20%" stopColor="#F2C884" stopOpacity="0.28" />
                  <stop offset="48%" stopColor="#CE9244" stopOpacity="0.11" />
                  <stop offset="74%" stopColor="#9A6424" stopOpacity="0.028" />
                  <stop offset="94%" stopColor="#8C5A1E" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path
                d="M 148 0 Q 220 -8 292 0 C 352 92, 412 222, 440 360 L 0 360 C 28 222, 88 92, 148 0 Z"
                fill={`url(#${coneGradId})`}
              />
            </svg>
          </div>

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
                {/* Brushed Warm Brass */}
                <linearGradient id={brassGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={isLampOn ? '#8C5A1E' : '#4E351B'} />
                  <stop offset="32%" stopColor={isLampOn ? '#F5DCAC' : '#967144'} />
                  <stop offset="56%" stopColor={isLampOn ? '#DFAA5A' : '#73532D'} />
                  <stop offset="100%" stopColor={isLampOn ? '#6B4214' : '#362312'} />
                </linearGradient>

                {/* Antique Brass Accent */}
                <linearGradient id={brassDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={isLampOn ? '#F3D8A4' : '#7A5B37'} />
                  <stop offset="100%" stopColor={isLampOn ? '#7A4C18' : '#362312'} />
                </linearGradient>

                {/* Matte Espresso / Smoked-Walnut Bell Shade Outer */}
                <linearGradient id={shadeOuterId} x1="12%" y1="0%" x2="88%" y2="100%">
                  <stop offset="0%" stopColor={isLampOn ? '#433124' : '#2C211A'} />
                  <stop offset="38%" stopColor={isLampOn ? '#281C14' : '#1D1510'} />
                  <stop offset="78%" stopColor="#150F0B" />
                  <stop offset="100%" stopColor="#0D0906" />
                </linearGradient>

                {/* Warm Gold-Lined Inner Reflector */}
                <radialGradient id={shadeInnerId} cx="50%" cy="42%" r="58%">
                  <stop offset="0%" stopColor={isLampOn ? '#FFF8E6' : '#35261B'} />
                  <stop offset="45%" stopColor={isLampOn ? '#F3C87E' : '#241911'} />
                  <stop offset="82%" stopColor={isLampOn ? '#B8782E' : '#17100B'} />
                  <stop offset="100%" stopColor={isLampOn ? '#7A4816' : '#110B08'} />
                </radialGradient>

                {/* Incandescent Edison Bulb Glow */}
                <radialGradient id={bulbGlowId} cx="50%" cy="48%" r="52%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isLampOn ? '1' : '0.08'} />
                  <stop offset="48%" stopColor="#FFE9B5" stopOpacity={isLampOn ? '0.92' : '0.04'} />
                  <stop offset="100%" stopColor="#E6A445" stopOpacity={isLampOn ? '0.28' : '0'} />
                </radialGradient>
              </defs>

              {/* 1. Brass Swivel Crown & Neck Collar */}
              <rect
                x="111"
                y="2"
                width="18"
                height="9"
                rx="4.5"
                fill={`url(#${brassGradId})`}
              />
              <path
                d="M 103 11 C 103 8.5, 137 8.5, 137 11 L 140 20 C 140 22, 100 22, 100 20 Z"
                fill={`url(#${brassGradId})`}
              />
              {/* Subtle Brass Ring */}
              <rect
                x="98"
                y="18"
                width="44"
                height="3.5"
                rx="1.75"
                fill={`url(#${brassDarkId})`}
              />

              {/* 2. Sculptural Bell-Dome Shade Outer Shell */}
              <path
                d="M 98 21 C 54 25, 24 58, 16 96 C 15 101, 18 104, 24 104 L 216 104 C 222 104, 225 101, 224 96 C 216 58, 186 25, 142 21 Z"
                fill={`url(#${shadeOuterId})`}
                stroke={isLampOn ? 'rgba(243, 222, 192, 0.28)' : 'rgba(243, 222, 192, 0.14)'}
                strokeWidth="1.2"
              />

              {/* Soft Specular Highlight Curve on Left Shoulder */}
              <path
                d="M 94 27 C 62 34, 40 60, 32 88"
                fill="none"
                stroke={isLampOn ? 'rgba(255, 244, 222, 0.22)' : 'rgba(255, 244, 222, 0.12)'}
                strokeWidth="4"
                strokeLinecap="round"
              />

              {/* Rolled Brushed-Brass Lower Rim */}
              <ellipse
                cx="120"
                cy="104"
                rx="104"
                ry="16"
                fill={`url(#${brassGradId})`}
              />

              {/* 3. Inner Gold-Lined Reflector Opening */}
              <ellipse
                cx="120"
                cy="104.5"
                rx="98"
                ry="13"
                fill={`url(#${shadeInnerId})`}
                stroke={isLampOn ? '#FCE7C0' : '#3B2A1E'}
                strokeWidth="0.9"
              />

              {/* 4. Brass Bulb Socket Base Inside Shade */}
              <path
                d="M 112 92 L 128 92 L 126 101 L 114 101 Z"
                fill={`url(#${brassDarkId})`}
              />

              {/* 5. Exposed Edison Glass Bulb & Tungsten Filament */}
              <path
                d="M 114 100 C 107 104, 106 116, 114 121 C 117.5 123, 122.5 123, 126 121 C 134 116, 133 104, 126 100 Z"
                fill={`url(#${bulbGlowId})`}
                stroke={isLampOn ? '#FFF4D4' : 'rgba(226, 181, 116, 0.35)'}
                strokeWidth="1.1"
              />
              {/* Hairpin Tungsten Filament */}
              <path
                d="M 117.5 101 L 118 112 Q 120 116 122 112 L 122.5 101"
                fill="none"
                stroke={isLampOn ? '#FFFFFF' : '#9E733B'}
                strokeWidth={isLampOn ? '1.6' : '1.1'}
                strokeLinecap="round"
                opacity={isLampOn ? '1' : '0.65'}
              />

              {/* 6. Brass Pull-Chain Grommet (Exact anchor point for PullCord at x=176, y=109) */}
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

          {/* Layer 3: Immediate Warm Bulb Bloom right under Edison glass */}
          <div
            aria-hidden="true"
            className={`absolute top-[74px] sm:top-[84px] md:top-[94px] left-1/2 -translate-x-1/2 origin-top w-44 sm:w-52 md:w-56 h-16 rounded-full pointer-events-none transition-opacity duration-300 z-10 ${
              isLampOn ? 'opacity-100 vaultra-lamp-ignite' : 'opacity-0'
            }`}
            style={{
              background:
                'radial-gradient(ellipse at 50% 35%, rgba(255, 245, 218, 0.65) 0%, rgba(235, 188, 114, 0.28) 48%, transparent 78%)',
            }}
          />

          {/* Signature Elastic Pull Cord — Anchored precisely to Brass Grommet (73.3% X, 82.5% Y of shade SVG) */}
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

        {/* Desktop Standing Atelier Stem & Stepped Walnut-Brass Base (Stationary, grounded) */}
        <div className="hidden md:flex flex-col items-center relative z-10 -mt-5 pointer-events-none">
          {/* Unified 3-Layer Ground Plane tucked flush behind base foot (y ≈ 264px) */}
          <div
            aria-hidden="true"
            className="absolute -bottom-11 left-1/2 -translate-x-1/2 w-[380px] h-[96px] flex items-center justify-center pointer-events-none z-0"
          >
            {/* 1. Wide Feathered Warm Floor Light Spill (catches downward light cone seamlessly) */}
            <div
              className={`absolute inset-0 transition-opacity duration-500 ${
                isLampOn ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                background:
                  'radial-gradient(ellipse 46% 44% at 50% 50%, rgba(242, 198, 126, 0.28) 0%, rgba(206, 146, 68, 0.14) 30%, rgba(140, 88, 30, 0.045) 58%, transparent 86%)',
              }}
            />

            {/* 2. Soft Ambient Floor Penumbra (grounds pedestal into surface in ON & OFF states) */}
            <div
              className="absolute w-[228px] h-[36px]"
              style={{
                background:
                  'radial-gradient(ellipse 46% 44% at 50% 50%, rgba(4, 2, 1, 0.64) 0%, rgba(6, 3, 1, 0.28) 46%, rgba(8, 4, 2, 0.06) 72%, transparent 88%)',
              }}
            />

            {/* 3. Tight Contact Occlusion Shadow (hugs 148px pedestal footprint with zero gap) */}
            <div
              className="absolute w-[156px] h-[14px] -translate-y-[2px]"
              style={{
                background:
                  'radial-gradient(ellipse 48% 45% at 50% 50%, rgba(2, 1, 0, 0.94) 0%, rgba(4, 2, 1, 0.68) 44%, rgba(6, 3, 1, 0.22) 72%, transparent 92%)',
              }}
            />
          </div>

          <svg
            viewBox="0 0 180 268"
            className="w-[180px] h-auto overflow-visible block relative z-10"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={stemGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#120C08" />
                <stop offset="38%" stopColor={isLampOn ? '#5B4028' : '#30231A'} />
                <stop offset="65%" stopColor="#1C140F" />
                <stop offset="100%" stopColor="#0A0705" />
              </linearGradient>

              <linearGradient id={walnutGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1A100A" />
                <stop offset="30%" stopColor={isLampOn ? '#543520' : '#352216'} />
                <stop offset="55%" stopColor={isLampOn ? '#3D2516' : '#261810'} />
                <stop offset="100%" stopColor="#120B07" />
              </linearGradient>
            </defs>

            {/* Tapered Matte-Espresso Column */}
            <path
              d="M 86 0 L 94 0 L 95.5 232 L 84.5 232 Z"
              fill={`url(#${stemGradId})`}
            />

            {/* Top-Down Warm Catchlight on Column when ON */}
            <path
              d="M 87.5 0 L 92.5 0 L 93 170 L 87 170 Z"
              fill={isLampOn ? 'rgba(248, 214, 152, 0.32)' : 'transparent'}
            />

            {/* Decorative Mid-Stem Brass Ring */}
            <rect
              x="83"
              y="188"
              width="14"
              height="6"
              rx="2"
              fill={`url(#${brassGradId})`}
            />

            {/* Base Brass Collar */}
            <path
              d="M 74 226 C 74 222, 106 222, 106 226 L 112 238 L 68 238 Z"
              fill={`url(#${brassGradId})`}
            />

            {/* Upper Stepped Walnut Plinth */}
            <rect
              x="36"
              y="237"
              width="108"
              height="10"
              rx="5"
              fill={`url(#${walnutGradId})`}
              stroke={isLampOn ? 'rgba(242, 200, 132, 0.45)' : 'rgba(242, 200, 132, 0.14)'}
              strokeWidth="1"
            />

            {/* Flush Underside Contact Rim behind pedestal foot */}
            <ellipse
              cx="90"
              cy="264.5"
              rx="71"
              ry="3.2"
              fill="rgba(3, 1, 0, 0.78)"
            />

            {/* Weighted Base Pedestal with gentle 3D perspective foot curve */}
            <path
              d="M 22 246 C 22 243, 158 243, 158 246 L 164 257 C 164 261, 159 263.5, 152 264 Q 90 267.5 28 264 C 21 263.5, 16 261, 16 257 Z"
              fill={`url(#${walnutGradId})`}
              stroke={isLampOn ? 'rgba(226, 181, 116, 0.38)' : 'rgba(226, 181, 116, 0.12)'}
              strokeWidth="1"
            />

            {/* Subtle Brass Hairline Trim on Base */}
            <path
              d="M 28 255 Q 90 257.2 152 255"
              fill="none"
              stroke={isLampOn ? 'rgba(243, 222, 192, 0.45)' : 'rgba(243, 222, 192, 0.14)'}
              strokeWidth="1"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* Quiet Desktop OFF-State Interaction Cue (Fixed height so lamp never shifts) */}
      <p
        aria-hidden={isLampOn}
        className={`hidden md:block relative z-20 h-5 mt-4 text-center text-xs font-medium text-[#E2B574]/90 transition-opacity duration-300 select-none ${
          isLampOn
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100 vaultra-cord-hint'
        }`}
      >
        Tarik tali kuningan atau ketuk kap lampu untuk menyalakan
      </p>
    </div>
  );
}
