import React from 'react';
import { Coffee, Pill, ShoppingCart, GraduationCap, ShoppingBag, Sliders, RefreshCw } from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { BusinessCategory } from '../../types';

const CATEGORIES: { id: BusinessCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'cafe', label: 'Kafe & Fastfood', icon: <Coffee className="w-4 h-4" /> },
  { id: 'pharmacy', label: 'Dorixona', icon: <Pill className="w-4 h-4" /> },
  { id: 'supermarket', label: 'Supermarket', icon: <ShoppingCart className="w-4 h-4" /> },
  { id: 'school', label: "Ta'lim Markazi", icon: <GraduationCap className="w-4 h-4" /> },
  { id: 'retail', label: 'Chakana Savdo', icon: <ShoppingBag className="w-4 h-4" /> },
];

const RADII = [300, 500, 800, 1000];

export const FilterPanel: React.FC = () => {
  const { category, setCategory, radiusMeters, setRadiusMeters, inspectPoint, loading } = useAnalyticsStore();

  return (
    <div className="bg-[#F6F7F6] dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA] uppercase tracking-wider flex items-center gap-1.5">
          <Sliders className="w-4 h-4 text-[#0E9F6E]" />
          Tahlil Parametrlari
        </h3>
        <button
          type="button"
          onClick={() => inspectPoint()}
          disabled={loading}
          className="p-1.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white transition-all active:scale-95 cursor-pointer"
          title="Qayta hisoblash"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0E9F6E]' : ''}`} />
        </button>
      </div>

      {/* Category Pills */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold text-[#5C635F] dark:text-[#9CA3AF]">Biznes Toifasi:</label>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] border border-[#111312] dark:border-[#F4F4F5]'
                    : 'bg-black/[0.035] dark:bg-white/[0.05] text-[#5C635F] dark:text-[#9CA3AF] border border-black/[0.06] dark:border-white/[0.08] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                <span className={isSelected ? 'text-white dark:text-[#0A0B0C]' : 'text-[#6B726E] dark:text-[#8E9399]'}>
                  {cat.icon}
                </span>
                <span className="truncate">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Radius Pills */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#5C635F] dark:text-[#9CA3AF]">Tahlil Doirasi Radiusi:</span>
          <span className="font-mono font-bold text-[#111312] dark:text-[#FAFAFA]">{radiusMeters} metr</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {RADII.map((r) => {
            const isSelected = radiusMeters === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusMeters(r)}
                className={`py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors text-center cursor-pointer ${
                  isSelected
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C]'
                    : 'bg-black/[0.035] dark:bg-white/[0.05] text-[#5C635F] dark:text-[#9CA3AF] border border-black/[0.06] dark:border-white/[0.08] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                {r}m
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
