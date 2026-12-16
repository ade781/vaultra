import React, { useId } from 'react';

/**
 * LampShadeSvg - 3D Sculptural Bell-Dome Shade, Anisotropic Brass Rim & Thermal Edison Bulb
 * Combines 6-stop anisotropic brushed brass + radial dome shading with dual-layer imperative
 * tungsten thermal filaments (cherry-amber ember/afterglow + white-hot incandescent core).
 */
export default function LampShadeSvg({
  isLampOn,
  rimLitRef,
  reflectorLitRef,
  bulbGlassLitRef,
  filamentEmberRef,
  filamentHotRef,
}) {
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');

  const brassBaseId = `shadeBrassBase_${safeId}`;
  const brassLitId = `shadeBrassLit_${safeId}`;
  const brassDarkId = `shadeBrassDark_${safeId}`;
  const shadeClipId = `shadeDomeClip_${safeId}`;
  const shadeOuterId = `shadeDomeOuter_${safeId}`;
  const shadeSpecId = `shadeDomeSpec_${safeId}`;
  const shadeRimBounceId = `shadeRimBounce_${safeId}`;
  const innerDarkId = `shadeInnerDark_${safeId}`;
  const innerLitId = `shadeInnerLit_${safeId}`;
  const bulbGlowId = `shadeBulbGlow_${safeId}`;

  return (
    <svg
      viewBox="0 0 240 136"
      className="w-[186px] sm:w-[210px] md:w-[236px] h-auto overflow-visible block"
      aria-hidden="true"
    >
      <defs>
        {/* 6-stop anisotropic brushed brass (base & illuminated rim) */}
        <linearGradient id={brassBaseId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={isLampOn ? '#3B220B' : '#26170A'} />
          <stop offset="22%" stopColor={isLampOn ? '#B47B30' : '#6C4B25'} />
          <stop offset="42%" stopColor={isLampOn ? '#FFF2CC' : '#AF8956'} />
          <stop offset="62%" stopColor={isLampOn ? '#D29848' : '#78562F'} />
          <stop offset="82%" stopColor={isLampOn ? '#523111' : '#311F0D'} />
          <stop offset="100%" stopColor={isLampOn ? '#9A6626' : '#583D1F'} />
        </linearGradient>

        <linearGradient id={brassLitId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4A2B0E" />
          <stop offset="24%" stopColor="#C48838" />
          <stop offset="44%" stopColor="#FFF6DC" />
          <stop offset="64%" stopColor="#DFA450" />
          <stop offset="84%" stopColor="#5E3813" />
          <stop offset="100%" stopColor="#A66F2A" />
        </linearGradient>

        <linearGradient id={brassDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isLampOn ? '#E8C587' : '#785936'} />
          <stop offset="55%" stopColor={isLampOn ? '#A8702A' : '#523A20'} />
          <stop offset="100%" stopColor={isLampOn ? '#583410' : '#281A0D'} />
        </linearGradient>

        <clipPath id={shadeClipId}>
          <path d="M 98 24 C 54 28, 24 61, 16 99 C 15 104, 18 107, 24 107 L 216 107 C 222 107, 225 104, 224 99 C 216 61, 186 28, 142 24 Z" />
        </clipPath>

        {/* 3D radial dome shading */}
        <radialGradient id={shadeOuterId} cx="38%" cy="26%" r="76%">
          <stop offset="0%" stopColor={isLampOn ? '#422F21' : '#2D2118'} />
          <stop offset="34%" stopColor={isLampOn ? '#251910' : '#1D140E'} />
          <stop offset="72%" stopColor="#120C08" />
          <stop offset="100%" stopColor="#070403" />
        </radialGradient>

        <radialGradient id={shadeSpecId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF2DA" stopOpacity={isLampOn ? '0.23' : '0.11'} />
          <stop offset="48%" stopColor="#FFECC8" stopOpacity={isLampOn ? '0.06' : '0.025'} />
          <stop offset="100%" stopColor="#FFECC8" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={shadeRimBounceId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#F0C076" stopOpacity={isLampOn ? '0.23' : '0.04'} />
          <stop offset="55%" stopColor="#D69A4C" stopOpacity={isLampOn ? '0.07' : '0.01'} />
          <stop offset="100%" stopColor="#D69A4C" stopOpacity="0" />
        </linearGradient>

        <radialGradient id={innerDarkId} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#33241A" />
          <stop offset="45%" stopColor="#211710" />
          <stop offset="100%" stopColor="#0D0906" />
        </radialGradient>

        <radialGradient id={innerLitId} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#FFFDF6" />
          <stop offset="38%" stopColor="#FAD288" />
          <stop offset="74%" stopColor="#BA7224" />
          <stop offset="100%" stopColor="#4D2808" />
        </radialGradient>

        <radialGradient id={bulbGlowId} cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.97" />
          <stop offset="38%" stopColor="#FFEBBA" stopOpacity="0.88" />
          <stop offset="74%" stopColor="#E5A042" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#B86D1E" stopOpacity="0.22" />
        </radialGradient>
      </defs>

      {/* 1. Articulated Brass Swivel Ball-Knuckle (Centered at pivot x=120, y=11.5) */}
      <circle
        cx="120"
        cy="11.5"
        r="7.2"
        fill={`url(#${brassBaseId})`}
        stroke="#24150B"
        strokeWidth="0.9"
      />
      <ellipse cx="118" cy="9.5" rx="2.2" ry="1.35" fill="#FFF4D4" fillOpacity="0.52" />

      {/* Fluted Brass Neck Socket Collar */}
      <path
        d="M 104 14.5 C 104 12, 136 12, 136 14.5 L 140 23 C 140 25, 100 25, 100 23 Z"
        fill={`url(#${brassBaseId})`}
      />
      <rect x="98" y="21.5" width="44" height="3.5" rx="1.75" fill={`url(#${brassDarkId})`} />
      <line
        x1="101"
        y1="24.8"
        x2="139"
        y2="24.8"
        stroke="rgba(4, 2, 1, 0.74)"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* 2. 3D Sculpted Bell-Dome Outer Shell */}
      <g clipPath={`url(#${shadeClipId})`}>
        <path
          d="M 98 24 C 54 28, 24 61, 16 99 C 15 104, 18 107, 24 107 L 216 107 C 222 107, 225 104, 224 99 C 216 61, 186 28, 142 24 Z"
          fill={`url(#${shadeOuterId})`}
        />
        <ellipse
          cx="74"
          cy="57"
          rx="46"
          ry="20"
          transform="rotate(-34 74 57)"
          fill={`url(#${shadeSpecId})`}
        />
        <rect x="14" y="98" width="212" height="10" fill={`url(#${shadeRimBounceId})`} />
      </g>

      {/* 3. Rolled Anisotropic Brass Lower Lip & Thermal Gold-Lined Inner Reflector */}
      <ellipse cx="120" cy="107" rx="104" ry="16" fill={`url(#${brassBaseId})`} />
      <ellipse
        ref={rimLitRef}
        cx="120"
        cy="107"
        rx="104"
        ry="16"
        fill={`url(#${brassLitId})`}
        opacity={isLampOn ? '0.95' : '0'}
      />
      <ellipse cx="120" cy="107.5" rx="98" ry="13" fill={`url(#${innerDarkId})`} />
      <ellipse
        ref={reflectorLitRef}
        cx="120"
        cy="107.5"
        rx="98"
        ry="13"
        fill={`url(#${innerLitId})`}
        opacity={isLampOn ? '1' : '0'}
      />

      {/* 4. Dark Bronze Socket Riser & Threaded E27 Brass Socket */}
      <rect x="115" y="86" width="10" height="7" rx="1.5" fill="#1C110A" />
      <path
        d="M 111.5 91.5 C 111.5 90.2, 128.5 90.2, 128.5 91.5 L 128 95 L 112 95 Z"
        fill={`url(#${brassBaseId})`}
      />
      <path d="M 112.5 95 L 127.5 95 L 126 104 L 114 104 Z" fill={`url(#${brassDarkId})`} />
      <line x1="113.2" y1="98" x2="126.8" y2="98" stroke="#3A210B" strokeWidth="0.9" strokeLinecap="round" />
      <line x1="113.8" y1="101" x2="126.2" y2="101" stroke="#3A210B" strokeWidth="0.9" strokeLinecap="round" />

      {/* 5. Exposed Vintage Edison Glass Envelope & Squirrel-Cage Tungsten Filaments */}
      <path
        d="M 113.5 103 C 106 107.5, 105 119.5, 113.5 125 C 117.5 127.5, 122.5 127.5, 126.5 125 C 135 119.5, 134 107.5, 126.5 103 Z"
        fill="rgba(226, 175, 102, 0.08)"
        stroke="rgba(196, 156, 108, 0.34)"
        strokeWidth="0.9"
      />
      <path
        ref={bulbGlassLitRef}
        d="M 113.5 103 C 106 107.5, 105 119.5, 113.5 125 C 117.5 127.5, 122.5 127.5, 126.5 125 C 135 119.5, 134 107.5, 126.5 103 Z"
        fill={`url(#${bulbGlowId})`}
        stroke="rgba(255, 236, 194, 0.48)"
        strokeWidth="0.95"
        opacity={isLampOn ? '1' : '0.08'}
      />

      {/* Internal Glass Pinch Stem */}
      <path
        d="M 118.2 103.5 L 118.8 110.5 L 121.2 110.5 L 121.8 103.5 Z"
        fill="rgba(255, 236, 198, 0.25)"
      />

      {/* Cold Resting Tungsten Wire */}
      <path
        d="M 118.8 109.5 L 116.4 117.5 Q 118 121.8 120 115.8 Q 122 121.8 123.6 117.5 L 121.2 109.5"
        fill="none"
        stroke="#8C6332"
        strokeWidth="1.0"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />

      {/* Imperative Cherry-Amber Thermal Ember & 300ms Afterglow Wire */}
      <path
        ref={filamentEmberRef}
        d="M 118.8 109.5 L 116.4 117.5 Q 118 121.8 120 115.8 Q 122 121.8 123.6 117.5 L 121.2 109.5"
        fill="none"
        stroke="#FF6E24"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={isLampOn ? '1' : '0'}
      />

      {/* Imperative White-Hot Incandescent Core Wire */}
      <path
        ref={filamentHotRef}
        d="M 118.8 109.5 L 116.4 117.5 Q 118 121.8 120 115.8 Q 122 121.8 123.6 117.5 L 121.2 109.5"
        fill="none"
        stroke="#FFFDF7"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={isLampOn ? '1' : '0'}
      />

      {/* Curved Glass Specular Crescent */}
      <path
        d="M 111.2 108.5 C 109.2 112.5, 109.5 118.2, 112.4 121.8"
        fill="none"
        stroke={isLampOn ? 'rgba(255, 252, 244, 0.62)' : 'rgba(240, 214, 176, 0.24)'}
        strokeWidth="1.15"
        strokeLinecap="round"
      />

      {/* 6. Brass Pull-Cord Grommet Boss (Anchor at x=176, y=112) */}
      <circle
        cx="176"
        cy="112"
        r="4.3"
        fill={`url(#${brassBaseId})`}
        stroke="#2A1B10"
        strokeWidth="0.9"
      />
      <circle cx="176" cy="112" r="1.5" fill="#160E09" />
    </svg>
  );
}
