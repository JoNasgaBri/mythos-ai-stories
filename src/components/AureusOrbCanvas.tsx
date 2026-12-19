import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { BackgroundStyleId, WorldThemeId } from '../types/game';

interface AureusOrbCanvasProps {
  theme: WorldThemeId;
  backgroundStyle?: BackgroundStyleId;
  pointerContainerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  ariaLabel?: string;
  tooltip?: string;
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

type SupernovaPhase = 'idle' | 'imploding' | 'exploded' | 'returning';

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
  // Fullscreen viewport coordinates & wander/return state during Supernova
  sx: number;
  sy: number;
  svx: number;
  svy: number;
  wanderFreq: number;
  wanderPhase: number;
  returnDelay: number;
  swirlDir: number;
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

const IMPLODE_DURATION = 0.26;
const EXPLODE_DURATION = 5.4;
const RETURN_DURATION = 3.85;
const CLICK_WINDOW_MS = 2800;
const SUPERNOVA_CLICK_THRESHOLD = 6;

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
      sx: 0,
      sy: 0,
      svx: 0,
      svy: 0,
      wanderFreq: 0.65 + ((i * 29) % 70) / 100,
      wanderPhase: (i * 1.13) % (Math.PI * 2),
      returnDelay: ((i * 41) % 100) / 100 * 1.85,
      swirlDir: i % 2 === 0 ? 1 : -1,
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
      sx: 0,
      sy: 0,
      svx: 0,
      svy: 0,
      wanderFreq: 0.8 + ((i * 17) % 50) / 100,
      wanderPhase: (i * 0.91) % (Math.PI * 2),
      returnDelay: 0.25 + ((i * 31) % 100) / 100 * 1.5,
      swirlDir: 1,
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
      sx: 0,
      sy: 0,
      svx: 0,
      svy: 0,
      wanderFreq: 0.75 + ((i * 33) % 55) / 100,
      wanderPhase: (i * 1.47) % (Math.PI * 2),
      returnDelay: 0.35 + ((i * 43) % 100) / 100 * 1.5,
      swirlDir: -1,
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
  tooltip,
}: AureusOrbCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [supernovaActive, setSupernovaActive] = useState(false);

  const themeRef = useRef<WorldThemeId>(theme);
  const prevThemeRef = useRef<WorldThemeId>(theme);
  const backgroundStyleRef = useRef<BackgroundStyleId>(backgroundStyle);
  const prevBgStyleRef = useRef<BackgroundStyleId>(backgroundStyle);

  const themePulseRef = useRef<number>(0);
  const colorPhaseBoostRef = useRef<number>(0);
  const rippleProgressRef = useRef<number>(-1);

  // Supernova state refs accessed smoothly by the single RAF loop
  const phaseRef = useRef<SupernovaPhase>('idle');
  const phaseTimeRef = useRef<number>(0);
  const overchargeRef = useRef<number>(0);
  const clickHistoryRef = useRef<number[]>([]);
  const blastRingProgressRef = useRef<number>(-1);
  const blastOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const reducedMotionRef = useRef<boolean>(false);

  useEffect(() => {
    themeRef.current = theme;
    backgroundStyleRef.current = backgroundStyle;
    if (
      prevThemeRef.current !== theme ||
      prevBgStyleRef.current !== backgroundStyle
    ) {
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

      const overlay = overlayCanvasRef.current;
      if (overlay) {
        const vw = Math.max(1, window.innerWidth);
        const vh = Math.max(1, window.innerHeight);
        overlay.width = Math.round(vw * dpr);
        overlay.height = Math.round(vh * dpr);
      }
    };
    resizeCanvas();

    const resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(wrapper);
    window.addEventListener('resize', resizeCanvas);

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
    reducedMotionRef.current = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    motionQuery.addEventListener('change', onMotionChange);

    // Hero & global pointer tracking
    let pointerNormX = 0;
    let pointerNormY = 0;
    let smoothNormX = 0;
    let smoothNormY = 0;
    let cursorLocalX = -9999;
    let cursorLocalY = -9999;
    let pointerActive = false;
    let globalCursorX = -9999;
    let globalCursorY = -9999;
    let globalPointerActive = false;

    const pointerTarget = pointerContainerRef?.current ?? canvas;

    const handlePointerMove = (e: PointerEvent) => {
      const containerRect = pointerTarget.getBoundingClientRect();
      if (containerRect.width > 0 && containerRect.height > 0) {
        const nx =
          ((e.clientX - containerRect.left) / containerRect.width - 0.5) * 2;
        const ny =
          ((e.clientY - containerRect.top) / containerRect.height - 0.5) * 2;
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

    const handleWindowPointerMove = (e: PointerEvent) => {
      globalCursorX = e.clientX;
      globalCursorY = e.clientY;
      globalPointerActive = true;
    };

    const handleWindowPointerOut = () => {
      globalPointerActive = false;
    };

    pointerTarget.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });
    pointerTarget.addEventListener('pointerleave', handlePointerLeave, {
      passive: true,
    });
    window.addEventListener('pointermove', handleWindowPointerMove, {
      passive: true,
    });
    document.addEventListener('mouseleave', handleWindowPointerOut);

    let rafId = 0;
    let lastTimestamp = performance.now();
    let elapsedSec = 0;
    let spinAccum = 0;

    const renderFrame = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }

      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      const reducedMotion = reducedMotionRef.current;

      elapsedSec += reducedMotion ? dt * 0.25 : dt;
      phaseTimeRef.current += dt;

      // Decay idle overcharge smoothly when clicks stop
      if (phaseRef.current === 'idle') {
        overchargeRef.current = Math.max(
          0,
          overchargeRef.current * Math.exp(-0.9 * dt),
        );
      }
      const overcharge = overchargeRef.current;
      const speedMult =
        phaseRef.current === 'imploding'
          ? 3.8
          : 1 + overcharge * 2.8;
      spinAccum += (reducedMotion ? dt * 0.25 : dt) * speedMult;

      // Damped pointer tilt
      const tiltRate = 1 - Math.exp(-6.5 * dt);
      smoothNormX += (pointerNormX - smoothNormX) * tiltRate;
      smoothNormY += (pointerNormY - smoothNormY) * tiltRate;

      themePulseRef.current *= Math.exp(-3.2 * dt);
      if (rippleProgressRef.current >= 0) {
        rippleProgressRef.current += dt * 1.35;
        if (rippleProgressRef.current > 1.35) {
          rippleProgressRef.current = -1;
        }
      }
      if (blastRingProgressRef.current >= 0) {
        blastRingProgressRef.current += dt * 1.15;
        if (blastRingProgressRef.current > 1.25) {
          blastRingProgressRef.current = -1;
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

      const globalPhase = elapsedSec / 18 + colorPhaseBoostRef.current;
      const coreColor = samplePalette(stops, globalPhase);
      const secondaryColor = samplePalette(stops, globalPhase + 0.38);

      // Core ambient glow (dims slightly while particles roam outside, flares during implosion)
      const auraStrength =
        phaseRef.current === 'exploded'
          ? 0.42
          : phaseRef.current === 'returning'
            ? 0.42 + (phaseTimeRef.current / RETURN_DURATION) * 0.58
            : 1 + overcharge * 0.55;

      const auraGrad = ctx.createRadialGradient(
        cx + smoothNormX * 14,
        cy + smoothNormY * 14,
        baseRadius * 0.06,
        cx,
        cy,
        baseRadius * (1.48 + overcharge * 0.16),
      );
      auraGrad.addColorStop(
        0,
        `rgba(${coreColor[0]}, ${coreColor[1]}, ${coreColor[2]}, ${
          (isLightMode ? 0.19 : 0.26) * auraStrength
        })`,
      );
      auraGrad.addColorStop(
        0.52,
        `rgba(${secondaryColor[0]}, ${secondaryColor[1]}, ${secondaryColor[2]}, ${
          (isLightMode ? 0.08 : 0.12) * auraStrength
        })`,
      );
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Rotation angles
      const yaw = spinAccum * 0.28 + smoothNormX * 0.72;
      const pitch = Math.sin(elapsedSec * 0.19) * 0.22 - smoothNormY * 0.58;
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      const cosPitch = Math.cos(pitch);
      const sinPitch = Math.sin(pitch);

      const ring1Spin = spinAccum * 0.42;
      const ring2Spin = -spinAccum * 0.33;
      const tilt1 = 0.56 + smoothNormY * 0.18;
      const tilt2 = -0.91 + smoothNormX * 0.18;
      const cosT1 = Math.cos(tilt1);
      const sinT1 = Math.sin(tilt1);
      const cosT2 = Math.cos(tilt2);
      const sinT2 = Math.sin(tilt2);

      // Radius contraction during implosion anticipation
      let sphereRadiusScale = 1;
      if (phaseRef.current === 'imploding') {
        const implodeT = Math.min(1, phaseTimeRef.current / IMPLODE_DURATION);
        sphereRadiusScale = 1 - 0.46 * Math.sin((implodeT * Math.PI) / 2);
      }

      const interactRadius = baseRadius * 0.92;
      const rippleR = rippleProgressRef.current;
      const pulseBoost = themePulseRef.current;
      const springK = 16;
      const damping = Math.exp(-8.5 * dt);

      const drawOrder: number[] = [];

      // Always compute each particle's target position on the rotating sphere
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let x = 0;
        let y = 0;
        let z = 0;

        if (p.kind === 'sphere') {
          const jitter =
            overcharge > 0.05 && !reducedMotion
              ? 0.03 * overcharge * Math.sin(elapsedSec * 22 + p.phase * 5)
              : 0;
          const breathe = reducedMotion
            ? 1
            : 1 +
              0.045 * Math.sin(elapsedSec * 1.15 + p.phase) +
              pulseBoost * 0.08 * Math.sin(p.colorSeed * Math.PI * 4) +
              jitter;
          const x0 = p.bx * breathe * sphereRadiusScale;
          const y0 = p.by * breathe * sphereRadiusScale;
          const z0 = p.bz * breathe * sphereRadiusScale;

          const x1 = x0 * cosYaw - z0 * sinYaw;
          const z1 = x0 * sinYaw + z0 * cosYaw;
          const y2 = y0 * cosPitch - z1 * sinPitch;
          const z2 = y0 * sinPitch + z1 * cosPitch;

          x = x1 * baseRadius;
          y = y2 * baseRadius;
          z = z2 * baseRadius;
        } else if (p.kind === 'ring1') {
          const a = p.ringAngle + ring1Spin;
          const rx = Math.cos(a) * p.ringRadius * baseRadius * sphereRadiusScale;
          const rz = Math.sin(a) * p.ringRadius * baseRadius * sphereRadiusScale;
          const y1 = -rz * sinT1;
          const z1 = rz * cosT1;
          x = rx * cosYaw - z1 * sinYaw;
          const zYaw = rx * sinYaw + z1 * cosYaw;
          y = y1 * cosPitch - zYaw * sinPitch;
          z = y1 * sinPitch + zYaw * cosPitch;
        } else {
          const a = p.ringAngle + ring2Spin;
          const ry = Math.cos(a) * p.ringRadius * baseRadius * sphereRadiusScale;
          const rz = Math.sin(a) * p.ringRadius * baseRadius * sphereRadiusScale;
          const x1 = ry * sinT2;
          const y1 = ry * cosT2;
          x = x1 * cosYaw - rz * sinYaw;
          const zYaw = x1 * sinYaw + rz * cosYaw;
          y = y1 * cosPitch - zYaw * sinPitch;
          z = y1 * sinPitch + zYaw * cosPitch;
        }

        const fov = baseRadius * 3.8;
        const persp = fov / (fov - z);
        const basePx = cx + x * persp;
        const basePy = cy + y * persp;

        let targetDx = 0;
        let targetDy = 0;
        let nearCursor = false;
        let sparkBoost =
          pulseBoost * 0.45 +
          overcharge * 0.55 +
          (phaseRef.current === 'imploding' ? 0.8 : 0);

        if (phaseRef.current === 'idle') {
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
              const swirlSign = p.kind === 'ring2' ? -1 : 1;
              targetDx = ux * influence * 24 - uy * influence * 14 * swirlSign;
              targetDy = uy * influence * 24 + ux * influence * 14 * swirlSign;
            }
          }

          if (!reducedMotion && rippleR >= 0) {
            const rdx = basePx - cx;
            const rdy = basePy - cy;
            const rDist = Math.hypot(rdx, rdy);
            const distCenter = rDist / (baseRadius * 1.4);
            const waveBand = Math.exp(-((distCenter - rippleR) ** 2) * 26);
            if (waveBand > 0.05 && rDist > 0.5) {
              targetDx += (rdx / rDist) * waveBand * 22;
              targetDy += (rdy / rDist) * waveBand * 22;
              sparkBoost += waveBand * 0.9;
            }
          }

          p.vx = (p.vx + (targetDx - p.dx) * springK * dt) * damping;
          p.vy = (p.vy + (targetDy - p.dy) * springK * dt) * damping;
          p.dx += p.vx;
          p.dy += p.vy;
        } else if (phaseRef.current === 'imploding') {
          p.dx *= Math.exp(-10 * dt);
          p.dy *= Math.exp(-10 * dt);
        }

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
          (1 + Math.min(0.85, sparkBoost * 0.5));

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

      drawOrder.sort((a, b) => projected[a].pz - projected[b].pz);

      // Phase transition: imploding -> exploded across the entire page
      if (
        phaseRef.current === 'imploding' &&
        phaseTimeRef.current >= IMPLODE_DURATION
      ) {
        const rect = canvas.getBoundingClientRect();
        const originX = rect.left + cx;
        const originY = rect.top + cy;
        blastOriginRef.current = { x: originX, y: originY };
        blastRingProgressRef.current = 0;

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const pt = projected[i];
          p.sx = rect.left + pt.px;
          p.sy = rect.top + pt.py;

          const outX = p.sx - originX;
          const outY = p.sy - originY;
          const outDist = Math.hypot(outX, outY);
          const fallbackAngle = GOLDEN_ANGLE * i + elapsedSec;
          const ux = outDist > 1 ? outX / outDist : Math.cos(fallbackAngle);
          const uy = outDist > 1 ? outY / outDist : Math.sin(fallbackAngle);

          // Varied speeds so some stars reach corners while others orbit mid-screen
          const speed = 340 + ((i * 73) % 640);
          const swirl = (90 + ((i * 31) % 160)) * p.swirlDir;
          p.svx = ux * speed - uy * swirl;
          p.svy = uy * speed + ux * swirl;
        }

        phaseRef.current = 'exploded';
        phaseTimeRef.current = 0;
        overchargeRef.current = 0;
        window.dispatchEvent(
          new CustomEvent('mythos:aurora-pulse', { detail: { strength: 1.7 } }),
        );
      }

      // Draw local orb canvas (while idle or imploding) OR draw fullscreen roaming stars via portal
      if (phaseRef.current === 'idle' || phaseRef.current === 'imploding') {
        if (phaseRef.current === 'idle' && !reducedMotion && pointerActive) {
          const activeIndices: number[] = [];
          for (
            let k = drawOrder.length - 1;
            k >= 0 && activeIndices.length < 36;
            k--
          ) {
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

        ctx.save();
        ctx.globalCompositeOperation = isLightMode ? 'source-over' : 'lighter';
        for (let k = 0; k < drawOrder.length; k++) {
          const pt = projected[drawOrder[k]];
          if (pt.depthNorm > 0.56 || pt.sparkBoost > 0.25) {
            const haloRadius = pt.radius * (isLightMode ? 2.1 : 2.8);
            const haloAlpha = pt.alpha * (isLightMode ? 0.14 : 0.18);
            ctx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${haloAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(pt.px, pt.py, haloRadius, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${pt.alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.px, pt.py, pt.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Phase: 'exploded' or 'returning' — render across entire viewport via Portal canvas
        const overlay = overlayCanvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const vw = Math.max(1, window.innerWidth);
        const vh = Math.max(1, window.innerHeight);

        if (overlay) {
          const expectedW = Math.round(vw * dpr);
          const expectedH = Math.round(vh * dpr);
          if (overlay.width !== expectedW || overlay.height !== expectedH) {
            overlay.width = expectedW;
            overlay.height = expectedH;
          }
        }

        const octx = overlay?.getContext('2d') ?? null;
        if (octx && overlay) {
          octx.setTransform(dpr, 0, 0, dpr, 0, 0);
          octx.clearRect(0, 0, vw, vh);

          // Expanding shockwave ring from the orb blast center
          if (blastRingProgressRef.current >= 0) {
            const prog = blastRingProgressRef.current;
            const ringR = prog * Math.max(vw, vh) * 0.72;
            const ringAlpha = Math.max(0, (1 - prog / 1.25) * 0.35);
            if (ringAlpha > 0.005) {
              octx.save();
              octx.strokeStyle = `rgba(${coreColor[0]}, ${coreColor[1]}, ${coreColor[2]}, ${ringAlpha.toFixed(3)})`;
              octx.lineWidth = 2.2 * (1 - prog * 0.6);
              octx.beginPath();
              octx.arc(
                blastOriginRef.current.x,
                blastOriginRef.current.y,
                ringR,
                0,
                Math.PI * 2,
              );
              octx.stroke();
              octx.restore();
            }
          }

          const cursorInfluenceRadius = 150;
          const margin = 14;
          const nearOverlayIndices: number[] = [];

          octx.save();
          octx.globalCompositeOperation = isLightMode ? 'source-over' : 'lighter';

          for (let k = 0; k < drawOrder.length; k++) {
            const idx = drawOrder[k];
            const p = particles[idx];
            const pt = projected[idx];

            if (phaseRef.current === 'exploded') {
              // Fluid drag settles burst into firefly-like cruising speed
              const drag = Math.exp(-1.55 * dt);
              p.svx *= drag;
              p.svy *= drag;

              // Gentle organic wandering drift
              const wAngle =
                elapsedSec * p.wanderFreq +
                p.wanderPhase +
                Math.sin(elapsedSec * 0.4 + p.phase) * 1.4;
              p.svx += Math.cos(wAngle) * 58 * dt;
              p.svy += Math.sin(wAngle) * 58 * dt;

              // Interactive cursor sweep across the whole webpage
              if (globalPointerActive) {
                const cdx = p.sx - globalCursorX;
                const cdy = p.sy - globalCursorY;
                const cdist = Math.hypot(cdx, cdy);
                if (cdist < cursorInfluenceRadius && cdist > 0.5) {
                  const inf = (1 - cdist / cursorInfluenceRadius) ** 1.4;
                  const ux = cdx / cdist;
                  const uy = cdy / cdist;
                  p.svx += (ux * 520 - uy * 260 * p.swirlDir) * inf * dt;
                  p.svy += (uy * 520 + ux * 260 * p.swirlDir) * inf * dt;
                  if (nearOverlayIndices.length < 34) {
                    nearOverlayIndices.push(idx);
                  }
                }
              }

              p.sx += p.svx * dt;
              p.sy += p.svy * dt;

              // Soft elastic bounce off screen borders
              if (p.sx < margin) {
                p.sx = margin;
                p.svx = Math.abs(p.svx) * 0.85;
              } else if (p.sx > vw - margin) {
                p.sx = vw - margin;
                p.svx = -Math.abs(p.svx) * 0.85;
              }
              if (p.sy < margin) {
                p.sy = margin;
                p.svy = Math.abs(p.svy) * 0.85;
              } else if (p.sy > vh - margin) {
                p.sy = vh - margin;
                p.svy = -Math.abs(p.svy) * 0.85;
              }
            } else {
              // Phase: 'returning' — gradually peel back to live Fibonacci target on the orb
              const targetX = rect.left + pt.px;
              const targetY = rect.top + pt.py;

              if (phaseTimeRef.current < p.returnDelay) {
                // Still wandering slightly before its wave starts returning
                const wAngle = elapsedSec * p.wanderFreq + p.wanderPhase;
                p.svx = p.svx * Math.exp(-1.5 * dt) + Math.cos(wAngle) * 42 * dt;
                p.svy = p.svy * Math.exp(-1.5 * dt) + Math.sin(wAngle) * 42 * dt;
                p.sx += p.svx * dt;
                p.sy += p.svy * dt;
              } else {
                const localT = Math.min(
                  1,
                  (phaseTimeRef.current - p.returnDelay) /
                    (RETURN_DURATION - p.returnDelay),
                );
                const toX = targetX - p.sx;
                const toY = targetY - p.sy;
                const dist = Math.hypot(toX, toY);

                // Escalating homing attraction + fading spiral arc
                const accel = 8 + localT * 34;
                const velDamp = Math.exp(-(4.2 + localT * 6.5) * dt);
                const swirlFade = Math.max(0, 1 - localT * 1.15);
                const ux = dist > 0.5 ? toX / dist : 0;
                const uy = dist > 0.5 ? toY / dist : 0;

                p.svx =
                  p.svx * velDamp +
                  (toX * accel - uy * swirlFade * 110 * p.swirlDir) * dt;
                p.svy =
                  p.svy * velDamp +
                  (toY * accel + ux * swirlFade * 110 * p.swirlDir) * dt;

                p.sx += p.svx * dt;
                p.sy += p.svy * dt;

                // Smooth final snap at tail end so lock-in is seamless
                if (localT > 0.78) {
                  const snap = ((localT - 0.78) / 0.22) * 0.35;
                  p.sx += (targetX - p.sx) * snap;
                  p.sy += (targetY - p.sy) * snap;
                }
              }
            }

            const starScale = phaseRef.current === 'exploded' ? 1.32 : 1.18;
            const radius = pt.radius * starScale;
            const haloRadius = radius * (isLightMode ? 2.2 : 2.9);
            const haloAlpha = Math.min(0.28, pt.alpha * (isLightMode ? 0.16 : 0.22));

            octx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${haloAlpha.toFixed(3)})`;
            octx.beginPath();
            octx.arc(p.sx, p.sy, haloRadius, 0, Math.PI * 2);
            octx.fill();

            octx.fillStyle = `rgba(${pt.r}, ${pt.g}, ${pt.b}, ${Math.min(1, pt.alpha + 0.18).toFixed(3)})`;
            octx.beginPath();
            octx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
            octx.fill();
          }

          // Connect nearby wandering stars near cursor
          if (nearOverlayIndices.length >= 2) {
            octx.lineWidth = 0.7;
            const maxLink = 105;
            for (let i = 0; i < nearOverlayIndices.length; i++) {
              const idxA = nearOverlayIndices[i];
              const pA = particles[idxA];
              const cA = projected[idxA];
              for (let j = i + 1; j < nearOverlayIndices.length; j++) {
                const pB = particles[nearOverlayIndices[j]];
                const d = Math.hypot(pA.sx - pB.sx, pA.sy - pB.sy);
                if (d < maxLink) {
                  const lineAlpha = (1 - d / maxLink) * (isLightMode ? 0.22 : 0.18);
                  octx.strokeStyle = `rgba(${cA.r}, ${cA.g}, ${cA.b}, ${lineAlpha.toFixed(3)})`;
                  octx.beginPath();
                  octx.moveTo(pA.sx, pA.sy);
                  octx.lineTo(pB.sx, pB.sy);
                  octx.stroke();
                }
              }
            }
          }

          octx.restore();
        }

        if (
          phaseRef.current === 'exploded' &&
          phaseTimeRef.current >= EXPLODE_DURATION
        ) {
          phaseRef.current = 'returning';
          phaseTimeRef.current = 0;
        } else if (
          phaseRef.current === 'returning' &&
          phaseTimeRef.current >= RETURN_DURATION
        ) {
          for (let i = 0; i < particles.length; i++) {
            particles[i].dx = 0;
            particles[i].dy = 0;
            particles[i].vx = 0;
            particles[i].vy = 0;
          }
          phaseRef.current = 'idle';
          phaseTimeRef.current = 0;
          setSupernovaActive(false);
        }
      }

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
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      document.removeEventListener('mouseleave', handleWindowPointerOut);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      pointerTarget.removeEventListener('pointermove', handlePointerMove);
      pointerTarget.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [pointerContainerRef]);

  const handleTriggerPulse = () => {
    const now = performance.now();
    colorPhaseBoostRef.current += 0.25;

    if (reducedMotionRef.current || phaseRef.current !== 'idle') {
      rippleProgressRef.current = 0;
      themePulseRef.current = 1;
      window.dispatchEvent(
        new CustomEvent('mythos:aurora-pulse', { detail: { strength: 1.0 } }),
      );
      return;
    }

    const recent = clickHistoryRef.current.filter(
      (ts) => now - ts <= CLICK_WINDOW_MS,
    );
    recent.push(now);
    clickHistoryRef.current = recent;

    const charge = Math.min(
      1,
      Math.max(0, (recent.length - 1) / (SUPERNOVA_CLICK_THRESHOLD - 1)),
    );
    overchargeRef.current = Math.max(overchargeRef.current, charge);
    rippleProgressRef.current = 0;
    themePulseRef.current = 1;

    window.dispatchEvent(
      new CustomEvent('mythos:aurora-pulse', {
        detail: { strength: 0.75 + charge * 0.55 },
      }),
    );

    if (recent.length >= SUPERNOVA_CLICK_THRESHOLD) {
      clickHistoryRef.current = [];
      phaseRef.current = 'imploding';
      phaseTimeRef.current = 0;
      setSupernovaActive(true);
    }
  };

  return (
    <>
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
        title={tooltip}
        aria-label={ariaLabel}
        className={`relative cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/60 rounded-full ${className}`}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full pointer-events-none"
        />
      </div>

      {supernovaActive && typeof document !== 'undefined'
        ? createPortal(
            <canvas
              ref={overlayCanvasRef}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-40 h-full w-full"
            />,
            document.body,
          )
        : null}
    </>
  );
}
