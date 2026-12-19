import { useEffect, useId, useRef, useState } from 'react';
import type { WorldThemeId } from '../types/game';

export type AuroraVariant = 'aurora_gemini' | 'aurora_aureus';

interface AuroraBackgroundProps {
  variant: AuroraVariant;
  theme: WorldThemeId;
  colorMode?: 'dark' | 'light';
}

type Vec3 = [number, number, number];

interface AuroraPalette {
  baseHex: string;
  c1Hex: string;
  c2Hex: string;
  c3Hex: string;
  base: Vec3;
  c1: Vec3;
  c2: Vec3;
  c3: Vec3;
}

function hexToRgbNorm(hex: string): Vec3 {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
  ];
}

function makePalette(
  baseHex: string,
  c1Hex: string,
  c2Hex: string,
  c3Hex: string,
): AuroraPalette {
  return {
    baseHex,
    c1Hex,
    c2Hex,
    c3Hex,
    base: hexToRgbNorm(baseHex),
    c1: hexToRgbNorm(c1Hex),
    c2: hexToRgbNorm(c2Hex),
    c3: hexToRgbNorm(c3Hex),
  };
}

// Gemini AI Liquid Light exact palette
const GEMINI_DARK_PALETTE = makePalette('#050714', '#2563eb', '#7c3aed', '#06b6d4');
const GEMINI_LIGHT_PALETTE = makePalette('#eef3ff', '#60a5fa', '#a78bfa', '#22d3ee');

// Aureus theme-aware palettes anchored in MYTHOS atmospheric aesthetics
const AUREUS_DARK_PALETTES: Record<WorldThemeId, AuroraPalette> = {
  fantasy: makePalette('#090706', '#d4a853', '#b45309', '#7c3aed'),
  cyberpunk: makePalette('#050814', '#22d3ee', '#7c3aed', '#f43f5e'),
  mystery: makePalette('#0b0a0e', '#c99a5b', '#4f46e5', '#9f1239'),
  zombies: makePalette('#060b08', '#d4a853', '#10b981', '#b45309'),
  apocalyptic: makePalette('#0d0705', '#f59e0b', '#ea580c', '#be123c'),
};

const AUREUS_LIGHT_PALETTES: Record<WorldThemeId, AuroraPalette> = {
  fantasy: makePalette('#f6f1e7', '#e7b863', '#c084fc', '#fbbf24'),
  cyberpunk: makePalette('#edf2f8', '#38bdf8', '#818cf8', '#f472b6'),
  mystery: makePalette('#f3efe7', '#d4a36a', '#6366f1', '#fb7185'),
  zombies: makePalette('#eef3ee', '#d4a853', '#34d399', '#f59e0b'),
  apocalyptic: makePalette('#f7efe9', '#fbbf24', '#fb923c', '#f43f5e'),
};

function resolvePalette(
  variant: AuroraVariant,
  theme: WorldThemeId,
  isLight: boolean,
): AuroraPalette {
  if (variant === 'aurora_gemini') {
    return isLight ? GEMINI_LIGHT_PALETTE : GEMINI_DARK_PALETTE;
  }
  return isLight ? AUREUS_LIGHT_PALETTES[theme] : AUREUS_DARK_PALETTES[theme];
}

const VERTEX_SHADER_SRC = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision mediump float;

varying vec2 v_uv;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform float u_pulse;
uniform float u_lightMode;
uniform vec3 u_base;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

