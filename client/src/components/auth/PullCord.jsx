import React, {
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
  useId,
  forwardRef,
  useImperativeHandle,
} from 'react';
import {
  playLampSwitchClick,
  playCordReturnTick,
  playChainRattle,
} from '../../utils/lampSound';

const TRIGGER_DIST = 28;
const MAX_EXTRA_STRETCH = 70;
const MAX_SWING_X = 36;
const ANCHOR_X = 40;
const ANCHOR_Y = 0;

const NODE_COUNT = 7;
const SEG_COUNT = NODE_COUNT - 1;
const FIXED_DT = 1 / 120;
const MAX_SUBSTEPS = 4;
const GRAVITY = 1480;
const AIR_DRAG = 0.989;
const CONSTRAINT_ITERS = 6;

function createStraightNodes(length) {
  const seg = length / SEG_COUNT;
  const arr = [];
  for (let i = 0; i < NODE_COUNT; i++) {
    const y = ANCHOR_Y + i * seg;
    arr.push({ x: ANCHOR_X, y, px: ANCHOR_X, py: y });
  }
  return arr;
}

function buildSmoothChainPath(nodes) {
  if (nodes.length < 2) return '';
  let d = `M ${nodes[0].x.toFixed(2)} ${nodes[0].y.toFixed(2)}`;
  for (let i = 1; i < nodes.length - 1; i++) {
    const midX = (nodes[i].x + nodes[i + 1].x) * 0.5;
    const midY = (nodes[i].y + nodes[i + 1].y) * 0.5;
    d += ` Q ${nodes[i].x.toFixed(2)} ${nodes[i].y.toFixed(2)}, ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = nodes[nodes.length - 1];
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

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
  const beadShadowRef = useRef(null);
  const beadHighlightRef = useRef(null);

  const restLengthRef = useRef(restLength);
  const isLampOnRef = useRef(isLampOn);
  isLampOnRef.current = isLampOn;

  const callbacksRef = useRef({ onToggle, onPullMove, onImpulse, onHoverChange });
  callbacksRef.current = { onToggle, onPullMove, onImpulse, onHoverChange };

  const stateRef = useRef({
    nodes: createStraightNodes(restLength),
    extLength: 0,
    extVel: 0,
    beadAngle: 0,
    beadAngVel: 0,
    extAccelX: 0,
    targetX: ANCHOR_X,
    targetY: restLength,
    dragVx: 0,
    dragVy: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastPointerTime: 0,
    grabOffsetY: 0,
    grabOffsetX: 0,
    detentDip: 0,
    accumulator: 0,
    isDragging: false,
    hasToggled: false,
    hasPlayedReturnTick: true,
    prevEndX: ANCHOR_X,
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

  const updateDOMCoords = useCallback((nodes, beadAngleDeg) => {
    const d = buildSmoothChainPath(nodes);
    const tip = nodes[nodes.length - 1];
    const relX = tip.x - ANCHOR_X;
    const stretch = Math.max(0, tip.y - restLengthRef.current);

    pathStringRef.current?.setAttribute('d', d);
    pathHighlightRef.current?.setAttribute('d', d);
    beadGroupRef.current?.setAttribute(
      'transform',
      `translate(${tip.x.toFixed(2)}, ${Math.max(ANCHOR_Y + 12, tip.y).toFixed(2)}) rotate(${beadAngleDeg.toFixed(2)})`
    );

    if (beadShadowRef.current) {
      const shX = 0.9 + relX * 0.08 + Math.min(2.6, stretch * 0.035);
      const shY = 1.6 + Math.min(3.0, stretch * 0.04);
      const shOp = Math.max(0.22, 0.48 - stretch * 0.003);
      beadShadowRef.current.setAttribute('transform', `translate(${shX.toFixed(2)}, ${shY.toFixed(2)})`);
      beadShadowRef.current.setAttribute('fill-opacity', shOp.toFixed(3));
    }

    if (beadHighlightRef.current) {
      const specX = Math.max(-3.1, Math.min(1.6, -1.9 - beadAngleDeg * 0.035 - relX * 0.025));
      beadHighlightRef.current.setAttribute('cx', specX.toFixed(2));
    }
  }, []);

  const solveConstraints = useCallback((nodes, restSegLen, pinTip) => {
    for (let iter = 0; iter < CONSTRAINT_ITERS; iter++) {
      nodes[0].x = ANCHOR_X;
      nodes[0].y = ANCHOR_Y;
      if (pinTip) {
        const last = nodes[nodes.length - 1];
        last.x = pinTip.x;
        last.y = pinTip.y;
      }

      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i];
        const b = nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (dist - restSegLen) / dist;

        const pinA = i === 0;
        const pinB = Boolean(pinTip) && i + 1 === nodes.length - 1;

        if (pinA && pinB) continue;
        if (pinA) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else if (pinB) {
          a.x += dx * diff;
          a.y += dy * diff;
        } else {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
        }
      }
    }
  }, []);

  const ensureLoopRunning = useCallback(() => {
    const s = stateRef.current;
    if (s.rafId) return;

    if (prefersReducedMotion()) {
      const restY = restLengthRef.current;
      const tipX = s.isDragging ? s.targetX : ANCHOR_X;
      const tipY = s.isDragging ? s.targetY : restY;
      const nodes = createStraightNodes(restY);
      if (s.isDragging) {
        for (let i = 1; i < NODE_COUNT; i++) {
          const t = i / SEG_COUNT;
          nodes[i].x = ANCHOR_X + (tipX - ANCHOR_X) * t;
          nodes[i].y = ANCHOR_Y + (tipY - ANCHOR_Y) * t;
          nodes[i].px = nodes[i].x;
          nodes[i].py = nodes[i].y;
        }
      }
      s.nodes = nodes;
      s.extLength = 0;
      s.extVel = 0;
      s.beadAngle = 0;
      s.beadAngVel = 0;
      s.extAccelX = 0;
      updateDOMCoords(nodes, 0);
      return;
    }

    s.lastTime = performance.now();
    s.accumulator = 0;

    const springK = 240;
    const springD = 20.5;
    const beadK = 210;
    const beadD = 16.0;

    const step = (now) => {
      const dt = Math.min((now - s.lastTime) / 1000, 0.032);
      s.lastTime = now;
      const restY = restLengthRef.current;
      const nodes = s.nodes;
      const tip = nodes[NODE_COUNT - 1];

      if (s.isDragging) {
        // Responsive weighted follow so the walnut fob tracks the hand smoothly without rubbery lag
        const alpha = 1 - Math.exp(-44 * dt);
        s.detentDip = s.detentDip > 0.02 ? s.detentDip * Math.exp(-22 * dt) : 0;

        const nextTipX = tip.x + (s.targetX - tip.x) * alpha;
        const nextTipY = tip.y + (s.targetY + s.detentDip - tip.y) * alpha;
        const stretchDist = Math.max(0, nextTipY - restY);
        const effLen = Math.max(restY, Math.hypot(nextTipX - ANCHOR_X, nextTipY - ANCHOR_Y));
        const segLen = effLen / SEG_COUNT;

        s.extLength = Math.max(0, effLen - restY);
        s.extVel = 0;

        s.accumulator = Math.min(s.accumulator + dt, FIXED_DT * MAX_SUBSTEPS);
        let substeps = 0;
        while (s.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
          const dt2 = FIXED_DT * FIXED_DT;
          for (let i = 1; i < NODE_COUNT - 1; i++) {
            const n = nodes[i];
            const vx = (n.x - n.px) * 0.96;
            const vy = (n.y - n.py) * 0.96;
            n.px = n.x;
            n.py = n.y;
            n.x += vx + s.extAccelX * dt2;
            n.y += vy + GRAVITY * dt2;
          }
          solveConstraints(nodes, segLen, { x: nextTipX, y: Math.max(ANCHOR_Y + 14, nextTipY) });

          // Coupled bead angle follows the final chain segment with gentle lag
          const prev = nodes[NODE_COUNT - 2];
          const targetBead = Math.max(
            -40,
            Math.min(40, (Math.atan2(tip.x - prev.x, Math.max(2, tip.y - prev.y)) * 180) / Math.PI)
          );
          s.beadAngVel += (-beadK * (s.beadAngle - targetBead) - beadD * s.beadAngVel) * FIXED_DT;
          s.beadAngle += s.beadAngVel * FIXED_DT;

          s.extAccelX *= Math.exp(-16 * FIXED_DT);
          s.accumulator -= FIXED_DT;
          substeps++;
        }

        const stretchRatio = Math.min(1.25, stretchDist / TRIGGER_DIST);
        if (!s.hasToggled && stretchDist >= TRIGGER_DIST) {
          s.hasToggled = true;
          s.detentDip = 6.0;
          playLampSwitchClick({ turningOn: !isLampOnRef.current, variant: 'pull' });
          triggerHaptic();
          callbacksRef.current.onImpulse?.({ angularVel: 52, verticalKick: 24 });
          setTimeout(() => callbacksRef.current.onToggle?.(), 0);
        }

        updateDOMCoords(nodes, s.beadAngle);
        callbacksRef.current.onPullMove?.({
          dx: tip.x - ANCHOR_X,
          dy: stretchDist,
          stretchRatio,
          isDragging: true,
        });

        s.rafId = requestAnimationFrame(step);
        return;
      }

      // Free Verlet swing + vertical extension spring rebound
      s.detentDip = 0;
      const prevExt = s.extLength;
      const prevRelX = s.prevEndX - ANCHOR_X;

      s.accumulator = Math.min(s.accumulator + dt, FIXED_DT * MAX_SUBSTEPS);
      let substeps = 0;
      while (s.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
        s.extVel += (-springK * s.extLength - springD * s.extVel) * FIXED_DT;
        s.extLength += s.extVel * FIXED_DT;
        const clampedExt = Math.max(-6, Math.min(MAX_EXTRA_STRETCH, s.extLength));
        const segLen = Math.max(8, (restY + clampedExt) / SEG_COUNT);
        const dt2 = FIXED_DT * FIXED_DT;

        for (let i = 1; i < NODE_COUNT; i++) {
          const n = nodes[i];
          const vx = (n.x - n.px) * AIR_DRAG;
          const vy = (n.y - n.py) * AIR_DRAG;
          n.px = n.x;
          n.py = n.y;
          const massMult = i === NODE_COUNT - 1 ? 1.0 : 0.72;
          n.x += vx + s.extAccelX * massMult * dt2;
          n.y += vy + GRAVITY * dt2;
        }

        solveConstraints(nodes, segLen, null);

        const prev = nodes[NODE_COUNT - 2];
        const segAngle = Math.max(
          -40,
          Math.min(40, (Math.atan2(tip.x - prev.x, Math.max(2, tip.y - prev.y)) * 180) / Math.PI)
        );
        const tipVx = (tip.x - tip.px) / FIXED_DT;
        const targetBead = Math.max(-44, Math.min(44, segAngle - tipVx * 0.014));
        s.beadAngVel += (-beadK * (s.beadAngle - targetBead) - beadD * s.beadAngVel) * FIXED_DT;
        s.beadAngle += s.beadAngVel * FIXED_DT;

        s.extAccelX *= Math.exp(-14 * FIXED_DT);
        s.accumulator -= FIXED_DT;
        substeps++;
      }

      if (!s.hasPlayedReturnTick && prevExt > 0 && s.extLength <= 0) {
        s.hasPlayedReturnTick = true;
        if (Math.abs(s.extVel) > 85) {
          playCordReturnTick(Math.min(1, Math.abs(s.extVel) / 360));
        }
      }

      const relX = tip.x - ANCHOR_X;
      const tipSpeedX = Math.abs(tip.x - tip.px) / FIXED_DT;
      if (
        ((prevRelX < 0 && relX >= 0) || (prevRelX > 0 && relX <= 0)) &&
        tipSpeedX > 220
      ) {
        playChainRattle(Math.min(1, tipSpeedX / 680));
      }
      s.prevEndX = tip.x;

      updateDOMCoords(nodes, s.beadAngle);
      callbacksRef.current.onPullMove?.({
        dx: relX,
        dy: s.extLength,
        stretchRatio: 0,
        isDragging: false,
      });

      // Energy check so loop stops completely at rest (0% idle CPU)
      let maxMotion = Math.abs(s.extLength) + Math.abs(s.extVel) * 0.05;
      maxMotion += Math.abs(s.beadAngle) * 0.08 + Math.abs(s.beadAngVel) * 0.02;
      maxMotion += Math.abs(s.extAccelX) * 0.01;
      for (let i = 1; i < NODE_COUNT; i++) {
        const n = nodes[i];
        maxMotion += Math.abs(n.x - ANCHOR_X) * 0.25;
        maxMotion += Math.abs(n.x - n.px) * 18 + Math.abs(n.y - n.py) * 18;
      }

      if (maxMotion > 0.45) {
        s.rafId = requestAnimationFrame(step);
      } else {
        s.nodes = createStraightNodes(restY);
        s.extLength = 0;
        s.extVel = 0;
        s.beadAngle = 0;
        s.beadAngVel = 0;
        s.extAccelX = 0;
        s.prevEndX = ANCHOR_X;
        s.accumulator = 0;
        s.hasPlayedReturnTick = true;
        updateDOMCoords(s.nodes, 0);
        callbacksRef.current.onPullMove?.({ dx: 0, dy: 0, stretchRatio: 0, isDragging: false });
        s.rafId = null;
      }
    };

    s.rafId = requestAnimationFrame(step);
  }, [prefersReducedMotion, solveConstraints, triggerHaptic, updateDOMCoords]);

  useImperativeHandle(
    ref,
    () => ({
      triggerRecoil(dir = 1, scale = 1) {
        const s = stateRef.current;
        if (s.isDragging) return;
        const nodes = s.nodes;
        const tip = nodes[NODE_COUNT - 1];
        s.extVel += 265 * scale;
        const impulsePx = (145 * dir * scale) * FIXED_DT;
        for (let i = 1; i < NODE_COUNT; i++) {
          const w = i / SEG_COUNT;
          nodes[i].px -= impulsePx * w;
        }
        s.beadAngVel += dir * 180 * scale;
        s.prevEndX = tip.x;
        s.hasPlayedReturnTick = false;
        ensureLoopRunning();
      },
      applyExternalAccel(accelX) {
        const s = stateRef.current;
        if (s.isDragging || !Number.isFinite(accelX) || Math.abs(accelX) < 12) return;
        const clamped = Math.max(-420, Math.min(420, accelX));
        s.extAccelX = Math.max(-480, Math.min(480, s.extAccelX + clamped * 0.4));
        ensureLoopRunning();
      },
    }),
    [ensureLoopRunning]
  );

  useLayoutEffect(() => {
    restLengthRef.current = restLength;
    const s = stateRef.current;
    if (!s.isDragging && !s.rafId) {
      s.nodes = createStraightNodes(restLength);
      s.extLength = 0;
      s.extVel = 0;
      s.beadAngle = 0;
      s.beadAngVel = 0;
      s.targetX = ANCHOR_X;
      s.targetY = restLength;
      s.prevEndX = ANCHOR_X;
      updateDOMCoords(s.nodes, 0);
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
    const tip = s.nodes[NODE_COUNT - 1];
    s.isDragging = true;
    s.hasToggled = false;
    s.hasPlayedReturnTick = true;
    s.detentDip = 0;
    s.accumulator = 0;
    s.startY = e.clientY;
    s.startX = e.clientX;
    s.lastPointerX = e.clientX;
    s.lastPointerY = e.clientY;
    s.lastPointerTime = performance.now();
    s.dragVx = 0;
    s.dragVy = 0;
    s.grabOffsetY = tip.y - restLengthRef.current;
    s.grabOffsetX = tip.x - ANCHOR_X;
    s.targetY = tip.y;
    s.targetX = tip.x;
    ensureLoopRunning();
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;

    const now = performance.now();
    const dt = Math.max(0.004, (now - s.lastPointerTime) / 1000);
    const instVx = (e.clientX - s.lastPointerX) / dt;
    const instVy = (e.clientY - s.lastPointerY) / dt;
    s.dragVx = Math.max(-960, Math.min(960, s.dragVx * 0.45 + instVx * 0.55));
    s.dragVy = Math.max(-960, Math.min(960, s.dragVy * 0.45 + instVy * 0.55));
    s.lastPointerX = e.clientX;
    s.lastPointerY = e.clientY;
    s.lastPointerTime = now;

    const restY = restLengthRef.current;
    const rawDy = e.clientY - s.startY + s.grabOffsetY;
    const rawDx = e.clientX - s.startX + s.grabOffsetX;

    let elasticY;
    if (rawDy >= 0) {
      const baseStretch = MAX_EXTRA_STRETCH * Math.tanh(rawDy / 84);
      // Continuous 2-stage mechanical detent: slight resistance swell right before TRIGGER_DIST
      if (!s.hasToggled && baseStretch > TRIGGER_DIST * 0.52 && baseStretch < TRIGGER_DIST) {
        const phase = (baseStretch - TRIGGER_DIST * 0.52) / (TRIGGER_DIST * 0.48);
        elasticY = baseStretch - 2.2 * Math.sin(phase * Math.PI);
      } else {
        elasticY = baseStretch;
      }
    } else {
      // Allow slight upward slack push
      elasticY = -16 * Math.tanh(-rawDy / 34);
    }

    s.targetY = restY + elasticY;
    s.targetX = ANCHOR_X + MAX_SWING_X * Math.tanh((rawDx * 0.72) / MAX_SWING_X);

    if (prefersReducedMotion()) {
      const nodes = createStraightNodes(restY);
      for (let i = 1; i < NODE_COUNT; i++) {
        const t = i / SEG_COUNT;
        nodes[i].x = ANCHOR_X + (s.targetX - ANCHOR_X) * t;
        nodes[i].y = ANCHOR_Y + (s.targetY - ANCHOR_Y) * t;
        nodes[i].px = nodes[i].x;
        nodes[i].py = nodes[i].y;
      }
      s.nodes = nodes;
      updateDOMCoords(nodes, 0);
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

    const tip = s.nodes[NODE_COUNT - 1];
    const relX = tip.x - ANCHOR_X;
    const pullDelta = Math.max(0, tip.y - restLengthRef.current);
    s.hasPlayedReturnTick = pullDelta < 10;

    const rawDy = e.clientY - s.startY;
    const rawDx = e.clientX - s.startX;

    if (!s.hasToggled && Math.abs(rawDy) < 8 && Math.abs(rawDx) < 8) {
      // Simple click/tap impulse
      s.hasToggled = true;
      s.hasPlayedReturnTick = false;
      s.extVel = 460;
      const kickPx = 155 * FIXED_DT;
      for (let i = 1; i < NODE_COUNT; i++) {
        s.nodes[i].px -= kickPx * (i / SEG_COUNT);
      }
      s.beadAngVel += 210;
      playLampSwitchClick({ turningOn: !isLampOnRef.current, variant: 'pull' });
      triggerHaptic();
      callbacksRef.current.onImpulse?.({ angularVel: 64, verticalKick: 32 });
      setTimeout(() => callbacksRef.current.onToggle?.(), 0);
    } else {
      // Inherit flick velocity only if pointer moved recently; avoids phantom launch after pause
      const idleMs = performance.now() - s.lastPointerTime;
      const flickDecay = idleMs > 75 ? 0 : Math.max(0, 1 - idleMs / 75);
      const releaseVx = Math.max(-720, Math.min(720, s.dragVx * 0.65 * flickDecay));
      const releaseVy = Math.max(-460, Math.min(460, s.dragVy * 0.4 * flickDecay));
      for (let i = 1; i < NODE_COUNT; i++) {
        const w = i / SEG_COUNT;
        s.nodes[i].px = s.nodes[i].x - releaseVx * w * FIXED_DT;
        s.nodes[i].py = s.nodes[i].y - releaseVy * w * FIXED_DT;
      }
      s.extVel = Math.max(-360, Math.min(360, releaseVy * 0.48));
      s.beadAngVel -= releaseVx * 0.2;

      const kickDir = relX !== 0 ? -Math.sign(relX) : -1;
      callbacksRef.current.onImpulse?.({
        angularVel: kickDir * Math.min(84, 24 + pullDelta * 0.85 + Math.abs(relX) * 0.9),
        verticalKick: -Math.min(34, pullDelta * 0.55),
      });
    }
    ensureLoopRunning();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const s = stateRef.current;
      s.extVel = 460;
      const kickPx = 150 * FIXED_DT;
      for (let i = 1; i < NODE_COUNT; i++) {
        s.nodes[i].px -= kickPx * (i / SEG_COUNT);
      }
      s.beadAngVel += 195;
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
          strokeLinejoin="round"
        />
        <path
          ref={pathHighlightRef}
          fill="none"
          stroke={isLampOn ? '#FFEAAC' : '#C69E6B'}
          strokeWidth="2.15"
          strokeDasharray="1.4 4.1"
          strokeOpacity={isLampOn ? '0.92' : '0.64'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <g ref={beadGroupRef}>
          <path
            ref={beadShadowRef}
            d="M 0 0.4 C 6.6 2.8, 7.6 13.2, 4.3 20.2 C 2.1 24.2, -2.1 24.2, -4.3 20.2 C -7.6 13.2, -6.6 2.8, 0 0.4 Z"
            transform="translate(0.9, 1.6)"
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
            ref={beadHighlightRef}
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
