import React, { useId } from 'react';

/**
 * LampStandSvg - Desktop Brushed-Brass Swan-Neck Bridge Arm, Yoke Clevis & 2-Tier Turned Walnut Plinth
 * Shares identical 240-unit width scaling (w-[236px]) with LampShadeSvg so the clevis yoke cradles
 * the (120, 11.5) swivel ball-knuckle 1:1 while keeping the Edison bulb unobstructed in open air.
 */
export default function LampStandSvg({ isLampOn, stemCatchRef, floorPoolRef }) {
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');

  const armBrassId = `standArmBrass_${safeId}`;
  const baseBrassId = `standBaseBrass_${safeId}`;
  const brassDarkId = `standBrassDark_${safeId}`;
  const stemGradId = `standStemGrad_${safeId}`;
  const stemCatchId = `standStemCatch_${safeId}`;
  const walnutGradId = `standWalnut_${safeId}`;
  const walnutBottomDarkId = `standWalnutBottom_${safeId}`;

  return (
    <div className="hidden md:flex flex-col items-center relative z-10 -mt-[133.7px] pointer-events-none">
      {/* Layer A: Dynamic Shifting Ambient Floor Light Bounce */}
      <div
        ref={floorPoolRef}
        aria-hidden="true"
        className="absolute -bottom-[26px] left-1/2 -translate-x-1/2 w-[380px] h-[72px] pointer-events-none z-0 will-change-transform"
        style={{
          opacity: isLampOn ? 0.94 : 0,
          background:
            'radial-gradient(ellipse 48% 46% at 50% 50%, rgba(10, 5, 2, 0.14) 0%, rgba(16, 8, 4, 0.10) 20%, rgba(236, 178, 98, 0.25) 36%, rgba(188, 122, 48, 0.12) 54%, rgba(124, 72, 24, 0.032) 74%, transparent 94%)',
        }}
      />

      {/* Layer B: Grounded Elliptical Cast Shadow */}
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
        viewBox="0 0 240 388"
        className="w-[236px] h-auto overflow-visible block relative z-10"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={armBrassId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isLampOn ? '#FFF2CC' : '#A6804F'} />
            <stop offset="45%" stopColor={isLampOn ? '#CA9345' : '#6F502A'} />
            <stop offset="100%" stopColor="#3B240F" />
          </linearGradient>

          <linearGradient id={baseBrassId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isLampOn ? '#3B220B' : '#221509'} />
            <stop offset="22%" stopColor={isLampOn ? '#B47B30' : '#644522'} />
            <stop offset="42%" stopColor={isLampOn ? '#FFF2CC' : '#A88352'} />
            <stop offset="62%" stopColor={isLampOn ? '#D29848' : '#73522C'} />
            <stop offset="82%" stopColor={isLampOn ? '#523111' : '#2D1C0C'} />
            <stop offset="100%" stopColor={isLampOn ? '#9A6626' : '#543A1D'} />
          </linearGradient>

          <linearGradient id={brassDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isLampOn ? '#E8C587' : '#725433'} />
            <stop offset="100%" stopColor={isLampOn ? '#583410' : '#26180C'} />
          </linearGradient>

          <linearGradient id={stemGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0D0805" />
            <stop offset="24%" stopColor={isLampOn ? '#2E1E13' : '#1E140E'} />
            <stop offset="42%" stopColor={isLampOn ? '#6C4C2E' : '#38281D'} />
            <stop offset="64%" stopColor="#21160F" />
            <stop offset="86%" stopColor="#0F0906" />
            <stop offset="100%" stopColor="#080503" />
          </linearGradient>

          <linearGradient id={stemCatchId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF0CE" stopOpacity="0.56" />
            <stop offset="24%" stopColor="#F5CD88" stopOpacity="0.28" />
            <stop offset="56%" stopColor="#D69A4C" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#6E4214" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={walnutGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#160D08" />
            <stop offset="28%" stopColor={isLampOn ? '#563621' : '#342115'} />
            <stop offset="52%" stopColor={isLampOn ? '#3E2617' : '#261810'} />
            <stop offset="80%" stopColor="#1B100A" />
            <stop offset="100%" stopColor="#0E0805" />
          </linearGradient>

          <linearGradient id={walnutBottomDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#080402" stopOpacity="0" />
            <stop offset="62%" stopColor="#080402" stopOpacity="0" />
            <stop offset="86%" stopColor="#080402" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#080402" stopOpacity="0.96" />
          </linearGradient>
        </defs>

        {/* 1. Tubular Brushed-Brass Swan-Neck Bridge Arm */}
        <path
          d="M 120 5 C 120 -10, 64 -10, 40 32 C 18 70, 36 126, 84 154 C 108 167, 120 172, 120 184"
          fill="none"
          stroke="#21130A"
          strokeWidth="7.4"
          strokeLinecap="round"
        />
        <path
          d="M 120 5 C 120 -10, 64 -10, 40 32 C 18 70, 36 126, 84 154 C 108 167, 120 172, 120 184"
          fill="none"
          stroke={`url(#${armBrassId})`}
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <path
          d="M 119 4 C 118 -9, 65 -9, 41.5 32 C 20 69, 38 124, 85 152"
          fill="none"
          stroke="#FFF3D1"
          strokeOpacity={isLampOn ? '0.46' : '0.22'}
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* 2. Stationary Brass Yoke Clevis & Knurled Tension Thumbscrew cradling (120, 11.5) */}
        <path
          d="M 111.5 5 C 111.5 2, 128.5 2, 128.5 5 L 127.5 13.5 C 127.5 15, 125 15, 125 13 L 125 7.5 L 115 7.5 L 115 13 C 115 15, 112.5 15, 112.5 13.5 Z"
          fill={`url(#${baseBrassId})`}
          stroke="#26170C"
          strokeWidth="0.7"
        />
        <rect x="127.5" y="9.8" width="5.2" height="2.8" rx="0.9" fill={`url(#${brassDarkId})`} />
        <rect
          x="132"
          y="7.8"
          width="3.4"
          height="6.8"
          rx="1.2"
          fill={`url(#${baseBrassId})`}
          stroke="#2A1A0D"
          strokeWidth="0.55"
        />

        {/* 3. Turned Brass Mid-Column Transition Collar */}
        <path
          d="M 112 180 C 112 178, 128 178, 128 180 L 130 189 L 110 189 Z"
          fill={`url(#${baseBrassId})`}
          stroke="#26170C"
          strokeWidth="0.6"
        />

        {/* 4. Centered Tapered Cylindrical Bronze Column & Dynamic Catchlight */}
        <path
          d="M 114.8 189 L 125.2 189 L 126.6 352 L 113.4 352 Z"
          fill={`url(#${stemGradId})`}
        />
        <path
          ref={stemCatchRef}
          d="M 116.8 190 L 123.2 190 L 124 342 L 116 342 Z"
          fill={`url(#${stemCatchId})`}
          opacity={isLampOn ? '0.9' : '0'}
        />

        {/* Decorative Lower-Stem Brass Ring */}
        <rect x="112.2" y="310" width="15.6" height="6" rx="2" fill={`url(#${baseBrassId})`} />
        <line
          x1="114"
          y1="310.5"
          x2="126"
          y2="310.5"
          stroke={isLampOn ? 'rgba(255, 245, 218, 0.72)' : 'rgba(180, 142, 96, 0.26)'}
          strokeWidth="0.7"
          strokeLinecap="round"
        />
        <line
          x1="114"
          y1="316.5"
          x2="126"
          y2="316.5"
          stroke="rgba(4, 2, 1, 0.78)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* 5. Flared Base Brass Bell Collar */}
        <path
          d="M 103 346 C 103 342, 137 342, 137 346 L 143 358 L 97 358 Z"
          fill={`url(#${baseBrassId})`}
        />
        <path
          d="M 106 344.5 Q 120 343.2 134 344.5"
          fill="none"
          stroke={isLampOn ? 'rgba(255, 244, 216, 0.68)' : 'rgba(180, 142, 96, 0.24)'}
          strokeWidth="0.8"
          strokeLinecap="round"
        />

        {/* 6. Walnut Plinth Tier 1 & Tier 2 with Contact Occlusion */}
        <rect x="64" y="357" width="112" height="10" rx="5" fill={`url(#${walnutGradId})`} />
        <path
          d="M 69 357.6 L 171 357.6"
          fill="none"
          stroke={isLampOn ? 'rgba(255, 224, 168, 0.52)' : 'rgba(196, 158, 114, 0.18)'}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <ellipse cx="120" cy="358.5" rx="24" ry="1.4" fill="rgba(4, 2, 1, 0.76)" />

        <path
          d="M 50 366 C 50 363, 190 363, 190 366 L 196 377 C 196 381, 191 383.5, 184 384 Q 120 387.5 56 384 C 49 383.5, 44 381, 44 377 Z"
          fill={`url(#${walnutGradId})`}
        />
        <path
          d="M 50 366 C 50 363, 190 363, 190 366 L 196 377 C 196 381, 191 383.5, 184 384 Q 120 387.5 56 384 C 49 383.5, 44 381, 44 377 Z"
          fill={`url(#${walnutBottomDarkId})`}
        />
        <path
          d="M 54 365.5 Q 120 364.4 186 365.5"
          fill="none"
          stroke={isLampOn ? 'rgba(248, 212, 152, 0.44)' : 'rgba(186, 148, 106, 0.15)'}
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <ellipse cx="120" cy="366.5" rx="56" ry="2.0" fill="rgba(4, 2, 1, 0.72)" />
        <path
          d="M 60 372.5 Q 120 374.2 180 372.5"
          fill="none"
          stroke={isLampOn ? 'rgba(243, 214, 168, 0.16)' : 'rgba(243, 222, 192, 0.06)'}
          strokeWidth="0.75"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
