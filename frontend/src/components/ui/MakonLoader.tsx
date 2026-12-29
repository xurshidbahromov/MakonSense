import React from 'react';
import { LiquidWaveAura, MakonLocationBeacon, scoreToAccent } from './LiquidWaveAura';
import { useIsDarkTheme } from '../../utils/themeUtils';

/**
 * Signature 4-bar M-wave micro-loader echoing MakonSense's logo wave rhythm.
 * Uses `currentColor` so it adapts cleanly to dark, light, and solid-monochrome buttons.
 */
export const MakonWaveLoader: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`inline-flex items-center gap-[3px] h-4 shrink-0 ${className}`}
  >
    {[0, 1, 2, 3].map((i) => (
      <span
        key={i}
        style={{ animationDelay: `${i * 120}ms` }}
        className="makon-wave-bar w-[2.5px] h-3.5 rounded-full bg-current"
      />
    ))}
  </span>
);

interface MakonScreenLoaderProps {
  label?: string;
  sublabel?: string;
  compact?: boolean;
}

/**
 * Bespoke MakonSense spatial transition loader:
 * Official Night/Light-adaptive MakonSense logo pin levitating smoothly above
 * calm solid emerald ocean waves + precision monochrome hairline progress bar.
 */
export const MakonScreenLoader: React.FC<MakonScreenLoaderProps> = ({
  label = 'Yuklanmoqda...',
  sublabel = '41.3111°N · 69.2797°E',
  compact = false,
}) => {
  const isDark = useIsDarkTheme();
  const accent = scoreToAccent(90, isDark);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        compact
          ? 'py-16 w-full'
          : 'h-screen w-screen bg-[#ECEEEB] dark:bg-[#0A0B0C]'
      } flex flex-col items-center justify-center text-[#111312] dark:text-[#F4F4F5] select-none px-6`}
    >
      {/* Spatial Brand Focal Stage */}
      <div className="relative w-[176px] h-[142px] flex items-center justify-center">
        {/* Calm Organic Solid Ocean Waves */}
        <LiquidWaveAura
          size={172}
          rgb={accent.rgb}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        />

        {/* Breathing Ground Contact Shadow */}
        <span
          aria-hidden="true"
          className="makon-shadow-breathe absolute left-1/2 top-[62%] w-6 h-1.5 rounded-full bg-black/45 dark:bg-black/80 blur-[2px]"
        />

        {/* Levitating Official MakonSense Logo Pin */}
        <div className="makon-pin-float relative z-10 -mt-3">
          <MakonLocationBeacon accentColor={accent.hex} width={38} height={48} />
        </div>
      </div>

      {/* Brand Wordmark + Contextual Status */}
      <div className="mt-1 flex flex-col items-center text-center">
        <span className="text-sm font-bold tracking-[-0.02em] text-[#111312] dark:text-[#FAFAFA]">
          MakonSense
        </span>
        <span className="mt-1 text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF]">
          {label}
        </span>

        {/* Precision Monochrome Indeterminate Hairline Track */}
        <div className="mt-4 w-36 h-[2px] rounded-full bg-black/[0.09] dark:bg-white/[0.1] overflow-hidden relative">
          <div className="makon-beam-slide absolute inset-y-0 left-0 w-14 rounded-full bg-[#111312] dark:bg-[#F4F4F5]" />
        </div>

        {sublabel && (
          <span className="mt-2.5 text-[10px] font-mono tabular-nums tracking-[0.06em] text-[#737A76] dark:text-[#71717A]">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export default MakonScreenLoader;
