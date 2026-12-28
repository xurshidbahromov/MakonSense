import React, { useEffect, useRef, useState } from 'react';
import {
  Layers,
  Sun,
  Moon,
  Globe,
  Boxes,
  GitCompare,
  X,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';

interface LayerControlProps {
  placement?: 'bottom-left' | 'top-left-mobile';
}

export const LayerControl: React.FC<LayerControlProps> = ({ placement = 'bottom-left' }) => {
  const {
    activeLayers,
    toggleLayer,
    basemapMode,
    setBasemapMode,
    pitchMode,
    togglePitchMode,
    showComparePinOnMap,
    setShowComparePinOnMap,
  } = useAnalyticsStore();

  // Collapsed by default so the 3D map canvas stays unobstructed and calm
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const popoverPositionClass =
    placement === 'bottom-left'
      ? 'bottom-full mb-2.5 left-0'
      : 'top-full mt-2 left-0';

  return (
    <div ref={containerRef} className="relative select-none">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Xarita qatlamlari va rejimini ochish"
        aria-expanded={open}
        className={`press-scale h-[36px] sm:h-[38px] px-3 rounded-full spatial-glass-island flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
          open
            ? 'text-[#111312] dark:text-white border-black/25 dark:border-white/25'
            : 'text-[#111312] dark:text-[#F4F4F5] hover:border-black/20 dark:hover:border-white/20'
        }`}
      >
        <Layers className="w-3.5 h-3.5 text-[#525855] dark:text-[#A1A1AA]" aria-hidden="true" />
        <span>Qatlamlar</span>
      </button>

      {open && (
        <div
          className={`popover-origin-tl absolute ${popoverPositionClass} z-30 spatial-glass-island rounded-[20px] p-3.5 space-y-3 w-[256px]`}
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between pb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
            <span className="text-xs font-bold text-[#111312] dark:text-[#F5F7F6] tracking-tight">
              Xarita ko‘rinishi
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={togglePitchMode}
                title={pitchMode === '3d' ? "2D tekis ko'rinish" : "3D izometrik ko'rinish"}
                className={`press-scale px-2 py-0.5 rounded-md text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer ${
                  pitchMode === '3d'
                    ? 'bg-[#111312] text-white dark:bg-[#F5F7F6] dark:text-[#111312]'
                    : 'bg-black/[0.05] dark:bg-white/[0.07] text-[#5C635F] dark:text-[#9CA3AF]'
                }`}
              >
                <Boxes className="w-3 h-3 opacity-80" aria-hidden="true" />
                <span>{pitchMode.toUpperCase()}</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Yopish"
                className="p-1 rounded-md text-[#6B726E] hover:text-[#111312] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Basemap Switcher (Solid Monochrome Active Pill) */}
          <div className="grid grid-cols-3 gap-1 bg-black/[0.045] dark:bg-[#141619] border border-black/[0.06] dark:border-white/[0.08] p-1 rounded-full">
            {[
              { id: 'light' as const, label: 'Yorug‘', icon: <Sun className="w-3 h-3 opacity-85" /> },
              { id: 'satellite' as const, label: 'Sputnik', icon: <Globe className="w-3 h-3 opacity-85" /> },
              { id: 'dark' as const, label: 'Tungi', icon: <Moon className="w-3 h-3 opacity-85" /> },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBasemapMode(b.id)}
                className={`press-scale flex items-center justify-center gap-1 py-1.5 rounded-full text-[10.5px] font-semibold transition-colors cursor-pointer ${
                  basemapMode === b.id
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                    : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                {b.icon}
                <span>{b.label}</span>
              </button>
            ))}
          </div>

          {/* Spatial Layer Toggles */}
          <div className="space-y-0.5 text-xs">
            {[
              { key: 'hexagons' as const, label: 'H3 Geksagonal Klaster', dotClass: 'bg-[#0E9F6E]' },
              { key: 'pois' as const, label: 'POI va Raqobatchilar', dotClass: 'bg-amber-500' },
              { key: 'transit' as const, label: 'Metro va Tranzit', dotClass: 'bg-emerald-500 ring-2 ring-emerald-500/30' },
              { key: 'scanRadius' as const, label: 'Piyoda Izoxron (Qamrov)', dotClass: 'border-2 border-[#0E9F6E] bg-transparent' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-black/[0.035] dark:hover:bg-white/[0.04] cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${item.dotClass}`} aria-hidden="true" />
                  <span className="text-[11.5px] font-medium text-[#3F4542] dark:text-[#D1D5DB]">
                    {item.label}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={activeLayers[item.key]}
                  onChange={() => toggleLayer(item.key)}
                  className="w-3.5 h-3.5 accent-[#0E9F6E] rounded cursor-pointer"
                />
              </label>
            ))}

            <label className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-black/[0.035] dark:hover:bg-white/[0.04] cursor-pointer border-t border-black/[0.06] dark:border-white/[0.06] mt-1 pt-2">
              <div className="flex items-center gap-2">
                <GitCompare className="w-3 h-3 text-indigo-500" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-[#3F4542] dark:text-[#D1D5DB]">
                  A/B Solishtirish (B nuqta)
                </span>
              </div>
              <input
                type="checkbox"
                checked={showComparePinOnMap}
                onChange={(e) => setShowComparePinOnMap(e.target.checked)}
                className="w-3.5 h-3.5 accent-indigo-500 rounded cursor-pointer"
              />
            </label>
          </div>

          {/* Single-Line H3 Legend */}
          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06] grid grid-cols-3 gap-1 text-[9.5px] font-mono tabular-nums">
            <div className="flex items-center justify-center gap-1 bg-[#0E9F6E]/10 text-[#0E9F6E] px-1.5 py-1 rounded-md whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0E9F6E] shrink-0" />
              <span>≥80 A’lo</span>
            </div>
            <div className="flex items-center justify-center gap-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-1 rounded-md whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
              <span>58–79</span>
            </div>
            <div className="flex items-center justify-center gap-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 px-1.5 py-1 rounded-md whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
              <span>&lt;58 Past</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LayerControl;
