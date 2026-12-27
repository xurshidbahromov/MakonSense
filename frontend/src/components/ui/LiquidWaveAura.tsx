import React, { useEffect, useRef } from 'react';

interface WaveLayerSpec {
  baseRadiusRatio: number;
  amplitudeRatio: number;
  lobesA: number;
  lobesB: number;
  speedA: number;
  speedB: number;
  phaseOffset: number;
  fillInner: string;
  fillOuter: string;
  crestStroke: string;
  crestWidth: number;
}

// 3 seamlessly nested, cohesive solid ocean-wave layers:
// Shared harmonic direction & gentle phase lag so they flow as ONE unified water body (never separated)
const WAVE_LAYERS: WaveLayerSpec[] = [
  {
    baseRadiusRatio: 0.435,
    amplitudeRatio: 0.034,
    lobesA: 5,
    lobesB: 3,
    speedA: 0.34,
    speedB: -0.22,
    phaseOffset: 0.0,
    fillInner: 'rgba(14, 159, 110, 0.10)',
    fillOuter: 'rgba(14, 159, 110, 0.03)',
    crestStroke: 'rgba(167, 243, 208, 0.08)',
    crestWidth: 0.85,
  },
  {
    baseRadiusRatio: 0.315,
    amplitudeRatio: 0.026,
    lobesA: 5,
    lobesB: 3,
    speedA: 0.38,
    speedB: -0.25,
    phaseOffset: 0.55,
    fillInner: 'rgba(16, 185, 129, 0.17)',
    fillOuter: 'rgba(14, 159, 110, 0.08)',
    crestStroke: 'rgba(209, 250, 229, 0.12)',
    crestWidth: 0.9,
  },
  {
    baseRadiusRatio: 0.2,
    amplitudeRatio: 0.018,
    lobesA: 5,
    lobesB: 3,
    speedA: 0.42,
    speedB: -0.28,
    phaseOffset: 1.1,
    fillInner: 'rgba(16, 185, 129, 0.3)',
    fillOuter: 'rgba(14, 159, 110, 0.16)',
    crestStroke: 'rgba(236, 253, 245, 0.16)',
    crestWidth: 0.95,
  },
];

function drawOrganicWavePath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  layer: WaveLayerSpec,
  t: number
) {
  const steps = 96;
  const baseR = size * layer.baseRadiusRatio;
  const amp = size * layer.amplitudeRatio;
  // Gentle, slow breathing swell
  const swell = 1 + Math.sin(t * 0.65 + layer.phaseOffset) * 0.032;

  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const wave =
      Math.sin(theta * layer.lobesA + t * layer.speedA + layer.phaseOffset) * 0.62 +
      Math.cos(theta * layer.lobesB + t * layer.speedB - layer.phaseOffset * 0.7) * 0.38;
    const r = (baseR + wave * amp) * swell;
    const x = cx + Math.cos(theta) * r;
    const y = cy + Math.sin(theta) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(cx, cy, baseR * 0.08, cx, cy, baseR + amp * 1.25);
  grad.addColorStop(0, layer.fillInner);
  grad.addColorStop(0.68, layer.fillOuter);
  grad.addColorStop(1, 'rgba(14, 159, 110, 0.01)');

  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = layer.crestStroke;
  ctx.lineWidth = layer.crestWidth;
  ctx.stroke();
}

/**
 * Mounts a silky 60fps undulating solid ocean-wave canvas inside any DOM container
 * (used both by the React component and native MapLibre markers).
 * Returns a cleanup function.
 */
export function mountLiquidWaveCanvas(container: HTMLElement, size = 280): () => void {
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
  if (!ctx) return () => canvas.remove();
  ctx.scale(dpr, dpr);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let rafId = 0;
  const start = performance.now();

  const renderFrame = (now: number) => {
    const t = reducedMotion ? 1.4 : (now - start) * 0.001;
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;

    for (const layer of WAVE_LAYERS) {
      drawOrganicWavePath(ctx, cx, cy, size, layer, t);
    }

    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  rafId = requestAnimationFrame(renderFrame);

  return () => {
    cancelAnimationFrame(rafId);
    canvas.remove();
  };
}

interface LiquidWaveAuraProps {
  size?: number;
  className?: string;
}

export const LiquidWaveAura: React.FC<LiquidWaveAuraProps> = ({ size = 290, className = '' }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    return mountLiquidWaveCanvas(el, size);
  }, [size]);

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
