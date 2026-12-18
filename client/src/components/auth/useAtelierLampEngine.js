import { useRef, useEffect, useCallback, useImperativeHandle } from 'react';

export const DIMMER_LEVELS = [
  { id: 'ember', scale: 0.68, keyAngle: -22, label: 'Bara Temaram' },
  { id: 'atelier', scale: 1.0, keyAngle: 0, label: 'Hangat Atelier' },
  { id: 'focus', scale: 1.22, keyAngle: 22, label: 'Fokus Terang' },
];

export const DUST_MOTES = [
  { x: 186, y: 54, r: 1.45, ampX: 11, ampY: 14, freq: 1.15, phase: 0.4 },
  { x: 246, y: 78, r: 1.8, ampX: -13, ampY: 16, freq: 0.92, phase: 1.7 },
  { x: 212, y: 118, r: 1.35, ampX: 9, ampY: -12, freq: 1.34, phase: 2.9 },
  { x: 162, y: 152, r: 1.95, ampX: -10, ampY: 15, freq: 0.86, phase: 4.1 },
  { x: 274, y: 164, r: 1.5, ampX: 12, ampY: 13, freq: 1.08, phase: 5.2 },
  { x: 222, y: 212, r: 1.65, ampX: -9, ampY: 17, freq: 0.98, phase: 3.5 },
];

/**
 * Unified 120Hz dt-invariant physics + incandescent filament thermal simulation.
 * Mutates SVG/DOM refs imperatively (0 React re-renders per frame, 0% idle CPU at rest).
 */
