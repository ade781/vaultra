import React, { useState, useRef, useId, forwardRef, memo } from 'react';
import { ArrowDown } from 'lucide-react';
import PullCord from './PullCord';
import LampShadeSvg from './LampShadeSvg';
import LampStandSvg from './LampStandSvg';
import {
  DIMMER_LEVELS,
  DUST_MOTES,
  useAtelierLampEngine,
} from './useAtelierLampEngine';
import { playLampSwitchClick, playDimmerTick } from '../../utils/lampSound';

/**
 * AtelierLamp - Signature Woodcraft & Brushed-Brass Lamp Stage
 * Wrapped in React.memo so typing in auth form fields never re-renders lamp SVGs.
 */
const AtelierLamp = memo(
  forwardRef(function AtelierLamp(
    {
      isLampOn,
      onToggle,
      isMobileViewport = false,
      cabinetLightRef = null,
    },
    ref
  ) {
    const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');
    const coreConeGradId = `lampCoreCone_${safeId}`;

    const [dimmerStep, setDimmerStep] = useState(1);
    const pullCordRef = useRef(null);

    const { domRefs, handlePullMove, handleImpulse, handleHoverChange } = useAtelierLampEngine({
      isLampOn,
      dimmerStep,
      isMobileViewport,
      cabinetLightRef,
      pullCordRef,
      forwardedRef: ref,
    });

    const handleShadeClick = () => {
      playLampSwitchClick({ turningOn: !isLampOn, variant: 'shade' });
      handleImpulse({ angularVel: isLampOn ? -70 : 80, verticalKick: 28 });
      pullCordRef.current?.triggerRecoil(isLampOn ? -1 : 1, 1);
      onToggle();
    };

    const handleTurnKeyClick = () => {
      if (!isLampOn) {
        playLampSwitchClick({ turningOn: true, variant: 'shade' });
        handleImpulse({ angularVel: 42, verticalKick: 16 });
        pullCordRef.current?.triggerRecoil(1, 0.65);
        onToggle();
        return;
      }

      const nextStep = (dimmerStep + 1) % DIMMER_LEVELS.length;
      setDimmerStep(nextStep);
      playDimmerTick(nextStep);
      handleImpulse({ angularVel: nextStep === 2 ? 24 : -20, verticalKick: 9 });
      pullCordRef.current?.triggerRecoil(nextStep === 2 ? 1 : -1, 0.34);
    };

    const activeDimmer = DIMMER_LEVELS[dimmerStep] || DIMMER_LEVELS[1];

    return (
      <div className="w-full max-w-[280px] sm:max-w-[320px] md:max-w-[260px] lg:max-w-[340px] relative flex flex-col items-center justify-start md:justify-end shrink-0 select-none">
        {/* Layer 1: Wide Inverse-Square Ambient Wall Halo */}
        <div
          ref={domRefs.wallHaloRef}
          aria-hidden="true"
          className="absolute -top-16 sm:-top-20 md:-top-28 left-1/2 -translate-x-1/2 w-[540px] sm:w-[680px] md:w-[860px] h-[520px] sm:h-[600px] md:h-[740px] pointer-events-none z-0"
          style={{
            opacity: isLampOn ? 0.92 : 0,
            background:
              'radial-gradient(ellipse 46% 44% at 50% 52%, rgba(255, 224, 166, 0.30) 0%, rgba(240, 186, 108, 0.19) 16%, rgba(208, 144, 66, 0.095) 34%, rgba(162, 100, 38, 0.042) 52%, rgba(114, 66, 20, 0.015) 68%, rgba(78, 42, 12, 0.004) 80%, transparent 88%)',
          }}
        />

        {/* Subtle OFF-state silhouette ember */}
        <div
          ref={domRefs.offEmberHaloRef}
          aria-hidden="true"
          className="absolute -top-4 sm:-top-6 md:-top-10 left-1/2 -translate-x-1/2 w-72 sm:w-80 h-56 sm:h-64 pointer-events-none z-0"
          style={{
            opacity: isLampOn ? 0 : 0.85,
            background:
              'radial-gradient(ellipse 44% 42% at 50% 48%, rgba(226, 181, 116, 0.11) 0%, rgba(140, 90, 30, 0.032) 48%, transparent 82%)',
          }}
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Mobile Stationary Turned-Brass Ceiling Canopy Rosette */}
          <div
            aria-hidden="true"
            className="flex md:hidden flex-col items-center pointer-events-none relative z-30"
          >
            <div className="w-14 h-2.5 rounded-b-full bg-gradient-to-r from-[#26180E] via-[#B48446] to-[#26180E] border-b border-[#E2B574]/45 shadow-xs" />
            <div className="w-4 h-1.5 -mt-0.5 rounded-b-md bg-gradient-to-r from-[#3D2714] via-[#E2B574] to-[#3D2714]" />
          </div>

          {/* Pivoting Lamp Assembly (Mobile: ceiling pendant origin-[50%_0px] | Desktop: ball-knuckle origin-[50%_8.46%]) */}
          <div
            ref={domRefs.headPivotRef}
            className="relative z-20 flex flex-col items-center origin-[50%_0px] md:origin-[50%_8.46%] will-change-transform"
          >
            {/* Mobile Braided Espresso-Silk Pendant Cord inside pivot group so neck never breaks */}
            <div
              aria-hidden="true"
              className="flex md:hidden flex-col items-center pointer-events-none -mb-1.5"
            >
              <div className="w-[3.5px] h-8 sm:h-10 bg-gradient-to-b from-[#1B120C] via-[#4A3321] to-[#7A552C] rounded-full" />
            </div>

            <div className="relative flex flex-col items-center">
              {/* Layer 2A: Masked Inverse-Square Conic Outer Wash */}
              <div
                ref={domRefs.conicBeamRef}
                aria-hidden="true"
                className="absolute top-[42px] sm:top-[48px] md:top-[55px] left-1/2 -translate-x-1/2 origin-top w-[420px] sm:w-[520px] md:w-[640px] h-[300px] sm:h-[350px] md:h-[420px] pointer-events-none z-0 will-change-[transform,opacity]"
                style={{
                  opacity: isLampOn ? 0.94 : 0,
                  background:
                    'conic-gradient(at 50% 0%, transparent 0deg, transparent 116deg, rgba(196, 130, 52, 0.08) 134deg, rgba(238, 182, 102, 0.24) 150deg, rgba(252, 224, 166, 0.44) 166deg, rgba(255, 245, 218, 0.56) 180deg, rgba(252, 224, 166, 0.44) 194deg, rgba(238, 182, 102, 0.24) 210deg, rgba(196, 130, 52, 0.08) 226deg, transparent 244deg, transparent 360deg)',
                  maskImage:
                    'radial-gradient(ellipse 60% 94% at 50% 6%, black 0%, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.58) 38%, rgba(0,0,0,0.24) 58%, rgba(0,0,0,0.06) 76%, rgba(0,0,0,0.01) 88%, transparent 98%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 60% 94% at 50% 6%, black 0%, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.58) 38%, rgba(0,0,0,0.24) 58%, rgba(0,0,0,0.06) 76%, rgba(0,0,0,0.01) 88%, transparent 98%)',
                }}
              />

              {/* Layer 2B: Focused Filament Core Beam + Secondary Lag + Settling Atelier Dust Motes */}
              <div
                ref={domRefs.coreConeRef}
                aria-hidden="true"
                className="absolute top-[78px] sm:top-[86px] md:top-[96px] left-1/2 -translate-x-1/2 w-[260px] sm:w-[310px] md:w-[396px] h-[220px] sm:h-[260px] md:h-[356px] pointer-events-none origin-top z-0 will-change-transform"
                style={{ opacity: isLampOn ? 0.92 : 0 }}
              >
                <svg
                  viewBox="0 0 396 356"
                  preserveAspectRatio="none"
                  className="w-full h-full overflow-visible"
                >
                  <defs>
                    <radialGradient id={coreConeGradId} cx="50%" cy="0%" r="82%" fx="50%" fy="1%">
                      <stop offset="0%" stopColor="#FFFDF4" stopOpacity="0.42" />
                      <stop offset="24%" stopColor="#FAD693" stopOpacity="0.18" />
                      <stop offset="58%" stopColor="#D69444" stopOpacity="0.045" />
                      <stop offset="100%" stopColor="#8C5A1E" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M 148 0 Q 198 -6 248 0 C 292 104, 344 230, 372 356 L 24 356 C 52 230, 104 104, 148 0 Z"
                    fill={`url(#${coreConeGradId})`}
                  />

                  <g ref={domRefs.dustGroupRef} opacity="0">
                    {DUST_MOTES.map((m, idx) => (
                      <circle
                        key={idx}
                        ref={(el) => {
                          domRefs.dustMoteRefs.current[idx] = el;
                        }}
                        cx="0"
                        cy="0"
                        r={m.r}
                        fill="#FFF1CA"
                        fillOpacity={idx % 2 === 0 ? '0.68' : '0.46'}
                        transform={`translate(${m.x}, ${m.y})`}
                      />
                    ))}
                  </g>
                </svg>
              </div>

              {/* Sibling Control 1: Vintage Brass Turn-Key Dimmer (44x44px hit target) */}
              <button
                type="button"
                onClick={handleTurnKeyClick}
                onPointerEnter={() => handleHoverChange(true)}
                onPointerLeave={() => handleHoverChange(false)}
                aria-label={
                  isLampOn
                    ? `Ubah kecerahan lampu, saat ini ${activeDimmer.label}`
                    : 'Putar kunci kuningan untuk menyalakan lampu'
                }
                title={
                  isLampOn
                    ? `${activeDimmer.label} (ketuk kunci kuningan untuk ubah suasana)`
                    : 'Putar kunci kuningan untuk menyalakan'
                }
                className="group/key absolute -top-2.5 left-[24%] sm:left-[25.5%] z-30 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] cursor-pointer touch-manipulation"
              >
                <span
                  aria-hidden="true"
                  className="flex items-center transition-transform duration-150 ease-out"
                  style={{ transform: `rotate(${isLampOn ? activeDimmer.keyAngle : -14}deg)` }}
                >
                  <span className="w-3.5 h-2 rounded-full bg-gradient-to-b from-[#FFF1CC] via-[#DDA857] to-[#744816] border border-[#38220B] shadow-xs group-hover/key:brightness-110" />
                  <span className="w-2 h-[3px] -ml-0.5 bg-gradient-to-b from-[#F3D8A4] to-[#6B4214]" />
                </span>
              </button>

              {/* Sibling Control 2: Sculptural Bell-Dome Shade + Thermal Edison Bulb */}
              <button
                type="button"
                onClick={handleShadeClick}
                onPointerEnter={() => handleHoverChange(true)}
                onPointerLeave={() => handleHoverChange(false)}
                aria-pressed={isLampOn}
                aria-label={isLampOn ? 'Matikan lampu brankas' : 'Nyalakan lampu brankas'}
                title="Ketuk kap lampu atau tarik rantai kuningan"
                className="group relative z-20 rounded-t-[96px] rounded-b-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] focus-visible:ring-offset-4 focus-visible:ring-offset-[#120A06] cursor-pointer touch-manipulation"
              >
                <LampShadeSvg
                  isLampOn={isLampOn}
                  rimLitRef={domRefs.rimLitRef}
                  reflectorLitRef={domRefs.reflectorLitRef}
                  bulbGlassLitRef={domRefs.bulbGlassLitRef}
                  filamentEmberRef={domRefs.filamentEmberRef}
                  filamentHotRef={domRefs.filamentHotRef}
                />
              </button>

              {/* Layer 3: Intense Near-Field Bulb Core Bloom */}
              <div
                ref={domRefs.bulbBloomRef}
                aria-hidden="true"
                className="absolute top-[80px] sm:top-[90px] md:top-[100px] left-1/2 -translate-x-1/2 origin-top w-36 sm:w-44 md:w-48 h-20 rounded-full pointer-events-none z-10"
                style={{
                  opacity: isLampOn ? 0.9 : 0,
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
                onHoverChange={handleHoverChange}
                restLength={isMobileViewport ? 46 : 74}
                className="top-[81.5%] left-[73.3%] -translate-x-1/2"
              />
            </div>
          </div>

          {/* Desktop Brushed-Brass Swan-Neck Stand & Grounded Walnut Plinth */}
          <LampStandSvg
            isLampOn={isLampOn}
            stemCatchRef={domRefs.stemCatchRef}
            floorPoolRef={domRefs.floorPoolRef}
          />
        </div>

        {/* Subtle visual discoverability hint when lamp is OFF (reuses .vaultra-cord-hint) */}
        <p
          aria-hidden={isLampOn}
          className={`mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C120B]/80 border border-[#8E7458]/45 text-[11px] sm:text-xs font-medium text-[#F3DEC0] tracking-wide pointer-events-none select-none transition-opacity duration-300 ${
            isLampOn ? 'opacity-0' : 'vaultra-cord-hint opacity-95'
          }`}
        >
          <ArrowDown className="w-3.5 h-3.5 text-[#E2B574] shrink-0" aria-hidden="true" />
          <span>Tarik tali lampu atau ketuk kap untuk masuk</span>
        </p>
      </div>
    );
  })
);

export default AtelierLamp;
