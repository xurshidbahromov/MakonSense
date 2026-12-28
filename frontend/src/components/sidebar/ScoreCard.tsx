import React, { useState } from 'react';
import {
  MapPin,
  Bookmark,
  Check,
  PanelRightClose,
  ChevronDown,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useBillingStore } from '../../store/useBillingStore';
import { useT } from '../../store/useLanguageStore';
import { AnimatedCounter } from '../ui/AnimatedCounter';
import { BusinessCategory } from '../../types';

const CATEGORY_OPTIONS: { id: BusinessCategory; label: string }[] = [
  { id: 'cafe', label: 'Kafe & HoReCa' },
  { id: 'pharmacy', label: 'Dorixona' },
  { id: 'supermarket', label: 'Supermarket' },
  { id: 'school', label: 'Ta’lim markazi' },
  { id: 'retail', label: 'Chakana savdo' },
];

const RADII = [300, 500, 1000];

interface ScoreCardProps {
  onCollapseDesktop?: () => void;
}

export const ScoreCard: React.FC<ScoreCardProps> = ({ onCollapseDesktop }) => {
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
    reconfigureCurrentPoint,
  } = useAnalyticsStore();

  const { isLocationUnlocked, openPaywall } = useBillingStore();
  const { t } = useT();
  const [justSaved, setJustSaved] = useState(false);

  const hasFullAccess = isLocationUnlocked(selectedCoords.latitude, selectedCoords.longitude);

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
  let statusPill = 'bg-[#0E9F6E]/10 text-[#057A55] dark:text-[#34D399]';
  let statusLabel: string = t.statusHigh;

  if (score < 55) {
    accentColor = '#E11D48';
    statusPill = 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
    statusLabel = t.statusLow;
  } else if (score < 80) {
    accentColor = '#F59E0B';
    statusPill = 'bg-amber-500/10 text-amber-700 dark:text-amber-400';
    statusLabel = t.statusMid;
  }

  const revMinK = fin ? Math.round(fin.monthly_revenue_min_usd / 1000) : 16;
  const revMaxK = fin ? Math.round(fin.monthly_revenue_max_usd / 1000) : 23;

  const handleSave = () => {
    saveCurrentLocation();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1600);
  };

  return (
    <div className="space-y-3">
      {/* 1. Crisp Location Title + Save & Collapse Actions */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B726E] dark:text-[#8E9399]">
            <MapPin className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {inspection?.context?.district_name || 'Toshkent sh.'}
            </span>
            {osmScanning ? (
              <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 shrink-0">
                · skan...
              </span>
            ) : inspection?.context?.is_live_osm ? (
              <span className="text-[10px] font-mono text-[#0E9F6E] shrink-0">
                · jonli
              </span>
            ) : null}
          </div>

          <h2 className="text-[15px] font-bold text-[#111312] dark:text-[#FAFAFA] truncate tracking-[-0.02em] mt-0.5 select-text">
            {inspection?.context?.location_label || 'Markaziy Nuqta'}
          </h2>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={reconfigureCurrentPoint}
            aria-label="Tahlil parametrlarini qayta sozlash"
            title="Parametrlarni sozlash"
            className="press-scale w-8 h-8 rounded-full border bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#6B726E] hover:text-[#111312] dark:hover:text-white flex items-center justify-center cursor-pointer select-none"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleSave}
            aria-label={isAlreadySaved ? 'Manzil saqlangan' : 'Manzilni saqlash'}
            title={isAlreadySaved ? 'Manzil saqlangan' : 'Manzilni saqlash'}
            className={`press-scale w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer select-none ${
              isAlreadySaved || justSaved
                ? 'bg-[#0E9F6E]/[0.12] border-[#0E9F6E]/35 text-[#0E9F6E]'
                : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#6B726E] hover:text-[#111312] dark:hover:text-white'
            }`}
          >
            {justSaved ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Bookmark className="w-3.5 h-3.5" fill={isAlreadySaved ? 'currentColor' : 'none'} />
            )}
          </button>

          {onCollapseDesktop && (
            <button
              type="button"
              onClick={onCollapseDesktop}
              aria-label="Panelni yig‘ish va to‘liq xaritani ko‘rish"
              title="Panelni yig‘ish"
              className="hidden md:flex press-scale w-8 h-8 rounded-full border bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#6B726E] hover:text-[#111312] dark:hover:text-white items-center justify-center cursor-pointer"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Hero MakonScore + 3 Essential Flat KPIs */}
      <div className="space-y-2.5">
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-1.5 select-text">
            <span className="text-[34px] leading-none font-extrabold tracking-[-0.04em] text-[#111312] dark:text-[#FAFAFA] font-mono tabular-nums">
              {loading ? '--' : <AnimatedCounter value={score} decimals={1} />}
            </span>
            <span className="text-xs font-mono text-[#6B726E] dark:text-[#8E9399]">/ 100</span>
          </div>

          <span
            title={status}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${statusPill}`}
          >
            {statusLabel}
          </span>
        </div>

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

        <div className="grid grid-cols-3 divide-x divide-black/[0.07] dark:divide-white/[0.08] pt-0.5 select-text">
          <div className="pr-2.5">
            <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] select-none">{t.kpiDailyTraffic}</div>
            <div className="text-[12.5px] font-mono tabular-nums font-bold text-[#111312] dark:text-[#FAFAFA] whitespace-nowrap mt-0.5">
              {(fin?.daily_foot_traffic || 12400).toLocaleString()}
            </div>
          </div>

          <div className="px-2.5">
            <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] select-none">{t.kpiMonthlyRev}</div>
            {hasFullAccess ? (
              <div className="text-[12.5px] font-mono tabular-nums font-bold text-[#111312] dark:text-[#FAFAFA] whitespace-nowrap mt-0.5">
                ${revMinK}k–${revMaxK}k
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openPaywall(
                    'pro_monthly',
                    'Oylik tushum prognozi va ROI qoplash muddatini ko‘rish uchun tarifni tanlang.'
                  )
                }
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#6B726E] dark:text-[#8E9399] hover:text-[#111312] dark:hover:text-white cursor-pointer"
              >
                <span className="blur-[3px] select-none">$24k</span>
                <Lock className="w-3 h-3 shrink-0" />
              </button>
            )}
          </div>

          <div className="pl-2.5">
            <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] select-none">{t.kpiPayback}</div>
            {hasFullAccess ? (
              <div className="text-[12.5px] font-mono tabular-nums font-bold text-[#111312] dark:text-[#FAFAFA] whitespace-nowrap mt-0.5">
                ~{fin?.payback_months || 11.2} oy
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openPaywall(
                    'pro_monthly',
                    'Oylik tushum prognozi va ROI qoplash muddatini ko‘rish uchun tarifni tanlang.'
                  )
                }
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#6B726E] dark:text-[#8E9399] hover:text-[#111312] dark:hover:text-white cursor-pointer"
              >
                <span className="blur-[3px] select-none">9.4 oy</span>
                <Lock className="w-3 h-3 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Single Compact Control Row: Category Select + Radius Switch */}
      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.07] select-none">
        <div className="relative flex-1 max-w-[170px]">
          <select
            aria-label="Biznes toifasi"
            value={category}
            onChange={(e) => setCategory(e.target.value as BusinessCategory)}
            className="w-full h-8 pl-2.5 pr-7 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-xs font-semibold text-[#111312] dark:text-[#F4F4F5] appearance-none cursor-pointer focus:outline-none focus:border-black/25 dark:focus:border-white/25"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#141619] text-[#111312] dark:text-white">
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#6B726E] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
        </div>

        <div
          className="flex items-center gap-0.5 bg-black/[0.045] dark:bg-[#141619] border border-black/[0.06] dark:border-white/[0.08] p-0.5 rounded-full"
          role="group"
          aria-label="Tahlil radiusi"
        >
          {RADII.map((r) => {
            const isSelected = radiusMeters === r || (r === 1000 && radiusMeters === 800);
            return (
              <button
                key={r}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setRadiusMeters(r)}
                className={`press-scale px-2.5 py-1 rounded-full text-[10.5px] font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                    : 'text-[#6B726E] dark:text-[#8E9399] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                {r === 1000 ? '1km' : `${r}m`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ScoreCard;