export function useAtelierLampEngine({
  isLampOn,
  dimmerStep,
  isMobileViewport,
  cabinetLightRef,
  pullCordRef = null,
  forwardedRef,
}) {
  const domRefs = {
    headPivotRef: useRef(null),
    wallHaloRef: useRef(null),
    offEmberHaloRef: useRef(null),
    conicBeamRef: useRef(null),
    coreConeRef: useRef(null),
    bulbBloomRef: useRef(null),
    reflectorLitRef: useRef(null),
    rimLitRef: useRef(null),
    bulbGlassLitRef: useRef(null),
    filamentEmberRef: useRef(null),
    filamentHotRef: useRef(null),
    stemCatchRef: useRef(null),
    floorPoolRef: useRef(null),
    dustGroupRef: useRef(null),
    dustMoteRefs: useRef([]),
  };

  const prevLampOnRef = useRef(isLampOn);
  const isMobileRef = useRef(isMobileViewport);
  isMobileRef.current = isMobileViewport;

  const prefersReducedMotion = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const simRef = useRef({
    angle: 0,
    angularVel: 0,
    offsetY: 0,
    velY: 0,
    coreLagAngle: 0,
    pullTargetAngle: 0,
    pullTargetY: 0,
    inspectAngle: 0,
    isLampOn,
    dimmerScale: 1.0,
    prePullRatio: 0,
    isHovered: false,
    isInspecting: false,
    filamentWhite: isLampOn ? 1 : 0,
    filamentEmber: isLampOn ? 1 : 0,
    roomBeam: isLampOn ? 1 : 0,
    surgeElapsed: 99,
    surgeActive: false,
    brownoutElapsed: 99,
    brownoutActive: false,
    unlockElapsed: 99,
    unlockActive: false,
    dustEnergy: 0,
    dustClock: 0,
    accumulator: 0,
    rafId: null,
    lastTime: 0,
  });

  const applyVisualFrame = useCallback(
    (s) => {
      if (domRefs.headPivotRef.current) {
        domRefs.headPivotRef.current.style.transform =
          Math.abs(s.angle) < 0.004 && Math.abs(s.offsetY) < 0.02
            ? ''
            : `translate3d(0, ${s.offsetY.toFixed(2)}px, 0) rotate(${s.angle.toFixed(3)}deg)`;
      }

      const beam = Math.max(0, Math.min(1.42, s.roomBeam));
      const normBeam = Math.min(1, beam);
      const hot = Math.max(0, Math.min(1.35, s.filamentWhite));
      const ember = Math.max(0, Math.min(1.2, s.filamentEmber));

      if (domRefs.wallHaloRef.current) {
        domRefs.wallHaloRef.current.style.opacity = Math.min(1, beam * 0.92).toFixed(3);
      }
      if (domRefs.offEmberHaloRef.current) {
        const offOpacity = Math.max(0, 1 - normBeam * 1.25) * (0.85 + ember * 0.4);
        domRefs.offEmberHaloRef.current.style.opacity = Math.min(1, offOpacity).toFixed(3);
      }
      if (domRefs.conicBeamRef.current) {
        domRefs.conicBeamRef.current.style.opacity = Math.min(1, beam * 0.94).toFixed(3);
        const beamScale = 0.92 + Math.min(1, normBeam) * 0.08;
        domRefs.conicBeamRef.current.style.transform = `scale3d(${beamScale.toFixed(3)}, ${beamScale.toFixed(3)}, 1)`;
      }
      if (domRefs.coreConeRef.current) {
        domRefs.coreConeRef.current.style.opacity = Math.min(1, beam * 0.92).toFixed(3);
        const relLag = (s.coreLagAngle - s.angle) * 0.45;
        domRefs.coreConeRef.current.style.transform =
          Math.abs(relLag) < 0.01 ? '' : `rotate(${relLag.toFixed(3)}deg)`;
      }
      if (domRefs.bulbBloomRef.current) {
        domRefs.bulbBloomRef.current.style.opacity = Math.min(
          1,
          hot * 0.84 + ember * 0.16
        ).toFixed(3);
      }

      domRefs.reflectorLitRef.current?.setAttribute(
        'opacity',
        Math.min(1, hot * 0.86 + ember * 0.14).toFixed(3)
      );
      domRefs.rimLitRef.current?.setAttribute(
        'opacity',
        Math.min(1, normBeam * 0.95).toFixed(3)
      );
      domRefs.bulbGlassLitRef.current?.setAttribute(
        'opacity',
        Math.min(1, 0.08 + hot * 0.84 + ember * 0.18).toFixed(3)
      );
      domRefs.filamentEmberRef.current?.setAttribute('opacity', Math.min(1, ember).toFixed(3));
      domRefs.filamentHotRef.current?.setAttribute('opacity', Math.min(1, hot).toFixed(3));
      domRefs.stemCatchRef.current?.setAttribute(
        'opacity',
        Math.min(1, beam * 0.9).toFixed(3)
      );

      if (domRefs.floorPoolRef.current) {
        domRefs.floorPoolRef.current.style.opacity = Math.min(1, beam * 0.94).toFixed(3);
        const shiftX = s.angle * 3.5;
        const stretchX = 1 + Math.abs(s.angle) * 0.014;
        domRefs.floorPoolRef.current.style.transform =
          Math.abs(shiftX) < 0.05
            ? ''
            : `translate3d(${shiftX.toFixed(2)}px, 0, 0) scaleX(${stretchX.toFixed(3)})`;
      }

      if (domRefs.dustGroupRef.current) {
        const dustOp = Math.min(0.85, s.dustEnergy * normBeam * 0.82);
        domRefs.dustGroupRef.current.setAttribute('opacity', dustOp.toFixed(3));
        if (dustOp > 0.01) {
          const t = s.dustClock;
          for (let i = 0; i < DUST_MOTES.length; i++) {
            const node = domRefs.dustMoteRefs.current[i];
            if (!node) continue;
            const m = DUST_MOTES[i];
            const dx = Math.sin(t * m.freq + m.phase) * m.ampX * (0.45 + s.dustEnergy * 0.55);
            const dy = Math.cos(t * m.freq * 0.78 + m.phase) * m.ampY * (0.4 + s.dustEnergy * 0.6);
            node.setAttribute(
              'transform',
              `translate(${(m.x + dx).toFixed(2)}, ${(m.y + dy).toFixed(2)})`
            );
          }
        }
      }

      if (cabinetLightRef?.current) {
        const cabEl = cabinetLightRef.current;
        const angleMod = isMobileRef.current ? 1 : 1 + s.angle * 0.032;
        const cabOp = Math.max(0, Math.min(1, beam * 0.88 * angleMod));
        const cabShiftX = isMobileRef.current ? s.angle * 1.4 : s.angle * 2.1;
        const cabShiftY = s.offsetY * 0.9;
        cabEl.style.opacity = cabOp.toFixed(3);
        cabEl.style.transform =
          Math.abs(cabShiftX) < 0.05 && Math.abs(cabShiftY) < 0.05
            ? ''
            : `translate3d(${cabShiftX.toFixed(2)}px, ${cabShiftY.toFixed(2)}px, 0)`;
      }
    },
    [cabinetLightRef]
  );

  const ensureSimRunning = useCallback(() => {
    const s = simRef.current;

    if (prefersReducedMotion()) {
      const base = s.isLampOn ? s.dimmerScale + (s.isInspecting ? 0.08 : 0) : 0;
      s.angle = 0;
      s.angularVel = 0;
      s.offsetY = 0;
      s.velY = 0;
      s.coreLagAngle = 0;
      s.filamentWhite = base;
      s.filamentEmber = s.isLampOn ? Math.min(1.1, base) : s.prePullRatio * 0.3;
      s.roomBeam = base;
      s.dustEnergy = 0;
      s.surgeActive = false;
      s.brownoutActive = false;
      s.unlockActive = false;
      applyVisualFrame(s);
      return;
    }

    if (s.rafId) return;
    s.lastTime = performance.now();
    s.accumulator = 0;

    const FIXED_DT = 1 / 120;
    const MAX_SUBSTEPS = 4;

    const step = (now) => {
      const dt = Math.min((now - s.lastTime) / 1000, 0.032);
      s.lastTime = now;

      const mobile = isMobileRef.current;
      const stiffnessAngle = mobile ? 94 : 164;
      const dampingAngle = mobile ? 5.5 : 10.4;
      const stiffnessY = 236;
      const dampingY = 15.2;

      const totalTargetAngle = s.pullTargetAngle + (mobile ? 0 : s.inspectAngle);
      const totalTargetY = s.pullTargetY;

      const prevAngularVel = s.angularVel;
      s.accumulator = Math.min(s.accumulator + dt, FIXED_DT * MAX_SUBSTEPS);
      let substeps = 0;
      while (s.accumulator >= FIXED_DT && substeps < MAX_SUBSTEPS) {
        s.angularVel +=
          (-stiffnessAngle * (s.angle - totalTargetAngle) - dampingAngle * s.angularVel) *
          FIXED_DT;
        s.angle += s.angularVel * FIXED_DT;
        s.velY += (-stiffnessY * (s.offsetY - totalTargetY) - dampingY * s.velY) * FIXED_DT;
        s.offsetY += s.velY * FIXED_DT;
        s.accumulator -= FIXED_DT;
        substeps++;
      }

      if (dt > 0.0001 && pullCordRef?.current?.applyExternalAccel) {
        const angularAccel = (s.angularVel - prevAngularVel) / dt;
        if (Math.abs(angularAccel) > 18) {
          pullCordRef.current.applyExternalAccel(-angularAccel * 0.55);
        }
      }

      s.coreLagAngle += (s.angle - s.coreLagAngle) * (1 - Math.exp(-16 * dt));

      let transientMult = 1;
      let transientAdd = 0;

      if (s.surgeActive) {
        s.surgeElapsed += dt;
        if (s.surgeElapsed < 0.38) {
          const env = Math.sin((s.surgeElapsed / 0.38) * Math.PI);
          const shimmer = Math.sin(s.surgeElapsed * 56) * 0.024 * (1 - s.surgeElapsed / 0.38);
          transientAdd += env * 0.11 + shimmer;
        } else {
          s.surgeActive = false;
        }
      }

      if (s.brownoutActive) {
        s.brownoutElapsed += dt;
        if (s.brownoutElapsed < 0.26) {
          const p = s.brownoutElapsed / 0.26;
          const dip = Math.sin(p * Math.PI) * (0.24 + 0.11 * Math.cos(p * Math.PI * 4));
          transientMult *= Math.max(0.58, 1 - dip);
        } else {
          s.brownoutActive = false;
        }
      }

      if (s.unlockActive) {
        s.unlockElapsed += dt;
        if (s.unlockElapsed < 0.32) {
          transientAdd += Math.sin((s.unlockElapsed / 0.32) * Math.PI) * 0.2;
        } else {
          s.unlockActive = false;
        }
      }

      const baseLit = s.isLampOn
        ? (s.dimmerScale + (s.isInspecting ? 0.08 : 0)) * transientMult + transientAdd
        : 0;
      const prePullTremor =
        !s.isLampOn && s.prePullRatio > 0.65 && s.prePullRatio < 1.0
          ? Math.sin(now * 0.095) * 0.025 * (s.prePullRatio - 0.65)
          : 0;
      const preWarm = !s.isLampOn
        ? Math.max(0, Math.max(s.prePullRatio * 0.34, s.isHovered ? 0.11 : 0) + prePullTremor)
        : 0;

      const targetWhite = s.isLampOn ? Math.max(0, baseLit) : 0;
      const targetEmber = s.isLampOn ? Math.min(1.18, baseLit * 1.04) : preWarm;
      const targetBeam = s.isLampOn ? Math.max(0, baseLit) : 0;

      const whiteRate = targetWhite >= s.filamentWhite ? 26 : 15;
      const emberRate = targetEmber >= s.filamentEmber ? 34 : 5.8;
      const beamRate = targetBeam >= s.roomBeam ? 11.5 : 18.5;

      s.filamentWhite += (targetWhite - s.filamentWhite) * (1 - Math.exp(-whiteRate * dt));
      s.filamentEmber += (targetEmber - s.filamentEmber) * (1 - Math.exp(-emberRate * dt));
      s.roomBeam += (targetBeam - s.roomBeam) * (1 - Math.exp(-beamRate * dt));

      const motionEnergy = Math.min(1, Math.abs(s.angularVel) / 48);
      s.dustEnergy =
        motionEnergy * 0.72 > s.dustEnergy
          ? motionEnergy * 0.72
          : Math.max(0, s.dustEnergy - 0.34 * dt);
      if (s.dustEnergy > 0.01) s.dustClock += dt;

      applyVisualFrame(s);

      const mechMoving =
        Math.abs(s.angle - totalTargetAngle) > 0.008 ||
        Math.abs(s.angularVel) > 0.22 ||
        Math.abs(s.offsetY - totalTargetY) > 0.04 ||
        Math.abs(s.velY) > 0.5 ||
        Math.abs(s.coreLagAngle - s.angle) > 0.015;

      const thermalMoving =
        Math.abs(targetWhite - s.filamentWhite) > 0.004 ||
        Math.abs(targetEmber - s.filamentEmber) > 0.004 ||
        Math.abs(targetBeam - s.roomBeam) > 0.004 ||
        s.surgeActive ||
        s.brownoutActive ||
        s.unlockActive ||
        (s.isLampOn && s.dustEnergy > 0.012);

      if (mechMoving || thermalMoving) {
        s.rafId = requestAnimationFrame(step);
      } else {
        s.angle = totalTargetAngle;
        s.angularVel = 0;
        s.offsetY = totalTargetY;
        s.velY = 0;
        s.coreLagAngle = totalTargetAngle;
        s.filamentWhite = targetWhite;
        s.filamentEmber = targetEmber;
        s.roomBeam = targetBeam;
        s.dustEnergy = 0;
        s.accumulator = 0;
        applyVisualFrame(s);
        s.rafId = null;
      }
    };

    s.rafId = requestAnimationFrame(step);
  }, [applyVisualFrame, prefersReducedMotion]);

  useImperativeHandle(
    forwardedRef,
    () => ({
      triggerTransient(type) {
        const s = simRef.current;
        if (type === 'error-dip' && s.isLampOn) {
          s.brownoutActive = true;
          s.brownoutElapsed = 0;
          s.angularVel -= 18;
          s.dustEnergy = Math.max(s.dustEnergy, 0.55);
          ensureSimRunning();
        } else if (type === 'unlock-surge' && s.isLampOn) {
          s.unlockActive = true;
          s.unlockElapsed = 0;
          s.dustEnergy = Math.max(s.dustEnergy, 0.85);
          ensureSimRunning();
        }
      },
      setInspectMode(active) {
        const s = simRef.current;
        const next = Boolean(active);
        if (s.isInspecting === next) return;
        s.isInspecting = next;
        s.inspectAngle = next && s.isLampOn ? 1.55 : 0;
        ensureSimRunning();
      },
    }),
    [ensureSimRunning]
  );

  useEffect(() => {
    const s = simRef.current;
    const wasOn = prevLampOnRef.current;
    prevLampOnRef.current = isLampOn;

    s.isLampOn = isLampOn;
    s.dimmerScale = DIMMER_LEVELS[dimmerStep]?.scale ?? 1.0;

    if (isLampOn && !wasOn) {
      s.prePullRatio = 0;
      s.surgeActive = true;
      s.surgeElapsed = 0;
      s.dustEnergy = 0.95;
    } else if (!isLampOn && wasOn) {
      s.inspectAngle = 0;
      s.surgeActive = false;
      s.brownoutActive = false;
    }

    ensureSimRunning();
  }, [isLampOn, dimmerStep, ensureSimRunning]);

  useEffect(() => {
    const s = simRef.current;
    applyVisualFrame(s);
    return () => {
      if (s.rafId) cancelAnimationFrame(s.rafId);
    };
  }, [applyVisualFrame]);

  const handlePullMove = useCallback(
    ({ dx, dy, stretchRatio, isDragging }) => {
      const s = simRef.current;
      const maxTilt = isMobileRef.current ? 7.2 : 6.2;

      if (isDragging) {
        const torque = stretchRatio * (isMobileRef.current ? 3.2 : 2.8) + dx * 0.075;
        s.pullTargetAngle = Math.max(-maxTilt, Math.min(maxTilt, torque));
        s.pullTargetY = Math.min(2.8, Math.max(-0.8, dy * 0.032));
        s.prePullRatio = !s.isLampOn ? Math.max(0, Math.min(1, stretchRatio)) : 0;
      } else {
        const reboundTorque = dx * 0.045 + dy * 0.025;
        s.pullTargetAngle = Math.max(-maxTilt * 0.65, Math.min(maxTilt * 0.65, reboundTorque));
        s.pullTargetY = Math.max(-1.0, Math.min(1.6, dy * 0.016));
        s.prePullRatio = 0;
      }
      ensureSimRunning();
    },
    [ensureSimRunning]
  );

  const handleImpulse = useCallback(
    ({ angularVel = 54, verticalKick = 26 }) => {
      const s = simRef.current;
      s.angularVel += angularVel;
      s.velY += verticalKick;
      s.dustEnergy = Math.max(s.dustEnergy, 0.8);
      ensureSimRunning();
    },
    [ensureSimRunning]
  );

  const handleHoverChange = useCallback(
    (hovered) => {
      const s = simRef.current;
      if (s.isHovered === hovered) return;
      s.isHovered = hovered;
      if (!s.isLampOn) ensureSimRunning();
    },
    [ensureSimRunning]
  );

  return {
    domRefs,
    handlePullMove,
    handleImpulse,
    handleHoverChange,
  };
}
