import React, { useState } from 'react';
import {
  Coffee,
  Pill,
  ShoppingCart,
  GraduationCap,
  ShoppingBag,
  MapPin,
  Bookmark,
  Check,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { AnimatedCounter } from '../ui/AnimatedCounter';
import { BusinessCategory } from '../../types';

const CATEGORIES: { id: BusinessCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'cafe', label: 'Kafe', icon: <Coffee className="w-3 h-3 shrink-0" /> },
  { id: 'pharmacy', label: 'Dorixona', icon: <Pill className="w-3 h-3 shrink-0" /> },
  { id: 'supermarket', label: 'Market', icon: <ShoppingCart className="w-3 h-3 shrink-0" /> },
  { id: 'school', label: "Ta'lim", icon: <GraduationCap className="w-3 h-3 shrink-0" /> },
  { id: 'retail', label: 'Chakana', icon: <ShoppingBag className="w-3 h-3 shrink-0" /> },
];

const RADII = [300, 500, 800, 1000];

export const ScoreCard: React.FC = () => {
  const {
    inspection,
    loading,
    osmScanning,
    category,
    setCategory,
    radiusMeters,
    setRadiusMeters,
    selectedCoords,
    savedLocations,
    saveCurrentLocation,
  } = useAnalyticsStore();

  const [justSaved, setJustSaved] = useState(false);

  const score = inspection?.makon_score ?? 0;
  const status = inspection?.status ?? 'Tahlil qilinmoqda';
  const fin = inspection?.context?.financials;

  const isAlreadySaved = savedLocations.some(
    (item) =>
      Math.abs(item.coordinates.latitude - selectedCoords.latitude) < 0.0004 &&
      Math.abs(item.coordinates.longitude - selectedCoords.longitude) < 0.0004 &&
      item.category === category
  );

  let accentColor = '#0E9F6E';
  let statusPill =
    'bg-[#0E9F6E]/10 text-[#057A55] dark:text-[#10B981]';
  let statusLabel = 'Yuqori salohiyat';

  if (score < 55) {
    accentColor = '#E11D48';
    statusPill = 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
    statusLabel = 'Past salohiyat';
  } else if (score < 80) {
    accentColor = '#F59E0B';
    statusPill = 'bg-amber-500/10 text-amber-700 dark:text-amber-400';
    statusLabel = 'O‘rtacha salohiyat';
  }

  const revMinK = fin ? Math.round(fin.monthly_revenue_min_usd / 1000) : 16;
  const revMaxK = fin ? Math.round(fin.monthly_revenue_max_usd / 1000) : 23;

  const handleSave = () => {
    saveCurrentLocation();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1600);
  };

  return (
    <div className="space-y-3.5">
      {/* 1. Crisp Location Title + Bookmark */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B726E] dark:text-[#8E9692]">
            <MapPin className="w-3 h-3 text-[#6B726E] dark:text-[#8E9692] shrink-0" />
            <span className="truncate">
              {inspection?.context?.district_name || 'Toshkent sh.'}
            </span>
            {osmScanning ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-600 dark:text-amber-400 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                skan...
              </span>
            ) : inspection?.context?.is_live_osm ? (
              <span
                title={
                  inspection?.context?.scanned_objects_count
                    ? `OpenStreetMap: ${inspection.context.scanned_objects_count} ta real obyekt`
                    : 'Live OpenStreetMap'
                }
                className="inline-flex items-center gap-1 text-[10px] font-mono text-[#0E9F6E] shrink-0"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#0E9F6E]" />
                {inspection?.context?.scanned_objects_count
                  ? `${inspection.context.scanned_objects_count} obyekt`
                  : 'jonli'}
              </span>
            ) : null}
          </div>

          <h2 className="text-[15.5px] font-bold text-[#111312] dark:text-[#F5F7F6] truncate tracking-[-0.02em] mt-0.5 select-text">
            {inspection?.context?.location_label || 'Markaziy Nuqta'}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleSave}
          aria-label={isAlreadySaved ? 'Manzil saqlangan' : 'Manzilni saqlash'}
          title={isAlreadySaved ? 'Manzil saqlangan' : 'Manzilni saqlash'}
          className={`press-scale w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer shrink-0 select-none ${
            isAlreadySaved || justSaved
              ? 'bg-[#0E9F6E]/12 border-[#0E9F6E]/35 text-[#0E9F6E]'
              : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#6B726E] hover:text-[#111312] dark:hover:text-white'
          }`}
        >
          {justSaved ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Bookmark className="w-3.5 h-3.5" fill={isAlreadySaved ? 'currentColor' : 'none'} />
          )}
        </button>
      </div>

      {/* 2. Editorial Score + Flat Hairline KPI Strip (zero boxed-card clutter) */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-1.5 select-text">
            <span className="text-[36px] leading-none font-extrabold tracking-[-0.04em] text-[#111312] dark:text-[#F5F7F6] font-mono tabular-nums">
              {loading ? '--' : <AnimatedCounter value={score} decimals={1} />}
            </span>
            <span className="text-xs font-mono text-[#6B726E] dark:text-[#8E9692]">/ 100</span>
          </div>

          <span
            title={status}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusPill}`}
          >
            {statusLabel}
          </span>
        </div>

        {/* Hairline Score Bar */}
        <div className="w-full h-1 rounded-full bg-black/[0.07] dark:bg-white/[0.08] overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{
              width: `${Math.min(100, Math.max(4, score))}%`,
              backgroundColor: accentColor,
              transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1), background-color 250ms ease',
            }}
          />
        </div>

        {/* 3 Borderless Flat Hairline KPIs */}
        <div className="grid grid-cols-3 divide-x divide-black/[0.07] dark:divide-white/[0.08] pt-1 select-text">
          <div className="pr-2.5">
            <div className="text-[10px] text-[#6B726E] dark:text-[#8E9692] select-none">Kunlik oqim</div>
            <div className="text-[13px] font-mono tabular-nums font-bold text-[#111312] dark:text-[#F5F7F6] whitespace-nowrap mt-0.5">
              {(fin?.daily_foot_traffic || 12400).toLocaleString()}
            </div>
          </div>
          <div className="px-2.5">
            <div className="text-[10px] text-[#6B726E] dark:text-[#8E9692] select-none">Oylik tushum</div>
            <div className="text-[13px] font-mono tabular-nums font-bold text-[#111312] dark:text-[#F4F4F5] whitespace-nowrap mt-0.5">
              ${revMinK}k–${revMaxK}k
            </div>
          </div>
          <div className="pl-2.5">
            <div className="text-[10px] text-[#6B726E] dark:text-[#8E9692] select-none">Qoplash (ROI)</div>
            <div className="text-[13px] font-mono tabular-nums font-bold text-[#111312] dark:text-[#F5F7F6] whitespace-nowrap mt-0.5">
              ~{fin?.payback_months || 11.2} oy
            </div>
          </div>
        </div>
      </div>

      {/* 3. Clean Category & Radius Controls */}
      <div className="space-y-2 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.07] select-none">
        <div className="grid grid-cols-5 gap-1" role="group" aria-label="Biznes toifasi">
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCategory(cat.id)}
                className={`press-scale flex items-center justify-center gap-1 px-1 py-1.5 rounded-lg text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#111312] text-white dark:bg-[#F5F7F6] dark:text-[#111312]'
                    : 'bg-transparent text-[#5C635F] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                <span className={isSelected ? 'text-current opacity-85' : 'text-[#7A807C]'}>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#6B726E] dark:text-[#8E9692] whitespace-nowrap">
            Tahlil radiusi
          </span>
          <div
            className="flex items-center gap-0.5 bg-black/[0.04] dark:bg-white/[0.05] p-0.5 rounded-lg"
            role="group"
            aria-label="Izoxrona radiusi"
          >
            {RADII.map((r) => {
              const isSelected = radiusMeters === r;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setRadiusMeters(r)}
                  className={`press-scale px-2.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums font-semibold cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-[#23272B] text-[#111312] dark:text-white shadow-xs'
                      : 'text-[#6B726E] dark:text-[#8E9692] hover:text-[#111312] dark:hover:text-white'
                  }`}
                >
                  {r}m
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScoreCard;
