import React, { useEffect, useRef } from 'react';

interface BaseWaveSpec {
  baseRadiusRatio: number;
  amplitudeRatio: number;
  lobesA: number;
  lobesB: number;
  speedA: number;
  speedB: number;
  phaseOffset: number;
  innerAlpha: number;
  outerAlpha: number;
  crestAlpha: number;
}

// Persistent cohesive inner liquid body so layers never look disconnected
const BASE_BODY_LAYERS: BaseWaveSpec[] = [
  {
    baseRadiusRatio: 0.36,
    amplitudeRatio: 0.028,
    lobesA: 5,
    lobesB: 3,
    speedA: 0.36,
    speedB: -0.24,
    phaseOffset: 0.2,
    innerAlpha: 0.12,
    outerAlpha: 0.02,
    crestAlpha: 0.08,
  },
  {
    baseRadiusRatio: 0.21,
    amplitudeRatio: 0.018,
    lobesA: 5,
    lobesB: 3,
    speedA: 0.44,
    speedB: -0.28,
    phaseOffset: 1.0,
    innerAlpha: 0.26,
    outerAlpha: 0.11,
    crestAlpha: 0.16,
  },
];

export type WaveRgb = readonly [number, number, number];

export const DEFAULT_WAVE_RGB: WaveRgb = [14, 159, 110];

export function scoreToAccent(score: number, isDark = true): { hex: string; rgb: WaveRgb } {
  if (score >= 80 || score <= 0) {
    return { hex: isDark ? '#10B981' : '#057A55', rgb: [14, 159, 110] };
  }
  if (score >= 55) {
    return { hex: isDark ? '#F59E0B' : '#B45309', rgb: [217, 119, 6] };
  }
  return { hex: isDark ? '#FB7185' : '#BE123C', rgb: [225, 29, 72] };
}

function traceOrganicWave(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseR: number,
  amp: number,
  lobesA: number,
  lobesB: number,
  phaseA: number,
  phaseB: number
) {
  const steps = 96;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const wave =
      Math.sin(theta * lobesA + phaseA) * 0.62 +
      Math.cos(theta * lobesB + phaseB) * 0.38;
    const r = baseR + wave * amp;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawRollingLiquidWave(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  progress: number, // 0 -> 1 continuous outward expansion
  t: number,
  index: number,
  rgb: WaveRgb
) {
  const [r, g, b] = rgb;
  // Smooth ease-out radial travel from inner pin edge outward to outer perimeter
  const eased = 1 - Math.pow(1 - progress, 1.85);
  const baseR = size * (0.11 + eased * 0.355);
  const amp = size * (0.014 + eased * 0.022);

  // Stronger & crisper near the pin, gently attenuating outward to zero
  const fadeIn = Math.min(1, progress / 0.14);
  const fadeOut = Math.pow(1 - progress, 1.55);
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.005) return;

  const phaseOffset = index * 1.15;
  traceOrganicWave(
    ctx,
    cx,
    cy,
    baseR,
    amp,
    5,
    3,
    t * 0.55 + phaseOffset,
    -t * 0.34 - phaseOffset * 0.6
  );

  // Solid liquid crest body with translucent trailing interior
  const grad = ctx.createRadialGradient(cx, cy, baseR * 0.32, cx, cy, baseR + amp * 1.2);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(0.04 * alpha).toFixed(3)})`);
  grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, ${(0.16 * alpha).toFixed(3)})`);
  grad.addColorStop(
    0.88,
    `rgba(${Math.min(255, r + 18)}, ${Math.min(255, g + 24)}, ${Math.min(255, b + 18)}, ${(0.28 * alpha).toFixed(3)})`
  );
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle crystalline water crest highlight
  const hr = Math.min(255, Math.round(r + (255 - r) * 0.78));
  const hg = Math.min(255, Math.round(g + (255 - g) * 0.78));
  const hb = Math.min(255, Math.round(b + (255 - b) * 0.78));
  ctx.strokeStyle = `rgba(${hr}, ${hg}, ${hb}, ${(0.34 * alpha).toFixed(3)})`;
  ctx.lineWidth = 1.05;
  ctx.stroke();
}

export interface LiquidWaveHandle {
  cleanup: () => void;
  setColor: (rgb: WaveRgb) => void;
}

/**
 * Mounts a silky 60fps undulating + outward-rolling solid liquid wave canvas.
 * Returns a handle allowing live color adaptation and cleanup.
 */
