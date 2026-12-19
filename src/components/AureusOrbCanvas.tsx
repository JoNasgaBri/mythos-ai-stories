import { useEffect, useRef } from 'react';
import type { BackgroundStyleId, WorldThemeId } from '../types/game';

interface AureusOrbCanvasProps {
  theme: WorldThemeId;
  backgroundStyle?: BackgroundStyleId;
  pointerContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  ariaLabel?: string;
}

type RgbTuple = [number, number, number];

interface PaletteSet {
  dark: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  light: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
}

const THEME_PALETTES: Record<WorldThemeId, PaletteSet> = {
  fantasy: {
    dark: [
      [246, 211, 101], // Champagne Gold
      [232, 168, 73],  // Warm Amber
      [167, 139, 250], // Celestial Violet
      [255, 245, 214], // Ivory Pearl
    ],
    light: [
      [184, 128, 22],  // Burnished Gold
      [161, 98, 7],    // Deep Amber
      [109, 40, 217],  // Royal Violet
      [202, 138, 4],   // Rich Aureate
    ],
  },
  cyberpunk: {
    dark: [
      [245, 196, 81],  // Liquid Gold
      [56, 189, 248],  // Electric Cyan
      [129, 140, 248], // Gemini Violet
      [244, 114, 182], // Rose Quartz
    ],
    light: [
      [180, 122, 16],  // Deep Gold
      [2, 132, 199],   // Sapphire Cyan
      [79, 70, 229],   // Deep Indigo
      [219, 39, 119],  // Magenta Rose
    ],
  },
  mystery: {
    dark: [
      [230, 190, 106], // Antique Gold
      [129, 140, 248], // Deep Indigo
      [203, 213, 225], // Silver Mist
      [226, 149, 120], // Warm Rose
    ],
    light: [
      [168, 120, 32],  // Antique Brass
      [67, 56, 202],   // Cobalt Indigo
      [71, 85, 105],   // Slate Silver
      [180, 83, 9],    // Ochre Rose
    ],
  },
  zombies: {
    dark: [
      [217, 167, 74],  // Burnished Gold
      [74, 222, 128],  // Emerald Biolume
      [245, 158, 11],  // Warm Ochre
      [167, 243, 208], // Pale Jade
    ],
    light: [
      [161, 108, 22],  // Dark Gold
      [21, 128, 61],   // Forest Emerald
      [180, 83, 9],    // Ochre
      [13, 148, 136],  // Verdigris
    ],
  },
  apocalyptic: {
    dark: [
      [251, 191, 36],  // Solar Gold
      [249, 115, 22],  // Molten Copper
      [251, 113, 133], // Rose Ember
      [254, 243, 199], // Warm Ivory
    ],
    light: [
      [180, 118, 12],  // Burnished Solar
      [194, 65, 12],   // Deep Copper
      [190, 18, 60],   // Crimson Ember
      [146, 64, 14],   // Terracotta Gold
    ],
  },
};

// Special Aureus + Gemini Aurora synergy palette: Champagne Gold meets Gemini Blue/Violet/Cyan
const GEMINI_AURORA_AUREUS_PALETTE: PaletteSet = {
  dark: [
    [246, 211, 101], // Champagne Gold
    [96, 165, 250],  // Gemini Electric Blue
    [167, 139, 250], // Aurora Violet
    [34, 211, 238],  // Luminous Cyan
  ],
  light: [
    [184, 128, 22],  // Burnished Gold
    [37, 99, 235],   // Sapphire Blue
    [109, 40, 217],  // Royal Violet
    [8, 145, 178],   // Deep Cyan
  ],
};

interface OrbParticle {
  kind: 'sphere' | 'ring1' | 'ring2';
  bx: number;
  by: number;
  bz: number;
  ringAngle: number;
  ringRadius: number;
  phase: number;
  sizeWeight: number;
  colorSeed: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
}

