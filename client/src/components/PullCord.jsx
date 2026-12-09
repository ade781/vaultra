import React, { useRef, useEffect, useCallback, useId } from 'react';

function triggerHaptic(pattern = [8]) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration errors
    }
  }
}

/**
 * PullCord - Low-INP Elastic Lamp Pull String (< 16ms Pointer Response)
 * 1. Direct SVG DOM ref mutations to bypass React reconciliation.
 * 2. Delta-time normalized harmonic spring + pendulum sway for 60Hz/120Hz/144Hz parity.
 * 3. Real-time normalized physics coupling (onPullMove) for lamp shade tilt feedback.
 */
export default function PullCord({ isLampOn, onToggle, onPullMove, className = '' }) {
  const REST_LENGTH = 64; // resting length in pixels
  const TRIGGER_DIST = 36; // distance needed to trigger lamp switch
  const MAX_STRETCH = 145; // maximum stretch constraint

  const rawWoodId = useId();
  const rawBrassId = useId();
  const rawEyeletId = useId();

  const beadWoodId = `wood_${rawWoodId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const beadBrassId = `brass_${rawBrassId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const cordEyeletId = `eyelet_${rawEyeletId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

  const pathStringRef = useRef(null);
  const pathHighlightRef = useRef(null);
  const beadGroupRef = useRef(null);
  const eyeletTensionRef = useRef(null);
  const beadTensionRef = useRef(null);
  const onPullMoveRef = useRef(onPullMove);

  useEffect(() => {
    onPullMoveRef.current = onPullMove;
  }, [onPullMove]);

  const anchorX = 40;
  const anchorY = 2;

  const stateRef = useRef({
    y: REST_LENGTH,
    x: 0,
    vy: 0,
    vx: 0,
    isDragging: false,
    hasToggled: false,
    startY: 0,
    startX: 0,
    animId: null,
    rafMoveId: null,
  });

  // Direct DOM Mutator: Updates SVG path curves, tension rings, bead transform & coupled shade physics
  const updateDOMCoords = useCallback((x, y) => {
    const beadX = anchorX + x;
    const beadY = y;
    const ctrlX = anchorX + x * 0.45;
    const ctrlY = anchorY + (beadY - anchorY) * 0.55;
    const d = `M ${anchorX} ${anchorY} Q ${ctrlX} ${ctrlY} ${beadX} ${beadY}`;

    if (pathStringRef.current) pathStringRef.current.setAttribute('d', d);
    if (pathHighlightRef.current) pathHighlightRef.current.setAttribute('d', d);
    if (beadGroupRef.current) {
      beadGroupRef.current.setAttribute(
        'transform',
        `translate(${beadX}, ${beadY}) rotate(${x * 0.75})`
      );
    }

    const pullRatio = Math.max(0, Math.min(1, (y - REST_LENGTH) / TRIGGER_DIST));
    if (eyeletTensionRef.current) {
      eyeletTensionRef.current.setAttribute('opacity', (pullRatio * 0.65).toFixed(3));
      eyeletTensionRef.current.setAttribute('rx', (4.6 + pullRatio * 2.4).toFixed(2));
    }
    if (beadTensionRef.current) {
      beadTensionRef.current.setAttribute('opacity', (pullRatio * 0.55).toFixed(3));
    }

    const normX = Math.max(-1, Math.min(1, x / 28)) || 0;
    const normY = Math.max(-0.4, Math.min(1.5, (y - REST_LENGTH) / TRIGGER_DIST)) || 0;
    if (onPullMoveRef.current) {
      onPullMoveRef.current(normX, normY);
    }
  }, []);

  // Delta-Time Spring Snapback Animation Loop (Damped harmonic spring + pendulum sway)
  const startSpringAnimation = useCallback(() => {
    if (stateRef.current.animId) {
      cancelAnimationFrame(stateRef.current.animId);
      stateRef.current.animId = null;
    }

    const springK = 0.105;
    const dampingY = 0.84;
    const pendK = 0.055;
    const dampingX = 0.90;
    let lastTime = performance.now();

    const step = () => {
      const s = stateRef.current;
      if (s.isDragging) return;

      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 16.6667, 0.25), 2.5);
      lastTime = now;

      const dy = s.y - REST_LENGTH;
      s.vy = (s.vy - springK * dy * dt) * Math.pow(dampingY, dt);
      s.y += s.vy * dt;

      s.vx = (s.vx - pendK * s.x * dt) * Math.pow(dampingX, dt);
      s.x += s.vx * dt;

      updateDOMCoords(s.x, s.y);

      const remDy = s.y - REST_LENGTH;
      if (
        Math.abs(remDy) > 0.08 ||
        Math.abs(s.vy) > 0.08 ||
        Math.abs(s.x) > 0.08 ||
        Math.abs(s.vx) > 0.08
      ) {
        s.animId = requestAnimationFrame(step);
      } else {
        s.y = REST_LENGTH;
        s.x = 0;
        s.vy = 0;
        s.vx = 0;
        updateDOMCoords(0, REST_LENGTH);
        s.animId = null;
      }
    };

    stateRef.current.animId = requestAnimationFrame(step);
  }, [updateDOMCoords]);

  // Clean up animation frames on unmount
  useEffect(() => {
    return () => {
      const s = stateRef.current;
      if (s.animId) cancelAnimationFrame(s.animId);
      if (s.rafMoveId) cancelAnimationFrame(s.rafMoveId);
    };
  }, []);

  // Sync initial resting coords on mount
  useEffect(() => {
    updateDOMCoords(0, REST_LENGTH);
  }, [updateDOMCoords]);

  // Pointer Down - Instantaneous capture with subtle tactile feedback
  const handlePointerDown = (e) => {
    const s = stateRef.current;
    if (s.animId) {
      cancelAnimationFrame(s.animId);
      s.animId = null;
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback if pointer capture is unavailable
    }

    triggerHaptic([8]);

    s.isDragging = true;
    s.hasToggled = false;
    s.startY = e.clientY;
    s.startX = e.clientX;
    s.vy = 0;
    s.vx = 0;
  };

  // Pointer Move - Throttled with RAF & decoupled toggle (no duplicate sound here)
  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    const rawDy = e.clientY - s.startY;
    const rawDx = e.clientX - s.startX;

    let newY = REST_LENGTH + Math.max(0, rawDy * 0.85);
    if (newY > MAX_STRETCH) {
      newY = MAX_STRETCH + (newY - MAX_STRETCH) * 0.2;
    }

    const newX = Math.max(-28, Math.min(28, rawDx * 0.4));
    s.y = newY;
    s.x = newX;

    // Trigger toggle decoupled from pointer event frame; parent onToggle handles switch audio/haptic
    if (!s.hasToggled && newY - REST_LENGTH >= TRIGGER_DIST) {
      s.hasToggled = true;
      setTimeout(() => {
        if (onToggle) onToggle();
      }, 0);
    }

    if (!s.rafMoveId) {
      s.rafMoveId = requestAnimationFrame(() => {
        updateDOMCoords(s.x, s.y);
        s.rafMoveId = null;
      });
    }
  };

  // Pointer Up / Cancel - Smooth impulse without instant teleportation
  const handlePointerUp = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }

    if (s.rafMoveId) {
      cancelAnimationFrame(s.rafMoveId);
      s.rafMoveId = null;
    }

    s.isDragging = false;

    const rawDy = e.clientY - s.startY;
    const rawDx = e.clientX - s.startX;

    if (
      e.type !== 'pointercancel' &&
      !s.hasToggled &&
      Math.abs(rawDy) < 8 &&
      Math.abs(rawDx) < 8
    ) {
      s.hasToggled = true;
      setTimeout(() => {
        if (onToggle) onToggle();
      }, 0);
      // Smooth downward velocity impulse from current resting position (zero teleport jump)
      s.vy = 9.2;
      s.vx = 1.1;
    } else {
      s.vy = -(s.y - REST_LENGTH) * 0.18;
      s.vx = -s.x * 0.14;
    }

    startSpringAnimation();
  };

  const svgWidth = 80;
  const svgHeight = 180;
  const initialBeadX = anchorX;
  const initialBeadY = REST_LENGTH;
  const initialCtrlX = anchorX;
  const initialCtrlY = anchorY + (REST_LENGTH - anchorY) * 0.55;
  const initialD = `M ${anchorX} ${anchorY} Q ${initialCtrlX} ${initialCtrlY} ${initialBeadX} ${initialBeadY}`;

  const positionClass =
    className && className.trim()
      ? className.trim()
      : 'absolute top-14 sm:top-18 md:top-20 right-2 sm:right-3 md:right-4 z-30';

  return (
    <div
      className={`${positionClass} select-none touch-none cursor-grab active:cursor-grabbing will-change-transform`}
      style={{ width: '80px', height: '180px', touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      title="Tarik ke bawah atau klik tali saklar"
    >
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="overflow-visible pointer-events-none"
      >
        <defs>
          <linearGradient id={beadWoodId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isLampOn ? '#E0B282' : '#CFA070'} />
            <stop offset="35%" stopColor={isLampOn ? '#AE733F' : '#9A6638'} />
            <stop offset="72%" stopColor={isLampOn ? '#7D4E25' : '#6E4521'} />
            <stop offset="100%" stopColor="#4A2B11" />
          </linearGradient>

          <linearGradient id={beadBrassId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFF4D4" />
            <stop offset="48%" stopColor="#E8B44C" />
            <stop offset="100%" stopColor="#946222" />
          </linearGradient>

          <linearGradient id={cordEyeletId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F7E1AD" />
            <stop offset="48%" stopColor="#D69C3C" />
            <stop offset="100%" stopColor="#734A18" />
          </linearGradient>
        </defs>

        {/* Subtle Brass Tension Halo around Eyelet */}
        <ellipse
          ref={eyeletTensionRef}
          cx={anchorX}
          cy={anchorY + 0.5}
          rx="4.6"
          ry="1.9"
          fill="none"
          stroke={isLampOn ? '#FFE39E' : '#C99B64'}
          strokeWidth="0.85"
          opacity="0"
        />

        {/* 1. Brass Cord Eyelet / Socket Fitting at (40, 2) */}
        <g>
          <rect
            x={anchorX - 4.4}
            y="-0.6"
            width="8.8"
            height="2.4"
            rx="1"
            fill={`url(#${cordEyeletId})`}
            stroke={isLampOn ? '#FFE6A8' : '#9C7348'}
            strokeWidth="0.55"
          />
          <ellipse
            cx={anchorX}
            cy={anchorY}
            rx="3.7"
            ry="1.3"
            fill={`url(#${cordEyeletId})`}
            stroke={isLampOn ? '#6E4618' : '#8C673E'}
            strokeWidth="0.45"
          />
          <rect
            x={anchorX - 2.8}
            y="-0.1"
            width="2.5"
            height="0.7"
            rx="0.35"
            fill="#FFF8E3"
            fillOpacity={isLampOn ? '0.8' : '0.48'}
          />
          <ellipse
            cx={anchorX}
            cy={anchorY + 0.15}
            rx="1.7"
            ry="0.68"
            fill="#1C1108"
          />
        </g>

        {/* 2. Hanging Braided Cord with Bezier Curve */}
        <path
          ref={pathStringRef}
          d={initialD}
          fill="none"
          stroke={isLampOn ? '#966F4B' : '#6B533B'}
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Braided Cord Highlights (readable even when vault room is dark) */}
        <path
          ref={pathHighlightRef}
          d={initialD}
          fill="none"
          stroke={isLampOn ? '#FFE49E' : '#A68460'}
          strokeWidth="1.8"
          strokeDasharray="2 4"
          strokeOpacity={isLampOn ? '0.78' : '0.45'}
          strokeLinecap="round"
        />

        {/* 3. Wooden-Brass Acorn Handle with GPU CSS Drop-Shadow & Dynamic Tilt */}
        <g
          ref={beadGroupRef}
          transform={`translate(${initialBeadX}, ${initialBeadY}) rotate(0)`}
          style={{ filter: 'drop-shadow(1px 3px 2px rgba(0,0,0,0.78))' }}
        >
          {/* Subtle Pull-Tension Brass Ring */}
          <circle
            ref={beadTensionRef}
            cx="0"
            cy="8.2"
            r="6.5"
            fill="none"
            stroke={isLampOn ? '#FFE49E' : '#C99B64'}
            strokeWidth="0.75"
            opacity="0"
          />

          {/* Top Brass Ferrule Cap */}
          <rect
            x="-2.3"
            y="-2.2"
            width="4.6"
            height="3.2"
            rx="1.1"
            fill={`url(#${beadBrassId})`}
            stroke={isLampOn ? '#5C3B14' : '#9C7348'}
            strokeWidth="0.5"
          />

          {/* Carved Wooden Acorn Body */}
          <g>
            <path
              d="M 0 0 C 6 2, 7 12, 4 19 C 2 23, -2 23, -4 19 C -7 12, -6 2, 0 0 Z"
              fill={`url(#${beadWoodId})`}
              stroke={isLampOn ? '#FFE2A8' : '#9C7348'}
              strokeWidth="0.85"
            />

            {/* Inlaid Center Brass Collar + Specular Glint */}
            <rect
              x="-4.7"
              y="6.9"
              width="9.4"
              height="2.2"
              rx="0.6"
              fill={`url(#${beadBrassId})`}
              stroke={isLampOn ? '#6B4316' : '#4E3112'}
              strokeWidth="0.35"
            />
            <rect
              x="-3.3"
              y="7.3"
              width="2.9"
              height="0.7"
              rx="0.35"
              fill="#FFF9E6"
              fillOpacity={isLampOn ? '0.85' : '0.52'}
            />

            {/* Wood Specular Sheen */}
            <ellipse
              cx="-1.5"
              cy="9.2"
              rx="1.2"
              ry="4.9"
              fill="#FFFFFF"
              fillOpacity={isLampOn ? '0.45' : '0.26'}
            />

            {/* Bottom Brass Finial Tip + Glint */}
            <circle
              cx="0"
              cy="20.6"
              r="2.05"
              fill={`url(#${beadBrassId})`}
              stroke={isLampOn ? '#4A2B11' : '#8C6538'}
              strokeWidth="0.45"
            />
            <circle
              cx="-0.55"
              cy="20.1"
              r="0.6"
              fill="#FFF9E6"
              fillOpacity={isLampOn ? '0.82' : '0.48'}
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
