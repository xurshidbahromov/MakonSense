import React from 'react';

interface AmbientBackgroundProps {
  fixed?: boolean;
  className?: string;
  intensity?: 'subtle' | 'default' | 'vibrant';
}

/**
 * AmbientBackground — Soft Stone Light Mode (#ECEEEB) & Pure Obsidian Dark Mode (#0A0B0C)
 * Replaces loud neon-green radial washes with quiet monochrome architectural depth.
 */
export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({
  fixed = true,
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`${
        fixed ? 'fixed inset-0' : 'absolute inset-0'
      } pointer-events-none z-0 overflow-hidden select-none bg-[#ECEEEB] dark:bg-[#0A0B0C] ${className}`}
    >
      {/* Whisper-subtle monochrome top vignette (no glaring white, no heavy green fog) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_0%,rgba(255,255,255,0.45),transparent_70%)] dark:bg-[radial-gradient(ellipse_90%_55%_at_50%_0%,rgba(255,255,255,0.035),transparent_70%)]" />
      {/* Tiny surgical emerald breath at far top horizon only */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_32%_at_50%_-6%,rgba(14,159,110,0.045),transparent_72%)] dark:bg-[radial-gradient(ellipse_50%_28%_at_50%_-8%,rgba(14,159,110,0.055),transparent_72%)]" />
    </div>
  );
};

export default AmbientBackground;