interface ProjectedPoint {
  px: number;
  py: number;
  pz: number;
  depthNorm: number;
  radius: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  nearCursor: boolean;
  sparkBoost: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SPHERE_COUNT = 260;
const RING1_COUNT = 48;
const RING2_COUNT = 42;

function createParticles(): OrbParticle[] {
  const list: OrbParticle[] = [];

  for (let i = 0; i < SPHERE_COUNT; i++) {
    const t = (i + 0.5) / SPHERE_COUNT;
    const y = 1 - 2 * t;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN_ANGLE * i;
    list.push({
      kind: 'sphere',
      bx: Math.cos(theta) * r,
      by: y,
      bz: Math.sin(theta) * r,
      ringAngle: theta,
      ringRadius: 1,
      phase: (i * 0.6180339887) % (Math.PI * 2),
      sizeWeight: 0.85 + ((i * 37) % 100) / 100,
      colorSeed: t,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
    });
  }

  for (let i = 0; i < RING1_COUNT; i++) {
    const angle = (i / RING1_COUNT) * Math.PI * 2;
    list.push({
      kind: 'ring1',
      bx: 0,
      by: 0,
      bz: 0,
      ringAngle: angle,
      ringRadius: 1.18,
      phase: (i * 0.45) % (Math.PI * 2),
      sizeWeight: 0.78 + ((i * 23) % 60) / 100,
      colorSeed: (i / RING1_COUNT + 0.15) % 1,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
    });
  }

  for (let i = 0; i < RING2_COUNT; i++) {
    const angle = (i / RING2_COUNT) * Math.PI * 2;
    list.push({
      kind: 'ring2',
      bx: 0,
      by: 0,
      bz: 0,
      ringAngle: angle,
      ringRadius: 1.34,
      phase: (i * 0.71) % (Math.PI * 2),
      sizeWeight: 0.72 + ((i * 19) % 55) / 100,
      colorSeed: (i / RING2_COUNT + 0.55) % 1,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
    });
  }

  return list;
}

function samplePalette(
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
  tRaw: number,
): RgbTuple {
  const t = ((tRaw % 1) + 1) % 1;
  const scaled = t * 4;
  const idx = Math.floor(scaled) % 4;
  const nextIdx = (idx + 1) % 4;
  const frac = scaled - Math.floor(scaled);
  // Smooth cosine blend between stops
  const blend = 0.5 - 0.5 * Math.cos(frac * Math.PI);
  const c1 = stops[idx];
  const c2 = stops[nextIdx];
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * blend),
    Math.round(c1[1] + (c2[1] - c1[1]) * blend),
    Math.round(c1[2] + (c2[2] - c1[2]) * blend),
  ];
}

