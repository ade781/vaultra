import React, {
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useId,
  forwardRef,
  useImperativeHandle,
} from 'react';

/**
 * PullCord - Frame-Rate Independent (60-120Hz+) Elastic Lamp Pull String
 * - Fixed/clamped delta-time (dt) damped harmonic spring + pendulum physics
 * - Smooth exponential lerp follow + real-time drag velocity & asymptotic tanh stretch
 * - Imperative-only SVG path/transform mutations (React never overwrites live coords on re-render)
 * - Zero runtime CSS drop-shadow filter on moving SVG group (zero per-frame re-rasterization)
 */
const PullCord = forwardRef(function PullCord(
  {
    isLampOn,
    onToggle,
    onPullMove,
    onImpulse,
    restLength = 68,
    className = '',
  },
  ref
) {
  const TRIGGER_DIST = 28; // distance needed to trigger lamp switch
  const MAX_EXTRA_STRETCH = 68; // asymptotic max extra downward pull
  const MAX_SWING_X = 30; // asymptotic max horizontal swing

  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const beadWoodId = `cordWood_${safeId}`;
  const beadBrassId = `cordBrass_${safeId}`;
  const beadSheenId = `cordSheen_${safeId}`;

  const pathStringRef = useRef(null);
  const pathBeadsRef = useRef(null);
  const pathHighlightRef = useRef(null);
  const beadGroupRef = useRef(null);
  const restLengthRef = useRef(restLength);

  // Latest callbacks in refs so the RAF loop never restarts on prop changes
  const callbacksRef = useRef({ onToggle, onPullMove, onImpulse });
  callbacksRef.current = { onToggle, onPullMove, onImpulse };

  const anchorX = 40;
  const anchorY = 0;

  const stateRef = useRef({
    y: restLength,
    x: 0,
    vy: 0, // px/s
    vx: 0, // px/s
    targetY: restLength,
    targetX: 0,
    grabOffsetY: 0,
    grabOffsetX: 0,
    detentDip: 0,
    accumulator: 0,
    isDragging: false,
    hasToggled: false,
    startY: 0,
    startX: 0,
    rafId: null,
    lastTime: 0,
  });

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Direct DOM Mutator: Updates SVG catenary path & acorn finial tilt (px/s velocity)
  const updateDOMCoords = useCallback((x, y, vx = 0) => {
    const beadX = anchorX + x;
    const beadY = y;
    const whipLag = Math.max(-18, Math.min(18, vx * 0.032));
    const ctrlX = anchorX + x * 0.46 - whipLag;
    const ctrlY = anchorY + (beadY - anchorY) * 0.54 + Math.min(8, Math.abs(x) * 0.14);
    const d = `M ${anchorX} ${anchorY} Q ${ctrlX.toFixed(2)} ${ctrlY.toFixed(2)} ${beadX.toFixed(2)} ${beadY.toFixed(2)}`;
    const tilt = Math.max(-34, Math.min(34, x * 0.78 + vx * 0.038));

    if (pathStringRef.current) pathStringRef.current.setAttribute('d', d);
    if (pathBeadsRef.current) pathBeadsRef.current.setAttribute('d', d);
    if (pathHighlightRef.current) pathHighlightRef.current.setAttribute('d', d);
    if (beadGroupRef.current) {
      beadGroupRef.current.setAttribute(
        'transform',
        `translate(${beadX.toFixed(2)}, ${beadY.toFixed(2)}) rotate(${tilt.toFixed(2)})`
      );
    }
  }, []);

  // Unified Frame-Rate Independent Physics & Drag-Follow Loop
  const ensureLoopRunning = useCallback(() => {
    const s = stateRef.current;
    if (s.rafId) return;

    if (prefersReducedMotion()) {
      s.y = s.isDragging ? s.targetY : restLengthRef.current;
      s.x = s.isDragging ? s.targetX : 0;
      s.vy = 0;
      s.vx = 0;
      updateDOMCoords(s.x, s.y, 0);
      return;
    }

    s.lastTime = performance.now();
    s.accumulator = 0;

    const FIXED_DT = 1 / 120;
    const MAX_SUBSTEPS = 4;
    const stiffnessY = 230;
    const dampingY = 13.5;
    const stiffnessX = 135;
    const dampingX = 5.6;

    const step = (now) => {
      const dt = Math.min((now - s.lastTime) / 1000, 0.032);
      s.lastTime = now;

      const restY = restLengthRef.current;

      if (s.isDragging) {
        // Tight, responsive exponential follow + dt-invariant velocity tracking
        const followRate = 65;
        const alpha = 1 - Math.exp(-followRate * dt);
        const prevX = s.x;
        const prevY = s.y;

        if (s.detentDip > 0.02) {
          s.detentDip *= Math.exp(-24 * dt);
        } else {
          s.detentDip = 0;
        }

        s.x += (s.targetX - s.x) * alpha;
        s.y += (s.targetY + s.detentDip - s.y) * alpha;

        if (dt > 0.0001) {
          const instVx = (s.x - prevX) / dt;
          const instVy = (s.y - prevY) / dt;
          const velAlpha = 1 - Math.exp(-22 * dt);
          s.vx = Math.max(-900, Math.min(900, s.vx + (instVx - s.vx) * velAlpha));
          s.vy = Math.max(-900, Math.min(900, s.vy + (instVy - s.vy) * velAlpha));
        }

        const stretchDist = Math.max(0, s.y - restY);
        const stretchRatio = Math.min(1.25, stretchDist / TRIGGER_DIST);

        if (!s.hasToggled && stretchDist >= TRIGGER_DIST) {
          s.hasToggled = true;
          // Tactile click detent micro-dip (actually applied smoothly during drag)
          s.detentDip = 6.5;
          callbacksRef.current.onImpulse?.({ angularVel: 44, verticalKick: 20 });
          setTimeout(() => {
            callbacksRef.current.onToggle?.();
          }, 0);
        }

        updateDOMCoords(s.x, s.y, s.vx);
        callbacksRef.current.onPullMove?.({
          dx: s.x,
          dy: stretchDist,
          stretchRatio,
        });

        s.rafId = requestAnimationFrame(step);
        return;
      }

      // Free damped harmonic oscillator with fixed-timestep sub-stepping (stable across frame drops)
      s.detentDip = 0;
      s.accumulator = Math.min(s.accumulator + dt, FIXED_DT * MAX_SUBSTEPS);
      let substeps = 0;
      while (s.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
        const dySub = s.y - restY;
        const ay = -stiffnessY * dySub - dampingY * s.vy;
        s.vy += ay * FIXED_DT;
        s.y += s.vy * FIXED_DT;

        const ax = -stiffnessX * s.x - dampingX * s.vx;
        s.vx += ax * FIXED_DT;
        s.x += s.vx * FIXED_DT;

        s.accumulator -= FIXED_DT;
        substeps++;
      }

      const dy = s.y - restY;
      updateDOMCoords(s.x, s.y, s.vx);

      const isMoving =
        Math.abs(dy) > 0.08 ||
        Math.abs(s.vy) > 1.2 ||
        Math.abs(s.x) > 0.08 ||
        Math.abs(s.vx) > 1.2;

      if (isMoving) {
        s.rafId = requestAnimationFrame(step);
      } else {
        s.y = restY;
        s.x = 0;
        s.vy = 0;
        s.vx = 0;
        s.accumulator = 0;
        updateDOMCoords(0, restY, 0);
        s.rafId = null;
      }
    };

    s.rafId = requestAnimationFrame(step);
  }, [prefersReducedMotion, updateDOMCoords]);

  // Allow parent lamp shade clicks to trigger smooth velocity recoil (no teleport)
  useImperativeHandle(
    ref,
    () => ({
      triggerRecoil(dir = 1) {
        const s = stateRef.current;
        if (s.isDragging) return;
        s.vy += 310;
        s.vx += dir * 135;
        ensureLoopRunning();
      },
    }),
    [ensureLoopRunning]
  );

  // Set initial resting SVG attributes once & sync when restLength changes
  useLayoutEffect(() => {
    restLengthRef.current = restLength;
    const s = stateRef.current;
    if (!s.isDragging && !s.rafId) {
      s.y = restLength;
      s.targetY = restLength;
      s.x = 0;
      s.targetX = 0;
      updateDOMCoords(0, restLength, 0);
    }
  }, [restLength, updateDOMCoords]);

  // Clean up animation on unmount
  useEffect(() => {
    return () => {
      const s = stateRef.current;
      if (s.rafId) cancelAnimationFrame(s.rafId);
    };
  }, []);

  // Pointer Down
  const handlePointerDown = (e) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback
    }

    const s = stateRef.current;
    s.isDragging = true;
    s.hasToggled = false;
    s.detentDip = 0;
    s.accumulator = 0;
    s.startY = e.clientY;
    s.startX = e.clientX;
    s.grabOffsetY = s.y - restLengthRef.current;
    s.grabOffsetX = s.x;
    s.targetY = s.y;
    s.targetX = s.x;
    ensureLoopRunning();
  };

  // Pointer Move — updates elastic targets only (RAF loop handles smooth interpolation)
  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    const restY = restLengthRef.current;
    const rawDy = e.clientY - s.startY + s.grabOffsetY;
    const rawDx = e.clientX - s.startX + s.grabOffsetX;

    // Smooth asymptotic elastic stretch with soft upward slack (zero hard kink)
    const elasticY =
      rawDy >= 0
        ? MAX_EXTRA_STRETCH * Math.tanh(rawDy / 84)
        : -8 * Math.tanh(-rawDy / 28);
    const elasticX = MAX_SWING_X * Math.tanh((rawDx * 0.62) / MAX_SWING_X);

    s.targetY = restY + elasticY;
    s.targetX = elasticX;

    if (prefersReducedMotion()) {
      s.y = s.targetY;
      s.x = s.targetX;
      updateDOMCoords(s.x, s.y, 0);
      if (!s.hasToggled && elasticY >= TRIGGER_DIST) {
        s.hasToggled = true;
        callbacksRef.current.onToggle?.();
      }
    } else {
      ensureLoopRunning();
    }
  };

  // Pointer Up / Cancel
  const handlePointerUp = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release failure
    }

    s.isDragging = false;
    s.detentDip = 0;
    s.accumulator = 0;
    const restY = restLengthRef.current;

    callbacksRef.current.onPullMove?.({ dx: 0, dy: 0, stretchRatio: 0 });

    const rawDy = e.clientY - s.startY;
    const rawDx = e.clientX - s.startX;
    if (!s.hasToggled && Math.abs(rawDy) < 8 && Math.abs(rawDx) < 8) {
      // Quick tap: smooth downward dip velocity impulse (no abrupt 1-frame teleport)
      s.hasToggled = true;
      s.vy = 520;
      s.vx = 135;
      callbacksRef.current.onImpulse?.({ angularVel: 62, verticalKick: 32 });
      setTimeout(() => {
        callbacksRef.current.onToggle?.();
      }, 0);
    } else {
      const pullDelta = Math.max(0, s.y - restY);
      const kickDir = s.x !== 0 ? -Math.sign(s.x) : -1;
      s.vx += kickDir * (s.hasToggled ? 90 : 42);
      callbacksRef.current.onImpulse?.({
        angularVel: kickDir * Math.min(82, 24 + pullDelta * 0.85 + Math.abs(s.x) * 0.9),
        verticalKick: -Math.min(34, pullDelta * 0.55),
      });
    }

    ensureLoopRunning();
  };

  // Keyboard Accessibility (Enter / Space triggers smooth dip & toggle)
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const s = stateRef.current;
      s.vy = 520;
      s.vx = 130;
      callbacksRef.current.onImpulse?.({ angularVel: 64, verticalKick: 30 });
      callbacksRef.current.onToggle?.();
      ensureLoopRunning();
    }
  };

  const svgWidth = 80;
  const svgHeight = Math.max(145, restLength + 104);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isLampOn}
      aria-label={isLampOn ? 'Tarik tali untuk mematikan lampu' : 'Tarik tali untuk menyalakan lampu'}
      className={`absolute z-30 select-none touch-none cursor-grab active:cursor-grabbing rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] ${className}`}
      style={{ width: `${svgWidth}px`, height: `${svgHeight}px`, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      title="Tarik ke bawah atau klik tali saklar"
    >
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="overflow-visible pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={beadWoodId} cx="34%" cy="22%" r="78%">
            <stop offset="0%" stopColor={isLampOn ? '#C98C52' : '#8F6038'} />
            <stop offset="40%" stopColor={isLampOn ? '#7D4920' : '#56341A'} />
            <stop offset="78%" stopColor={isLampOn ? '#371D0B' : '#241308'} />
            <stop offset="100%" stopColor="#190C04" />
          </radialGradient>

          <linearGradient id={beadBrassId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B220B" />
            <stop offset="26%" stopColor="#C58B3B" />
            <stop offset="46%" stopColor="#FFF2CE" />
            <stop offset="72%" stopColor="#B2772A" />
            <stop offset="100%" stopColor="#2D1908" />
          </linearGradient>

          <linearGradient id={beadSheenId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF4DA" stopOpacity={isLampOn ? '0.36' : '0.16'} />
            <stop offset="55%" stopColor="#FFF4DA" stopOpacity={isLampOn ? '0.12' : '0.05'} />
            <stop offset="100%" stopColor="#FFF4DA" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* 1. Beaded Brass Ball-Chain (d managed imperatively across all 3 layers in RAF) */}
        {/* Layer 1: Dark Bronze Core Connecting Wire */}
        <path
          ref={pathStringRef}
          fill="none"
          stroke={isLampOn ? '#5A3A19' : '#322113'}
          strokeWidth="1.05"
          strokeLinecap="round"
        />

        {/* Layer 2: Tightly Spaced 3D Brass Beads */}
        <path
          ref={pathBeadsRef}
          fill="none"
          stroke={isLampOn ? '#CA9447' : '#735332'}
          strokeWidth="2.9"
          strokeDasharray="0.01 4.2"
          strokeLinecap="round"
        />

        {/* Layer 3: Upper-Left Warm Specular Glints Facing Bulb */}
        <path
          ref={pathHighlightRef}
          fill="none"
          stroke={isLampOn ? '#FFF4D6' : '#B99262'}
          strokeWidth="1.15"
          strokeDasharray="0.01 4.2"
          strokeOpacity={isLampOn ? '0.92' : '0.45'}
          strokeLinecap="round"
          transform="translate(-0.45, -0.45)"
        />

        {/* 2. Top-Lit Turned Walnut & Brass Acorn Finial (transform managed imperatively; zero drop-shadow filter) */}
        <g ref={beadGroupRef}>
          {/* Soft vector silhouette shadow behind finial */}
          <path
            d="M 0.9 1.4 C 7.3 3.9, 8.3 14.4, 5.0 21.4 C 2.8 25.4, -1.2 25.4, -3.4 21.4 C -6.7 14.4, -5.7 3.9, 0.9 1.4 Z"
            fill="#060301"
            fillOpacity="0.46"
          />

          {/* Turned Walnut Acorn Body */}
          <path
            d="M 0 0 C 6.5 2.5, 7.5 13, 4.2 20 C 2 24, -2 24, -4.2 20 C -7.5 13, -6.5 2.5, 0 0 Z"
            fill={`url(#${beadWoodId})`}
            stroke="#1F1006"
            strokeWidth="0.45"
          />

          {/* Top Shoulder Rim Highlight Catching Overhead Bulb Light */}
          <path
            d="M -4.78 5.68 C -3.90 3.22, -2.32 1.24, 0 0.35 C 2.32 1.24, 3.90 3.22, 4.78 5.68"
            fill="none"
            stroke={isLampOn ? 'rgba(255, 236, 196, 0.48)' : 'rgba(180, 138, 92, 0.22)'}
            strokeWidth="0.65"
            strokeLinecap="round"
          />

          {/* Soft Curved Turned-Wood Specular Sheen */}
          <path
            d="M -1.35 1.8 C -3.4 4.2, -3.9 10.8, -2.55 17.6 C -1.75 14.5, -1.6 7.5, -0.55 2.6 Z"
            fill={`url(#${beadSheenId})`}
          />

          {/* Stepped Brass Top Ferrule */}
          <rect
            x="-1.5"
            y="-3.7"
            width="3.0"
            height="1.7"
            rx="0.7"
            fill={`url(#${beadBrassId})`}
          />
          <rect
            x="-2.35"
            y="-2.1"
            width="4.7"
            height="2.7"
            rx="0.8"
            fill={`url(#${beadBrassId})`}
          />
          <line
            x1="-1.65"
            y1="-1.8"
            x2="1.25"
            y2="-1.8"
            stroke={isLampOn ? '#FFF4D6' : '#B99262'}
            strokeOpacity={isLampOn ? '0.72' : '0.32'}
            strokeWidth="0.45"
            strokeLinecap="round"
          />
          <line
            x1="-2.05"
            y1="0.65"
            x2="2.05"
            y2="0.65"
            stroke="#1B0E05"
            strokeWidth="0.45"
            strokeLinecap="round"
          />

          {/* Chamfered Brass Waist Band with Engraved Grooves */}
          <line
            x1="-5.55"
            y1="7.45"
            x2="5.55"
            y2="7.45"
            stroke="#1B0E05"
            strokeWidth="0.45"
            strokeLinecap="round"
          />
          <rect
            x="-5.7"
            y="7.55"
            width="11.4"
            height="2.2"
            rx="0.8"
            fill={`url(#${beadBrassId})`}
          />
          <line
            x1="-4.6"
            y1="7.9"
            x2="2.6"
            y2="7.9"
            stroke={isLampOn ? '#FFF4D6' : '#B99262'}
            strokeOpacity={isLampOn ? '0.62' : '0.26'}
            strokeWidth="0.4"
            strokeLinecap="round"
          />
          <line
            x1="-5.6"
            y1="9.85"
            x2="5.6"
            y2="9.85"
            stroke="#1B0E05"
            strokeWidth="0.45"
            strokeLinecap="round"
          />

          {/* Bottom Brass Finial Tip & Micro Specular Dot */}
          <circle
            cx="0"
            cy="22.1"
            r="2.15"
            fill={`url(#${beadBrassId})`}
            stroke="#1B0E05"
            strokeWidth="0.45"
          />
          <circle
            cx="-0.68"
            cy="21.42"
            r="0.55"
            fill={isLampOn ? '#FFF6DC' : '#C4A072'}
            fillOpacity={isLampOn ? '0.88' : '0.42'}
          />
        </g>
      </svg>
    </div>
  );
});

export default PullCord;
