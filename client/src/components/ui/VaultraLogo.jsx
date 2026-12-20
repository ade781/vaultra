import React, { useId } from 'react';

/**
 * VaultraLogo - Signature Lantern Arch Emblem (#09) for Vaultra
 * Uses useId() for all SVG gradients to prevent ID collisions across SPA renders.
 */
export default function VaultraLogo({ variant = 'icon', size = 36, className = '' }) {
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');
  const plaqueGradId = `vaultraPlaque_${safeId}`;
  const brassGradId = `vaultraBrass_${safeId}`;
  const haloGradId = `vaultraHalo_${safeId}`;
  const glassGradId = `vaultraGlass_${safeId}`;

  const iconMark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${variant === 'icon' ? className : ''}`}
      aria-label="Vaultra Lantern Emblem"
    >
      <defs>
        <linearGradient id={plaqueGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2A180E" />
          <stop offset="55%" stopColor="#1B1008" />
          <stop offset="100%" stopColor="#0E0704" />
        </linearGradient>

        <linearGradient id={brassGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2CE" />
          <stop offset="35%" stopColor="#E8B86A" />
          <stop offset="72%" stopColor="#C48A3B" />
          <stop offset="100%" stopColor="#7C501B" />
        </linearGradient>

        <radialGradient id={haloGradId} cx="50%" cy="54%" r="46%">
          <stop offset="0%" stopColor="#FFE5A0" stopOpacity="0.48" />
          <stop offset="48%" stopColor="#E5A248" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#9E5E1E" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={glassGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F8C86E" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#E89D3D" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#B86B1D" stopOpacity="0.48" />
        </linearGradient>
      </defs>

      {/* 1. Arched Ebony-Walnut Doorway Plaque */}
      <path
        d="M24 142 V68 C24 37.07 49.07 12 80 12 C110.93 12 136 37.07 136 68 V142 Z"
        fill={`url(#${plaqueGradId})`}
        stroke={`url(#${brassGradId})`}
        strokeWidth="4"
      />

      {/* 2. Inner Arch Hairline Trim */}
      <path
        d="M32 135 V69 C32 42.49 53.49 21 80 21 C106.51 21 128 42.49 128 69 V135 Z"
        fill="none"
        stroke="#E2B574"
        strokeOpacity="0.42"
        strokeWidth="1.4"
      />

      {/* 3. Sill Plinth Base */}
      <rect
        x="16"
        y="138"
        width="128"
        height="11"
        rx="4"
        fill={`url(#${plaqueGradId})`}
        stroke={`url(#${brassGradId})`}
        strokeWidth="2.4"
      />

      {/* 4. Warm Ambient Halo & Sill Reflection Pool */}
      <ellipse cx="80" cy="88" rx="44" ry="46" fill={`url(#${haloGradId})`} />
      <ellipse cx="80" cy="136.5" rx="34" ry="5" fill="#F2B862" fillOpacity="0.34" />

      {/* 5. Arch Keystone Brass Ornament & Hanging Ring */}
      <polygon
        points="70,8 90,8 87,23 73,23"
        fill={`url(#${brassGradId})`}
        stroke="#5A3912"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="80" cy="15.5" r="2.2" fill="#FFF2CE" />
      <circle cx="80" cy="30" r="5" stroke="#FFF0C4" strokeWidth="2.2" fill="none" />

      {/* 6. Hanging Atelier Lantern */}
      <line x1="80" y1="34" x2="80" y2="48" stroke="#FFF0C4" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="80" cy="49" r="4.5" fill="#F5D28A" stroke="#6E4615" strokeWidth="1.2" />

      {/* Faceted Brass Roof Dome */}
      <polygon
        points="71,52 89,52 104,64 56,64"
        fill={`url(#${brassGradId})`}
        stroke="#5A3912"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="75.5,52 84.5,52 89,64 71,64" fill="#FFF0C4" fillOpacity="0.55" />

      {/* Amber Glass Chamber */}
      <polygon
        points="61,67 99,67 96.5,107 63.5,107"
        fill={`url(#${glassGradId})`}
        stroke="#B87A2B"
        strokeWidth="1.2"
      />

      {/* Layered Teardrop Flame Core */}
      <path d="M80 71 L91.5 92 L80 103 L68.5 92 Z" fill="#FA872F" fillOpacity="0.95" />
      <path d="M80 77 L87.8 93 L80 100 L72.2 93 Z" fill="#FFF0B8" />
      <path d="M80 84 L84.5 93 L80 97 L75.5 93 Z" fill="#FCF6EB" />

      {/* Brass Cage Collars, Ribs & Mullions */}
      <rect x="60" y="64.5" width="40" height="4.8" rx="1.6" fill={`url(#${brassGradId})`} stroke="#5A3912" strokeWidth="1" />
      <rect x="62" y="106.5" width="36" height="4.8" rx="1.6" fill={`url(#${brassGradId})`} stroke="#5A3912" strokeWidth="1" />
      <line x1="61" y1="67" x2="63.5" y2="107" stroke="#FFF0C4" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="99" y1="67" x2="96.5" y2="107" stroke="#FFF0C4" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="73" y1="67" x2="74" y2="107" stroke="#FFF0C4" strokeWidth="1.6" strokeOpacity="0.9" strokeLinecap="round" />
      <line x1="87" y1="67" x2="86" y2="107" stroke="#FFF0C4" strokeWidth="1.6" strokeOpacity="0.9" strokeLinecap="round" />

      {/* Base Tray & Bottom Finial */}
      <polygon
        points="59,110 101,110 96,116.5 64,116.5"
        fill="#B5813D"
        stroke="#5A3912"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon points="74,116.5 86,116.5 80,125" fill="#F5D891" stroke="#5A3912" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );

  if (variant === 'icon') {
    return iconMark;
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {iconMark}
      <div className="flex flex-col justify-center leading-none select-none">
        <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#261C14] dark:text-[#FAF4EA] block leading-none font-sans">
          Vaultra
        </span>
        <span className="text-[10px] font-bold text-[#7A4F26] dark:text-[#E2B574] tracking-widest uppercase block mt-1 font-mono">
          Woodcraft Vault
        </span>
      </div>
    </div>
  );
}