export function mountLiquidWaveCanvas(
  container: HTMLElement,
  size = 280,
  initialRgb: WaveRgb = DEFAULT_WAVE_RGB
): LiquidWaveHandle {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  canvas.style.display = 'block';
  canvas.style.pointerEvents = 'none';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { cleanup: () => canvas.remove(), setColor: () => {} };
  }
  ctx.scale(dpr, dpr);

  let currentRgb: WaveRgb = initialRgb;

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let rafId = 0;
  const start = performance.now();

  const renderFrame = (now: number) => {
    const t = reducedMotion ? 1.8 : (now - start) * 0.001;
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    const [r, g, b] = currentRgb;
    const hr = Math.min(255, Math.round(r + (255 - r) * 0.72));
    const hg = Math.min(255, Math.round(g + (255 - g) * 0.72));
    const hb = Math.min(255, Math.round(b + (255 - b) * 0.72));

    // 1. Cohesive gently undulating liquid base layers
    for (const layer of BASE_BODY_LAYERS) {
      const swell = 1 + Math.sin(t * 0.7 + layer.phaseOffset) * 0.03;
      const baseR = size * layer.baseRadiusRatio * swell;
      const amp = size * layer.amplitudeRatio;

      traceOrganicWave(
        ctx,
        cx,
        cy,
        baseR,
        amp,
        layer.lobesA,
        layer.lobesB,
        t * layer.speedA + layer.phaseOffset,
        t * layer.speedB - layer.phaseOffset * 0.7
      );

      const grad = ctx.createRadialGradient(cx, cy, baseR * 0.08, cx, cy, baseR + amp * 1.25);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${layer.innerAlpha})`);
      grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, ${layer.outerAlpha})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.01)`);

      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = `rgba(${hr}, ${hg}, ${hb}, ${layer.crestAlpha})`;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    // 2. Three staggered outward-rolling organic liquid waves (calm 5.4s cycle)
    const cycleSec = 5.4;
    for (let i = 0; i < 3; i++) {
      const progress = ((t / cycleSec) + i / 3) % 1;
      drawRollingLiquidWave(ctx, cx, cy, size, progress, t, i, currentRgb);
    }

    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  rafId = requestAnimationFrame(renderFrame);

  return {
    cleanup: () => {
      cancelAnimationFrame(rafId);
      canvas.remove();
    },
    setColor: (rgb: WaveRgb) => {
      currentRgb = rgb;
      if (reducedMotion) {
        renderFrame(performance.now());
      }
    },
  };
}

/**
 * Authentic MakonSense brand logo pin — ZERO invented SVG icons:
 * Uses the exact official `/brand/logo_icon.png` silhouette as a CSS mask over a pixel-matched
 * solid obsidian interior (`/brand/logo_pin_bg.png`), making both the solid fill and real logo
 * strokes 100% adaptive to location score and map theme.
 */
export function buildMakonBeaconSvg(
  accentColor = '#10B981',
  width = 28,
  height = 35,
  bodyFill = '#0D0F12',
  isLight = false
): string {
  const maskBase =
    'position:absolute;inset:0;mask-size:contain;-webkit-mask-size:contain;mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat;mask-position:center;-webkit-mask-position:center;';
  const shadow = isLight
    ? 'drop-shadow(0 4px 10px rgba(17,19,18,0.34))'
    : 'drop-shadow(0 5px 12px rgba(0,0,0,0.72))';
  return `
    <span data-pin-wrap style="position:relative;display:block;width:${width}px;height:${height}px;filter:${shadow};user-select:none;pointer-events:none;" aria-hidden="true">
      <span data-pin-body style="${maskBase}background-color:${bodyFill};mask-image:url('/brand/logo_pin_bg.png');-webkit-mask-image:url('/brand/logo_pin_bg.png');transition:background-color 220ms ease;"></span>
      <span data-pin-core style="${maskBase}background-color:${accentColor};mask-image:url('/brand/logo_icon.png');-webkit-mask-image:url('/brand/logo_icon.png');transition:background-color 220ms ease;"></span>
    </span>
  `;
}

export const MakonLocationBeacon: React.FC<{
  accentColor?: string;
  width?: number;
  height?: number;
  className?: string;
}> = ({ accentColor = '#10B981', width = 25, height = 31, className = '' }) => {
  const sharedMaskStyle: React.CSSProperties = {
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskPosition: 'center',
    WebkitMaskPosition: 'center',
  };

  return (
    <span
      aria-hidden="true"
      style={{ width, height }}
      className={`relative block select-none pointer-events-none drop-shadow-[0_4px_10px_rgba(17,19,18,0.34)] dark:drop-shadow-[0_5px_12px_rgba(0,0,0,0.72)] ${className}`}
    >
      {/* Solid matte interior adapting cleanly between Light (#F7F8F7) and Night (#0D0F12) modes */}
      <span
        className="absolute inset-0 bg-[#F7F8F7] dark:bg-[#0D0F12] transition-colors duration-200"
        style={{
          ...sharedMaskStyle,
          maskImage: "url('/brand/logo_pin_bg.png')",
          WebkitMaskImage: "url('/brand/logo_pin_bg.png')",
        }}
      />
      {/* Exact official MakonSense logo pattern in adaptive accent color */}
      <span
        className="absolute inset-0 transition-colors duration-200"
        style={{
          ...sharedMaskStyle,
          backgroundColor: accentColor,
          maskImage: "url('/brand/logo_icon.png')",
          WebkitMaskImage: "url('/brand/logo_icon.png')",
        }}
      />
    </span>
  );
};

interface LiquidWaveAuraProps {
  size?: number;
  rgb?: WaveRgb;
  className?: string;
}

export const LiquidWaveAura: React.FC<LiquidWaveAuraProps> = ({
  size = 290,
  rgb = DEFAULT_WAVE_RGB,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<LiquidWaveHandle | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const handle = mountLiquidWaveCanvas(el, size, rgb);
    handleRef.current = handle;
    return () => {
      handle.cleanup();
      handleRef.current = null;
    };
  }, [size]);

  useEffect(() => {
    handleRef.current?.setColor(rgb);
  }, [rgb[0], rgb[1], rgb[2]]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`pointer-events-none select-none ${className}`}
    />
  );
};

export default LiquidWaveAura;
