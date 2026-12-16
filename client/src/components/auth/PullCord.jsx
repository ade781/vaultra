import React, {
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useId,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { playLampSwitchClick, playCordReturnTick } from '../../utils/lampSound';

const TRIGGER_DIST = 28;
const MAX_EXTRA_STRETCH = 70;
const MAX_SWING_X = 32;
const ANCHOR_X = 40;
const ANCHOR_Y = 0;

const PullCord = forwardRef(function PullCord(
  {
    isLampOn,
    onToggle,
    onPullMove,
    onImpulse,
    onHoverChange,
    restLength = 68,
    className = '',
  },
  ref
) {
  const safeId = useId().replace(/[^a-zA-Z0-9_-]/g, '_');
  const beadWoodId = `cordWood_${safeId}`;
  const beadBrassId = `cordBrass_${safeId}`;
  const nozzleBrassId = `cordNozzle_${safeId}`;

  const pathStringRef = useRef(null);
  const pathHighlightRef = useRef(null);
  const beadGroupRef = useRef(null);
  const restLengthRef = useRef(restLength);
  const isLampOnRef = useRef(isLampOn);
  isLampOnRef.current = isLampOn;

  const callbacksRef = useRef({ onToggle, onPullMove, onImpulse, onHoverChange });
  callbacksRef.current = { onToggle, onPullMove, onImpulse, onHoverChange };

  const stateRef = useRef({
    y: restLength,
    x: 0,
    vy: 0,
    vx: 0,
    targetY: restLength,
    targetX: 0,
    grabOffsetY: 0,
    grabOffsetX: 0,
    detentDip: 0,
    accumulator: 0,
    isDragging: false,
    hasToggled: false,
    hasPlayedReturnTick: true,
    startY: 0,
    startX: 0,
    rafId: null,
    lastTime: 0,
  });

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const triggerHaptic = useCallback(() => {
    try {
      navigator?.vibrate?.(8);
    } catch {
      // Unsupported device
    }
  }, []);

  // Cubic Bezier keeps chain vertical right under the brass bell-nozzle before draping
  const updateDOMCoords = useCallback((x, y, vx = 0) => {
    const beadX = ANCHOR_X + x;
    const beadY = Math.max(ANCHOR_Y + 14, y);
    const spanY = Math.max(14, beadY - ANCHOR_Y);
    const whipLag = Math.max(-19, Math.min(19, vx * 0.032));

    const exitTangent = Math.min(18, Math.max(7, spanY * 0.24));
    const ctrl1X = ANCHOR_X + x * 0.05;
    const ctrl1Y = ANCHOR_Y + exitTangent;
    const ctrl2X = ANCHOR_X + x * 0.58 - whipLag;
    const ctrl2Y = ANCHOR_Y + spanY * 0.64 + Math.min(8.5, Math.abs(x) * 0.14);

    const d = `M ${ANCHOR_X} ${ANCHOR_Y} C ${ctrl1X.toFixed(2)} ${ctrl1Y.toFixed(2)}, ${ctrl2X.toFixed(2)} ${ctrl2Y.toFixed(2)}, ${beadX.toFixed(2)} ${beadY.toFixed(2)}`;
    const tilt = Math.max(-36, Math.min(36, x * 0.8 + vx * 0.038));

    pathStringRef.current?.setAttribute('d', d);
    pathHighlightRef.current?.setAttribute('d', d);
    beadGroupRef.current?.setAttribute(
      'transform',
      `translate(${beadX.toFixed(2)}, ${beadY.toFixed(2)}) rotate(${tilt.toFixed(2)})`
    );
  }, []);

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
    const stiffnessY = 235;
    const dampingY = 13.8;
    const stiffnessX = 132;
    const dampingX = 5.4;

    const step = (now) => {
      const dt = Math.min((now - s.lastTime) / 1000, 0.032);
      s.lastTime = now;
      const restY = restLengthRef.current;

      if (s.isDragging) {
        const alpha = 1 - Math.exp(-66 * dt);
        const prevX = s.x;
        const prevY = s.y;

        s.detentDip = s.detentDip > 0.02 ? s.detentDip * Math.exp(-22 * dt) : 0;
        s.x += (s.targetX - s.x) * alpha;
        s.y += (s.targetY + s.detentDip - s.y) * alpha;

        if (dt > 0.0001) {
          const velAlpha = 1 - Math.exp(-22 * dt);
          s.vx = Math.max(-920, Math.min(920, s.vx + ((s.x - prevX) / dt - s.vx) * velAlpha));
          s.vy = Math.max(-920, Math.min(920, s.vy + ((s.y - prevY) / dt - s.vy) * velAlpha));
        }

        const stretchDist = Math.max(0, s.y - restY);
        const stretchRatio = Math.min(1.25, stretchDist / TRIGGER_DIST);

        if (!s.hasToggled && stretchDist >= TRIGGER_DIST) {
          s.hasToggled = true;
          s.detentDip = 7.5;
          playLampSwitchClick({ turningOn: !isLampOnRef.current, variant: 'pull' });
          triggerHaptic();
          callbacksRef.current.onImpulse?.({ angularVel: 50, verticalKick: 23 });
          setTimeout(() => callbacksRef.current.onToggle?.(), 0);
        }

        updateDOMCoords(s.x, s.y, s.vx);
        callbacksRef.current.onPullMove?.({
          dx: s.x,
          dy: stretchDist,
          stretchRatio,
          isDragging: true,
        });

        s.rafId = requestAnimationFrame(step);
        return;
      }

      s.detentDip = 0;
      const prevDy = s.y - restY;
      s.accumulator = Math.min(s.accumulator + dt, FIXED_DT * MAX_SUBSTEPS);
      let substeps = 0;
      while (s.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
        s.vy += (-stiffnessY * (s.y - restY) - dampingY * s.vy) * FIXED_DT;
        s.y += s.vy * FIXED_DT;
        s.vx += (-stiffnessX * s.x - dampingX * s.vx) * FIXED_DT;
        s.x += s.vx * FIXED_DT;
        s.accumulator -= FIXED_DT;
        substeps++;
      }

      const dy = s.y - restY;
      if (!s.hasPlayedReturnTick && prevDy > 0 && dy <= 0) {
        s.hasPlayedReturnTick = true;
        if (Math.abs(s.vy) > 95) playCordReturnTick(Math.min(1, Math.abs(s.vy) / 380));
      }

      updateDOMCoords(s.x, s.y, s.vx);
      callbacksRef.current.onPullMove?.({ dx: s.x, dy, stretchRatio: 0, isDragging: false });

      if (
        Math.abs(dy) > 0.08 ||
        Math.abs(s.vy) > 1.2 ||
        Math.abs(s.x) > 0.08 ||
        Math.abs(s.vx) > 1.2
      ) {
        s.rafId = requestAnimationFrame(step);
      } else {
        s.y = restY;
        s.x = 0;
        s.vy = 0;
        s.vx = 0;
        s.accumulator = 0;
        s.hasPlayedReturnTick = true;
        updateDOMCoords(0, restY, 0);
        callbacksRef.current.onPullMove?.({ dx: 0, dy: 0, stretchRatio: 0, isDragging: false });
        s.rafId = null;
      }
    };

    s.rafId = requestAnimationFrame(step);
  }, [prefersReducedMotion, triggerHaptic, updateDOMCoords]);

  useImperativeHandle(
    ref,
    () => ({
      triggerRecoil(dir = 1, scale = 1) {
        const s = stateRef.current;
        if (s.isDragging) return;
        s.vy += 295 * scale;
        s.vx += dir * 130 * scale;
        s.hasPlayedReturnTick = false;
        ensureLoopRunning();
      },
    }),
    [ensureLoopRunning]
  );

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

  useEffect(() => {
    const s = stateRef.current;
    return () => {
      if (s.rafId) cancelAnimationFrame(s.rafId);
    };
  }, []);

  const handlePointerDown = (e) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback
    }
    const s = stateRef.current;
    s.isDragging = true;
    s.hasToggled = false;
    s.hasPlayedReturnTick = true;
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

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    const restY = restLengthRef.current;
    const rawDy = e.clientY - s.startY + s.grabOffsetY;
    const rawDx = e.clientX - s.startX + s.grabOffsetX;

    let elasticY;
    if (rawDy >= 0) {
      const baseStretch = MAX_EXTRA_STRETCH * Math.tanh(rawDy / 82);
      if (!s.hasToggled && baseStretch > TRIGGER_DIST * 0.45 && baseStretch < TRIGGER_DIST) {
        const phase = (baseStretch - TRIGGER_DIST * 0.45) / (TRIGGER_DIST * 0.55);
        elasticY = baseStretch - 2.6 * Math.sin(phase * Math.PI * 0.88);
      } else {
        elasticY = baseStretch;
      }
    } else {
      elasticY = -8 * Math.tanh(-rawDy / 28);
    }

    s.targetY = restY + elasticY;
    s.targetX = MAX_SWING_X * Math.tanh((rawDx * 0.64) / MAX_SWING_X);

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

  const handlePointerUp = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    s.isDragging = false;
    s.detentDip = 0;
    s.accumulator = 0;
    const pullDelta = Math.max(0, s.y - restLengthRef.current);
    s.hasPlayedReturnTick = pullDelta < 10;

    const rawDy = e.clientY - s.startY;
    const rawDx = e.clientX - s.startX;
    if (!s.hasToggled && Math.abs(rawDy) < 8 && Math.abs(rawDx) < 8) {
      s.hasToggled = true;
      s.hasPlayedReturnTick = false;
      s.vy = 520;
      s.vx = 135;
      playLampSwitchClick({ turningOn: !isLampOnRef.current, variant: 'pull' });
      triggerHaptic();
      callbacksRef.current.onImpulse?.({ angularVel: 64, verticalKick: 32 });
      setTimeout(() => callbacksRef.current.onToggle?.(), 0);
    } else {
      const kickDir = s.x !== 0 ? -Math.sign(s.x) : -1;
      s.vx += kickDir * (s.hasToggled ? 92 : 44);
      callbacksRef.current.onImpulse?.({
        angularVel: kickDir * Math.min(84, 24 + pullDelta * 0.85 + Math.abs(s.x) * 0.9),
        verticalKick: -Math.min(34, pullDelta * 0.55),
      });
    }
    ensureLoopRunning();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const s = stateRef.current;
      s.vy = 520;
      s.vx = 130;
      s.hasPlayedReturnTick = false;
      playLampSwitchClick({ turningOn: !isLampOnRef.current, variant: 'pull' });
      callbacksRef.current.onImpulse?.({ angularVel: 64, verticalKick: 30 });
      callbacksRef.current.onToggle?.();
      ensureLoopRunning();
    }
  };

  const svgWidth = 80;
  const svgHeight = Math.max(148, restLength + 106);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isLampOn}
      aria-label={isLampOn ? 'Tarik tali untuk mematikan lampu' : 'Tarik tali untuk menyalakan lampu'}
      className={`group/cord absolute z-30 select-none touch-none cursor-grab active:cursor-grabbing rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B574] ${className}`}
      style={{ width: `${svgWidth}px`, height: `${svgHeight}px`, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerEnter={() => callbacksRef.current.onHoverChange?.(true)}
      onPointerLeave={() => callbacksRef.current.onHoverChange?.(false)}
      onKeyDown={handleKeyDown}
      title="Tarik ke bawah atau klik rantai kuningan"
    >
      <svg
        width={svgWidth}
        height={svgHeight}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="overflow-visible pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={beadWoodId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isLampOn ? '#E6B988' : '#C28F5C'} />
            <stop offset="42%" stopColor={isLampOn ? '#AA6F3D' : '#88582D'} />
            <stop offset="100%" stopColor="#46280F" />
          </linearGradient>
          <linearGradient id={beadBrassId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFF4D4" />
            <stop offset="48%" stopColor="#E6B45A" />
            <stop offset="100%" stopColor="#8C5A1E" />
          </linearGradient>
          <linearGradient id={nozzleBrassId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5C3B14" />
            <stop offset="45%" stopColor="#F5DDAD" />
            <stop offset="100%" stopColor="#4A2E0E" />
          </linearGradient>
        </defs>

        <path
          d="M 37.2 -1 L 42.8 -1 L 43.8 3.6 C 43.8 4.6, 36.2 4.6, 36.2 3.6 Z"
          fill={`url(#${nozzleBrassId})`}
          stroke="#26170C"
          strokeWidth="0.55"
        />
        <ellipse cx="40" cy="3.8" rx="2.6" ry="0.9" fill="#140C07" />

        <path
          ref={pathStringRef}
          fill="none"
          stroke={isLampOn ? '#AC8053' : '#6A4E36'}
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <path
          ref={pathHighlightRef}
          fill="none"
          stroke={isLampOn ? '#FFEAAC' : '#C69E6B'}
          strokeWidth="2.15"
          strokeDasharray="1.4 4.1"
          strokeOpacity={isLampOn ? '0.92' : '0.64'}
          strokeLinecap="round"
        />

        <g ref={beadGroupRef}>
          <path
            d="M 0.9 1.6 C 7.4 4.1, 8.4 14.6, 5.0 21.7 C 2.8 25.8, -1.4 25.8, -3.6 21.7 C -7.0 14.6, -6.0 4.1, 0.9 1.6 Z"
            fill="#090503"
            fillOpacity="0.46"
          />
          <circle cx="0" cy="-3.2" r="1.5" fill={`url(#${beadBrassId})`} />
          <path
            d="M -3.2 -2.2 C -3.2 -3.1, 3.2 -3.1, 3.2 -2.2 L 4.2 1.4 C 4.2 2.2, -4.2 2.2, -4.2 1.4 Z"
            fill={`url(#${beadBrassId})`}
            stroke="#4A2B11"
            strokeWidth="0.5"
          />
          <path
            d="M 0 0.4 C 6.6 2.8, 7.6 13.2, 4.3 20.2 C 2.1 24.2, -2.1 24.2, -4.3 20.2 C -7.6 13.2, -6.6 2.8, 0 0.4 Z"
            fill={`url(#${beadWoodId})`}
            stroke={isLampOn ? '#FFE3A8' : '#B4885A'}
            strokeWidth="0.9"
          />
          <path
            d="M 0 0.4 C 6.6 2.8, 7.6 13.2, 4.3 20.2 C 2.1 24.2, -2.1 24.2, -4.3 20.2 C -7.6 13.2, -6.6 2.8, 0 0.4 Z"
            fill="none"
            stroke="#FFE9B3"
            strokeWidth="1.15"
            className="opacity-0 group-hover/cord:opacity-55 transition-opacity duration-150"
          />
          <rect x="-5.4" y="7.6" width="10.8" height="2.3" rx="0.9" fill={`url(#${beadBrassId})`} />
          <ellipse
            cx="-1.9"
            cy="11.2"
            rx="1.25"
            ry="4.8"
            fill="#FFFFFF"
            fillOpacity={isLampOn ? '0.46' : '0.28'}
          />
          <circle
            cx="0"
            cy="22.3"
            r="2.25"
            fill={`url(#${beadBrassId})`}
            stroke="#4A2B11"
            strokeWidth="0.45"
          />
        </g>
      </svg>
    </div>
  );
});

export default PullCord;