void main() {
  vec2 st = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);

  vec2 uv = (st - 0.5) * vec2(aspect, 1.0);
  vec2 mouseOffset = (u_mouse - 0.5) * vec2(aspect, 1.0);

  // Subtle liquid pull from pointer position
  vec2 p = uv - mouseOffset * 0.16;
  float t = u_time * 0.24;

  // 4-layer iterative sin/cos domain warping
  for (int i = 0; i < 4; i++) {
    float fi = float(i) + 1.0;
    float waveX = sin(p.y * (1.85 + fi * 0.48) + t * (0.95 + fi * 0.18) + mouseOffset.x * 1.15);
    float waveY = cos(p.x * (1.75 + fi * 0.44) - t * (0.85 + fi * 0.16) + mouseOffset.y * 1.15);
    p += vec2(waveX, waveY) * (0.34 / fi);
    // Gentle rotation between warp octaves for silky aurora folds
    p = mat2(0.86, -0.51, 0.51, 0.86) * p;
  }

  float band1 = 0.5 + 0.5 * sin(p.x * 1.45 + p.y * 0.95 + t * 0.9);
  float band2 = 0.5 + 0.5 * cos(p.y * 1.65 - p.x * 1.15 - t * 0.75);
  float band3 = 0.5 + 0.5 * sin((p.x + p.y) * 1.35 + t * 0.6);

  vec3 flow = u_base;
  float ribbonStrength = mix(0.64, 0.34, u_lightMode);
  flow = mix(flow, u_c1, smoothstep(0.18, 0.92, band1) * ribbonStrength);
  flow = mix(flow, u_c2, smoothstep(0.24, 0.95, band2) * (ribbonStrength * 0.92));
  flow += u_c3 * (pow(band3, 2.35) * mix(0.36, 0.20, u_lightMode));

  // Soft center breathing glow ("Pulso IA") + pointer proximity shimmer
  float centerDist = length((st - 0.5) * vec2(aspect, 1.0));
  float aiPulse = 0.5 + 0.5 * sin(u_time * 0.68);
  float radialBreath = exp(-centerDist * centerDist * 2.15) * (0.14 + 0.11 * aiPulse + u_pulse * 0.28);
  float pointerDist = length((st - u_mouse) * vec2(aspect, 1.0));
  float pointerGlow = exp(-pointerDist * pointerDist * 5.2) * mix(0.18, 0.10, u_lightMode);

  vec3 pulseTint = mix(u_c1, u_c3, 0.5 + 0.5 * sin(t));
  flow += pulseTint * (radialBreath + pointerGlow);

  // Subtle edge vignette keeping focus near the stage/hero center
  float vigDist = length(st - 0.5);
  float vignette = smoothstep(0.95, 0.22, vigDist);
  vec3 finalColor = mix(mix(u_base * 0.72, u_base, u_lightMode), flow, mix(0.42, 1.0, vignette));

  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function AuroraBackground({
  variant,
  theme,
  colorMode = 'dark',
}: AuroraBackgroundProps) {
  const grainFilterId = useId().replace(/:/g, '');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [useFallback, setUseFallback] = useState(false);

  const isLight = colorMode === 'light';
  const palette = resolvePalette(variant, theme, isLight);
  const targetPaletteRef = useRef<AuroraPalette>(palette);
  const isLightRef = useRef<boolean>(isLight);
  const pulseRef = useRef<number>(0);

  useEffect(() => {
    targetPaletteRef.current = palette;
    isLightRef.current = isLight;
    // Gentle luminous swell when user switches Aurora theme/variant
    pulseRef.current = Math.max(pulseRef.current, 0.55);
  }, [palette, isLight]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
      }) ??
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      setUseFallback(true);
      return;
    }

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      setUseFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      setUseFallback(true);
      return;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      setUseFallback(true);
      return;
    }

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTimeLoc = gl.getUniformLocation(program, 'u_time');
    const uResLoc = gl.getUniformLocation(program, 'u_resolution');
    const uMouseLoc = gl.getUniformLocation(program, 'u_mouse');
    const uPulseLoc = gl.getUniformLocation(program, 'u_pulse');
    const uLightLoc = gl.getUniformLocation(program, 'u_lightMode');
    const uBaseLoc = gl.getUniformLocation(program, 'u_base');
    const uC1Loc = gl.getUniformLocation(program, 'u_c1');
    const uC2Loc = gl.getUniformLocation(program, 'u_c2');
    const uC3Loc = gl.getUniformLocation(program, 'u_c3');

    // Render at 0.75x window resolution to save GPU/battery
    const RENDER_SCALE = 0.75;
    const handleResize = () => {
      const w = Math.max(1, Math.round(window.innerWidth * RENDER_SCALE));
      const h = Math.max(1, Math.round(window.innerHeight * RENDER_SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    // Accessibility: decelerate motion under prefers-reduced-motion
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', handleMotionChange);

    // Smooth mouse/touch interpolation
    let targetMouseX = 0.5;
    let targetMouseY = 0.5;
    let smoothMouseX = 0.5;
    let smoothMouseY = 0.5;

    const handleMouseMove = (e: MouseEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetMouseX = Math.max(0, Math.min(1, e.clientX / w));
      targetMouseY = Math.max(0, Math.min(1, 1 - e.clientY / h));
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetMouseX = Math.max(0, Math.min(1, touch.clientX / w));
      targetMouseY = Math.max(0, Math.min(1, 1 - touch.clientY / h));
    };

    const handleExternalPulse = (e: Event) => {
      const detail = (e as CustomEvent<{ strength?: number }>).detail;
      const strength =
        typeof detail?.strength === 'number' && Number.isFinite(detail.strength)
          ? Math.max(0.2, detail.strength)
          : 1.0;
      pulseRef.current = Math.min(1.8, Math.max(pulseRef.current, strength));
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('mythos:aurora-pulse', handleExternalPulse);

    // Live color uniform interpolation
    const initial = targetPaletteRef.current;
    const currBase: Vec3 = [...initial.base];
    const currC1: Vec3 = [...initial.c1];
    const currC2: Vec3 = [...initial.c2];
    const currC3: Vec3 = [...initial.c3];
    let currLight = isLightRef.current ? 1 : 0;

    let rafId = 0;
    let lastNow = performance.now();
    let elapsedTime = 0;

    const lerpVec3 = (cur: Vec3, tgt: Vec3, alpha: number) => {
      cur[0] += (tgt[0] - cur[0]) * alpha;
      cur[1] += (tgt[1] - cur[1]) * alpha;
      cur[2] += (tgt[2] - cur[2]) * alpha;
    };

    const tick = (now: number) => {
      if (document.visibilityState === 'hidden') {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsedTime += reducedMotion ? dt * 0.08 : dt;

      const mouseLerp = 1 - Math.exp(-3.8 * dt);
      smoothMouseX += (targetMouseX - smoothMouseX) * mouseLerp;
      smoothMouseY += (targetMouseY - smoothMouseY) * mouseLerp;

      pulseRef.current *= Math.exp(-2.1 * dt);

      const colorLerp = 1 - Math.exp(-4.2 * dt);
      const tgt = targetPaletteRef.current;
      lerpVec3(currBase, tgt.base, colorLerp);
      lerpVec3(currC1, tgt.c1, colorLerp);
      lerpVec3(currC2, tgt.c2, colorLerp);
      lerpVec3(currC3, tgt.c3, colorLerp);
      currLight += ((isLightRef.current ? 1 : 0) - currLight) * colorLerp;

      gl.uniform1f(uTimeLoc, elapsedTime);
      gl.uniform2f(uResLoc, canvas.width, canvas.height);
      gl.uniform2f(uMouseLoc, smoothMouseX, smoothMouseY);
      gl.uniform1f(uPulseLoc, pulseRef.current);
      gl.uniform1f(uLightLoc, currLight);
      gl.uniform3f(uBaseLoc, currBase[0], currBase[1], currBase[2]);
      gl.uniform3f(uC1Loc, currC1[0], currC1[1], currC1[2]);
      gl.uniform3f(uC2Loc, currC2[0], currC2[1], currC2[2]);
      gl.uniform3f(uC3Loc, currC3[0], currC3[1], currC3[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && rafId === 0) {
        lastNow = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mythos:aurora-pulse', handleExternalPulse);
      motionQuery.removeEventListener('change', handleMotionChange);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (posBuffer) gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ backgroundColor: palette.baseHex }}
    >
      {useFallback ? (
        /* Automatic CSS Mesh Gradient Fallback */
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ backgroundColor: palette.baseHex }}
        >
          <div
            className="aurora-blob-1 absolute -top-[18%] -left-[12%] h-[64vmax] w-[64vmax] rounded-full"
            style={{
              background: palette.c1Hex,
              filter: 'blur(95px)',
              mixBlendMode: isLight ? 'multiply' : 'screen',
              opacity: isLight ? 0.25 : 0.45,
            }}
          />
          <div
            className="aurora-blob-2 absolute top-[8%] -right-[14%] h-[58vmax] w-[58vmax] rounded-full"
            style={{
              background: palette.c2Hex,
              filter: 'blur(95px)',
              mixBlendMode: isLight ? 'multiply' : 'screen',
              opacity: isLight ? 0.22 : 0.42,
            }}
          />
          <div
            className="aurora-blob-3 absolute -bottom-[20%] left-[12%] h-[62vmax] w-[62vmax] rounded-full"
            style={{
              background: palette.c3Hex,
              filter: 'blur(95px)',
              mixBlendMode: isLight ? 'multiply' : 'screen',
              opacity: isLight ? 0.2 : 0.35,
            }}
          />
          <div
            className="aurora-blob-4 absolute right-[10%] -bottom-[12%] h-[52vmax] w-[52vmax] rounded-full"
            style={{
              background: palette.c1Hex,
              filter: 'blur(95px)',
              mixBlendMode: isLight ? 'multiply' : 'screen',
              opacity: isLight ? 0.18 : 0.28,
            }}
          />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="block h-full w-full pointer-events-none"
        />
      )}

      {/* Readability scrim harmonized with active theme & light/dark mode */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          opacity: isLight ? 0.56 : 0.22,
        }}
      />

      {/* Anti-banding SVG feTurbulence film grain overlay */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ opacity: 0.05 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id={grainFilterId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
      </svg>
    </div>
  );
}