export function AureusOrbCanvas({
  theme,
  backgroundStyle = 'aurora_gemini',
  pointerContainerRef,
  className = '',
  ariaLabel = 'Interactive Aureus Orb',
}: AureusOrbCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<WorldThemeId>(theme);
  const prevThemeRef = useRef<WorldThemeId>(theme);
  const backgroundStyleRef = useRef<BackgroundStyleId>(backgroundStyle);
  const prevBgStyleRef = useRef<BackgroundStyleId>(backgroundStyle);
  const themePulseRef = useRef<number>(0);
  const colorPhaseBoostRef = useRef<number>(0);
  const rippleProgressRef = useRef<number>(-1);

  useEffect(() => {
    themeRef.current = theme;
    backgroundStyleRef.current = backgroundStyle;
    if (prevThemeRef.current !== theme || prevBgStyleRef.current !== backgroundStyle) {
      prevThemeRef.current = theme;
      prevBgStyleRef.current = backgroundStyle;
      themePulseRef.current = 1;
      rippleProgressRef.current = 0;
    }
  }, [theme, backgroundStyle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles = createParticles();
    const projected: ProjectedPoint[] = particles.map(() => ({
      px: 0,
      py: 0,
      pz: 0,
      depthNorm: 0.5,
      radius: 1,
      r: 246,
      g: 211,
      b: 101,
      alpha: 0.7,
      nearCursor: false,
      sparkBoost: 0,
    }));

    let width = wrapper.clientWidth || 320;
    let height = wrapper.clientHeight || 320;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      if (!wrapper || !canvas) return;
      width = Math.max(120, wrapper.clientWidth || 320);
      height = Math.max(120, wrapper.clientHeight || 320);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resizeCanvas();

    const resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(wrapper);

    let isLightMode =
      document.documentElement.getAttribute('data-color-mode') === 'light';
    const attrObserver = new MutationObserver(() => {
      isLightMode =
        document.documentElement.getAttribute('data-color-mode') === 'light';
    });
    attrObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-mode'],
    });

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', onMotionChange);

    // Pointer tracking (hero-wide tilt + local canvas particle interaction)
    let pointerNormX = 0;
    let pointerNormY = 0;
    let smoothNormX = 0;
    let smoothNormY = 0;
    let cursorLocalX = -9999;
    let cursorLocalY = -9999;
    let pointerActive = false;

    const pointerTarget = pointerContainerRef?.current ?? canvas;

    const handlePointerMove = (e: PointerEvent) => {
      const containerRect = pointerTarget.getBoundingClientRect();
      if (containerRect.width > 0 && containerRect.height > 0) {
        const nx = ((e.clientX - containerRect.left) / containerRect.width - 0.5) * 2;
        const ny = ((e.clientY - containerRect.top) / containerRect.height - 0.5) * 2;
        pointerNormX = Math.max(-1, Math.min(1, nx));
        pointerNormY = Math.max(-1, Math.min(1, ny));
      }

      const canvasRect = canvas.getBoundingClientRect();
      cursorLocalX = e.clientX - canvasRect.left;
      cursorLocalY = e.clientY - canvasRect.top;
      pointerActive =
        cursorLocalX >= -40 &&
        cursorLocalX <= canvasRect.width + 40 &&
        cursorLocalY >= -40 &&
        cursorLocalY <= canvasRect.height + 40;
    };

    const handlePointerLeave = () => {
      pointerNormX = 0;
      pointerNormY = 0;
      pointerActive = false;
    };

    pointerTarget.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });
    pointerTarget.addEventListener('pointerleave', handlePointerLeave, {
      passive: true,
    });

    let rafId = 0;
    let lastTimestamp = performance.now();
    let elapsedSec = 0;

    const renderFrame = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }

      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      elapsedSec += reducedMotion ? dt * 0.25 : dt;

      // Damped pointer tilt
      const tiltRate = 1 - Math.exp(-6.5 * dt);
      smoothNormX += (pointerNormX - smoothNormX) * tiltRate;
      smoothNormY += (pointerNormY - smoothNormY) * tiltRate;

      // Decay pulse & advance shockwave ripple
      themePulseRef.current *= Math.exp(-3.2 * dt);
      if (rippleProgressRef.current >= 0) {
        rippleProgressRef.current += dt * 1.35;
        if (rippleProgressRef.current > 1.35) {
          rippleProgressRef.current = -1;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseRadius = Math.min(width, height) * 0.31;
      const paletteSet =
        backgroundStyleRef.current === 'aurora_gemini'
          ? GEMINI_AURORA_AUREUS_PALETTE
          : THEME_PALETTES[themeRef.current];
      const stops = isLightMode ? paletteSet.light : paletteSet.dark;

      const globalPhase =
        elapsedSec / 18 + colorPhaseBoostRef.current;

      // Core ambient glow
      const coreColor = samplePalette(stops, globalPhase);
      const secondaryColor = samplePalette(stops, globalPhase + 0.38);
      const auraGrad = ctx.createRadialGradient(
        cx + smoothNormX * 14,
        cy + smoothNormY * 14,
        baseRadius * 0.08,
        cx,
        cy,
        baseRadius * 1.48,
      );
      auraGrad.addColorStop(
        0,
        `rgba(${coreColor[0]}, ${coreColor[1]}, ${coreColor[2]}, ${
          isLightMode ? 0.19 : 0.25
        })`,
      );
      auraGrad.addColorStop(
        0.52,
        `rgba(${secondaryColor[0]}, ${secondaryColor[1]}, ${secondaryColor[2]}, ${
          isLightMode ? 0.08 : 0.11
        })`,
      );
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Rotation angles (gentle autonomous drift + pointer steering)
      const yaw = elapsedSec * 0.28 + smoothNormX * 0.72;
      const pitch = Math.sin(elapsedSec * 0.19) * 0.22 - smoothNormY * 0.58;
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      const cosPitch = Math.cos(pitch);
      const sinPitch = Math.sin(pitch);

      // Ring tilts
      const ring1Spin = elapsedSec * 0.42;
      const ring2Spin = -elapsedSec * 0.33;
      const tilt1 = 0.56 + smoothNormY * 0.18; // ~32 deg
      const tilt2 = -0.91 + smoothNormX * 0.18; // ~-52 deg
      const cosT1 = Math.cos(tilt1);
      const sinT1 = Math.sin(tilt1);
      const cosT2 = Math.cos(tilt2);
      const sinT2 = Math.sin(tilt2);

      const interactRadius = baseRadius * 0.92;
      const rippleR = rippleProgressRef.current;
      const pulseBoost = themePulseRef.current;

      const springK = 16;
      const damping = Math.exp(-8.5 * dt);

      const drawOrder: number[] = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let x = 0;
        let y = 0;
        let z = 0;

        if (p.kind === 'sphere') {
          const breathe = reducedMotion
            ? 1
            : 1 +
              0.045 * Math.sin(elapsedSec * 1.15 + p.phase) +
              pulseBoost * 0.08 * Math.sin(p.colorSeed * Math.PI * 4);
          const x0 = p.bx * breathe;
          const y0 = p.by * breathe;
          const z0 = p.bz * breathe;

          // Yaw around Y
          const x1 = x0 * cosYaw - z0 * sinYaw;
          const z1 = x0 * sinYaw + z0 * cosYaw;
          // Pitch around X
          const y2 = y0 * cosPitch - z1 * sinPitch;
          const z2 = y0 * sinPitch + z1 * cosPitch;

          x = x1 * baseRadius;
          y = y2 * baseRadius;
          z = z2 * baseRadius;
        } else if (p.kind === 'ring1') {
          const a = p.ringAngle + ring1Spin;
          const rx = Math.cos(a) * p.ringRadius * baseRadius;
          const rz = Math.sin(a) * p.ringRadius * baseRadius;
          // Tilted elliptical orbit around X and Z
          const y1 = -rz * sinT1;
          const z1 = rz * cosT1;
          x = rx * cosYaw - z1 * sinYaw;
          const zYaw = rx * sinYaw + z1 * cosYaw;
          y = y1 * cosPitch - zYaw * sinPitch;
          z = y1 * sinPitch + zYaw * cosPitch;
        } else {
          const a = p.ringAngle + ring2Spin;
          const ry = Math.cos(a) * p.ringRadius * baseRadius;
          const rz = Math.sin(a) * p.ringRadius * baseRadius;
          const x1 = ry * sinT2;
          const y1 = ry * cosT2;
          x = x1 * cosYaw - rz * sinYaw;
          const zYaw = x1 * sinYaw + rz * cosYaw;
          y = y1 * cosPitch - zYaw * sinPitch;
          z = y1 * sinPitch + zYaw * cosPitch;
        }

        // Perspective projection
        const fov = baseRadius * 3.8;
        const persp = fov / (fov - z);
        const basePx = cx + x * persp;
        const basePy = cy + y * persp;

        // Cursor local magnetic swirl & shockwave impulse
        let targetDx = 0;
        let targetDy = 0;
        let nearCursor = false;
        let sparkBoost = pulseBoost * 0.45;

        if (!reducedMotion && pointerActive) {
          const diffX = basePx - cursorLocalX;
          const diffY = basePy - cursorLocalY;
          const dist = Math.hypot(diffX, diffY);
          if (dist < interactRadius && dist > 0.001) {
            const influence = (1 - dist / interactRadius) ** 1.65;
            nearCursor = influence > 0.28;
            sparkBoost += influence;
            const ux = diffX / dist;
            const uy = diffY / dist;
            // Gentle radial push + tangential golden vortex swirl
            const swirlSign = p.kind === 'ring2' ? -1 : 1;
            const radialPush = influence * 24;
            const swirlPush = influence * 14 * swirlSign;
            targetDx = ux * radialPush - uy * swirlPush;
            targetDy = uy * radialPush + ux * swirlPush;
          }
        }

        if (!reducedMotion && rippleR >= 0) {
          const distCenter = Math.hypot(basePx - cx, basePy - cy) / (baseRadius * 1.4);
          const waveBand = Math.exp(-((distCenter - rippleR) ** 2) * 26);
          if (waveBand > 0.05 && distCenter > 0.01) {
            const nx = (basePx - cx) / Math.max(1, Math.hypot(basePx - cx, basePy - cy));
            const ny = (basePy - cy) / Math.max(1, Math.hypot(basePx - cx, basePy - cy));
            targetDx += nx * waveBand * 22;
            targetDy += ny * waveBand * 22;
            sparkBoost += waveBand * 0.9;
          }
        }

        // Critically damped spring displacement
        p.vx = (p.vx + (targetDx - p.dx) * springK * dt) * damping;
        p.vy = (p.vy + (targetDy - p.dy) * springK * dt) * damping;
        p.dx += p.vx;
        p.dy += p.vy;

        const px = basePx + p.dx;
        const py = basePy + p.dy;

        const depthNorm = Math.max(
          0,
          Math.min(1, (z + baseRadius * 1.35) / (baseRadius * 2.7)),
        );

        const waveShift =
          p.colorSeed * 0.55 +
          Math.sin(elapsedSec * 0.65 + p.phase) * 0.08 +
          sparkBoost * 0.14;
        const [cr, cg, cb] = samplePalette(stops, globalPhase + waveShift);

        const isRing = p.kind !== 'sphere';
        const dotSize =
          (isRing ? 1.15 : 1.38) *
          p.sizeWeight *
          (0.6 + depthNorm * 0.85) *
          (1 + Math.min(0.8, sparkBoost * 0.55));

        const baseAlpha = isRing
          ? 0.24 + depthNorm * 0.52
          : 0.2 + depthNorm * 0.72;
        const finalAlpha = Math.min(
          1,
          baseAlpha + Math.min(0.4, sparkBoost * 0.35),
        );

        const out = projected[i];
        out.px = px;
        out.py = py;
        out.pz = z;
        out.depthNorm = depthNorm;
        out.radius = dotSize;
        out.r = cr;
        out.g = cg;
        out.b = cb;
        out.alpha = finalAlpha;
        out.nearCursor = nearCursor;
        out.sparkBoost = sparkBoost;

        drawOrder.push(i);
      }

      // Painter's depth sort (back to front)
      drawOrder.sort((a, b) => projected[a].pz - projected[b].pz);

      // Delicate golden filament links between close front-facing particles near cursor
      if (!reducedMotion && pointerActive) {
        const activeIndices: number[] = [];
        for (let k = drawOrder.length - 1; k >= 0 && activeIndices.length < 36; k--) {
          const idx = drawOrder[k];
          if (projected[idx].nearCursor && projected[idx].depthNorm > 0.45) {
            activeIndices.push(idx);
          }
        }
        if (activeIndices.length >= 2) {
          ctx.save();
          ctx.lineWidth = 0.65;
          const linkMaxDist = baseRadius * 0.36;
          for (let i = 0; i < activeIndices.length; i++) {
            const pA = projected[activeIndices[i]];
            for (let j = i + 1; j < activeIndices.length; j++) {
              const pB = projected[activeIndices[j]];
              const d = Math.hypot(pA.px - pB.px, pA.py - pB.py);
              if (d < linkMaxDist) {
                const lineAlpha =
                  (1 - d / linkMaxDist) * (isLightMode ? 0.2 : 0.16);
                ctx.strokeStyle = `rgba(${pA.r}, ${pA.g}, ${pA.b}, ${lineAlpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(pA.px, pA.py);
                ctx.lineTo(pB.px, pB.py);
                ctx.stroke();
              }
            }
          }
          ctx.restore();
        }
      }

      // Draw luminous particles
      ctx.save();
      ctx.globalCompositeOperation = isLightMode ? 'source-over' : 'lighter';

      for (let k = 0; k < drawOrder.length; k++) {
        const pt = projected[drawOrder[k]];

        // Soft outer halo for prominent front dots
        if (pt.depthNorm > 0.56 || pt.sparkBoost > 0.25) {
          const haloRadius = pt.radius * (isLightMode ? 2.1 : 2.8);
          const haloAlpha = pt.alpha * (isLightMode ? 0.14 : 0.18);
          ctx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${haloAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.px, pt.py, haloRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp core particle
        ctx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${pt.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && rafId === 0) {
        lastTimestamp = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      attrObserver.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      pointerTarget.removeEventListener('pointermove', handlePointerMove);
      pointerTarget.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [pointerContainerRef]);

  const handleTriggerPulse = () => {
    rippleProgressRef.current = 0;
    themePulseRef.current = 1;
    colorPhaseBoostRef.current += 0.25;
    window.dispatchEvent(new CustomEvent('mythos:aurora-pulse'));
  };

  return (
    <div
      ref={wrapperRef}
      onClick={handleTriggerPulse}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTriggerPulse();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      className={`relative cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/60 rounded-full ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full pointer-events-none"
      />
    </div>
  );
}
