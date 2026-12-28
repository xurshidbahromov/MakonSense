import React from 'react';
import {
  GitCompare,
  CheckCircle2,
  Crosshair,
  ArrowLeftRight,
  Trophy,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { calculateABOverlapMetrics } from '../../utils/spatialIntelligenceModels';

const BENCHMARK_HUBS = [
  { name: 'Tashkent City', lat: 41.3145, lon: 69.2485 },
  { name: 'Chilonzor', lat: 41.2728, lon: 69.2062 },
  { name: 'Chorsu', lat: 41.3271, lon: 69.2346 },
  { name: 'Oybek', lat: 41.2981, lon: 69.2783 },
  { name: 'Yunusobod', lat: 41.3654, lon: 69.2907 },
  { name: 'Buyuk Ipak', lat: 41.3262, lon: 69.3347 },
];

export const CompareLocations: React.FC = () => {
  const {
    inspection,
    selectedCoords,
    radiusMeters,
    compareCoords,
    compareInspection,
    setCompareCoords,
    isPickingCompareOnMap,
    setIsPickingCompareOnMap,
    swapCompareLocations,
  } = useAnalyticsStore();

  const overlap = calculateABOverlapMetrics(selectedCoords, compareCoords, radiusMeters);

  const locA = inspection;
  const locB = compareInspection;

  const scoreA = locA.makon_score;
  const scoreB = locB.makon_score;
  const diffScore = scoreA - scoreB;

  const finA = locA.context.financials;
  const finB = locB.context.financials;

  const labelA = locA.context.location_label?.split(' (')[0] || 'Nuqta A';
  const labelB = locB.context.location_label?.split(' (')[0] || 'Nuqta B';

  return (
    <div className="space-y-3.5">
      {/* Header + Interactive Map Pick & Swap Buttons */}
      <div className="spatial-glass-subcard rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/25 shrink-0">
              <GitCompare className="w-4 h-4" />
            </div>
            <span className="text-[10px] uppercase font-mono font-bold text-[#7A807C] dark:text-[#9CA3AF] tracking-wider">
              Jonli A/B Taqqoslash
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 select-none">
            <button
              type="button"
              onClick={swapCompareLocations}
              aria-label="A va B nuqtalarni o'zaro almashtirish"
              title="A va B nuqtalarni o'zaro almashtirish"
              className="press-scale p-1.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.1] text-[#111111] dark:text-white cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-pressed={isPickingCompareOnMap}
              onClick={() => setIsPickingCompareOnMap(!isPickingCompareOnMap)}
              className={`press-scale flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                isPickingCompareOnMap
                  ? 'bg-indigo-600 text-white shadow-sm animate-pulse'
                  : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{isPickingCompareOnMap ? 'Xaritani bosing...' : 'Xaritadan B tanlash'}</span>
            </button>
          </div>
        </div>

        <div className="text-xs font-bold text-[#111111] dark:text-[#FDFDFD] flex items-center gap-1.5 flex-wrap">
          <span className="text-[#0E9F6E]">{labelA}</span>
          <span className="text-[#7A807C] font-normal">vs</span>
          <span className="text-indigo-500">{labelB}</span>
        </div>

        {/* Trade-Area Overlap & Cannibalization Strip */}
        <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] space-y-1">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-mono text-[#6B726E] dark:text-[#8E9399]">
              Qamrov kesishuvi ({overlap.distanceMeters.toLocaleString()}m)
            </span>
            <span
              className={`font-mono tabular-nums font-bold px-1.5 py-0.5 rounded-md ${
                overlap.riskLevel === 'Yuqori'
                  ? 'bg-rose-500/[0.12] text-rose-600 dark:text-rose-400'
                  : overlap.riskLevel === 'O‘rtacha'
                  ? 'bg-amber-500/[0.12] text-amber-700 dark:text-amber-400'
                  : 'bg-[#0E9F6E]/[0.12] text-[#057A55] dark:text-[#34D399]'
              }`}
            >
              {overlap.overlapPercent}% · {overlap.riskLevel}
            </span>
          </div>
          <p className="text-[10.5px] text-[#5C635F] dark:text-[#9CA3AF] leading-snug">
            {overlap.summary}
          </p>
        </div>
      </div>

      {/* Quick Preset Benchmark Picker */}
      <div className="space-y-1.5 select-none">
        <div className="text-[10px] font-mono uppercase tracking-wider text-[#7A807C] dark:text-[#9CA3AF] font-semibold">
          Yoki tayyor etalon hududni tanlang (Lokatsiya B):
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {BENCHMARK_HUBS.map((bm) => {
            const isSelected =
              Math.abs(compareCoords.latitude - bm.lat) < 0.002 &&
              Math.abs(compareCoords.longitude - bm.lon) < 0.002;
            return (
              <button
                key={bm.name}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCompareCoords({ latitude: bm.lat, longitude: bm.lon })}
                className={`press-scale px-2.5 py-1.5 rounded-xl text-[11px] font-medium text-left truncate cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                    : 'spatial-glass-subcard text-[#525854] dark:text-[#D1D5DB] hover:border-indigo-500/50'
                }`}
              >
                {bm.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Head-to-Head Comparison Matrix */}
      <div className="spatial-glass-subcard rounded-2xl overflow-hidden text-xs tabular-nums select-text">
        <div className="grid grid-cols-3 bg-black/[0.03] dark:bg-white/[0.04] px-3 py-2.5 border-b border-black/[0.06] dark:border-white/[0.07] font-semibold text-[11px]">
          <div className="text-[#7A807C] dark:text-[#9CA3AF]">Mezon</div>
          <div className="text-center text-[#0E9F6E] truncate px-1">A: {labelA}</div>
          <div className="text-center text-indigo-500 truncate px-1">B: {labelB}</div>
        </div>

        {/* Row 1: MakonScore */}
        <div className="grid grid-cols-3 px-3 py-2.5 border-b border-black/[0.05] dark:border-white/[0.05] items-center">
          <div className="text-[#525854] dark:text-[#D1D5DB] font-medium">MakonScore™</div>
          <div className="text-center font-mono tabular-nums font-bold text-[#0E9F6E] flex items-center justify-center gap-1">
            <span>{scoreA.toFixed(1)}</span>
            {scoreA >= scoreB && <Trophy className="w-3 h-3 text-[#0E9F6E]" />}
          </div>
          <div className="text-center font-mono tabular-nums font-bold text-indigo-500 flex items-center justify-center gap-1">
            <span>{scoreB.toFixed(1)}</span>
            {scoreB > scoreA && <Trophy className="w-3 h-3 text-indigo-500" />}
          </div>
        </div>

        {/* Row 2: Daily Foot Traffic */}
        <div className="grid grid-cols-3 px-3 py-2.5 border-b border-black/[0.05] dark:border-white/[0.05] items-center">
          <div className="text-[#525854] dark:text-[#D1D5DB] font-medium">Kunlik Oqim</div>
          <div className="text-center font-mono tabular-nums font-semibold text-[#111111] dark:text-[#FDFDFD]">
            ~{(finA?.daily_foot_traffic || 12400).toLocaleString()}
          </div>
          <div className="text-center font-mono tabular-nums font-semibold text-[#111111] dark:text-[#FDFDFD]">
            ~{(finB?.daily_foot_traffic || 11200).toLocaleString()}
          </div>
        </div>

        {/* Row 3: Monthly Revenue Forecast */}
        <div className="grid grid-cols-3 px-3 py-2.5 border-b border-black/[0.05] dark:border-white/[0.05] items-center">
          <div className="text-[#525854] dark:text-[#D1D5DB] font-medium">Oylik Tushum</div>
          <div className="text-center font-mono tabular-nums font-bold text-[#0E9F6E]">
            ${Math.round((finA?.monthly_revenue_min_usd || 16000) / 1000)}k–$
            {Math.round((finA?.monthly_revenue_max_usd || 22000) / 1000)}k
          </div>
          <div className="text-center font-mono tabular-nums font-bold text-indigo-500">
            ${Math.round((finB?.monthly_revenue_min_usd || 14000) / 1000)}k–$
            {Math.round((finB?.monthly_revenue_max_usd || 19000) / 1000)}k
          </div>
        </div>

        {/* Row 4: Payback Period */}
        <div className="grid grid-cols-3 px-3 py-2.5 border-b border-black/[0.05] dark:border-white/[0.05] items-center">
          <div className="text-[#525854] dark:text-[#D1D5DB] font-medium">Qoplash (ROI)</div>
          <div className="text-center font-mono tabular-nums font-semibold text-[#111111] dark:text-[#FDFDFD]">
            ~{finA?.payback_months || 10.5} oy
          </div>
          <div className="text-center font-mono tabular-nums font-semibold text-[#111111] dark:text-[#FDFDFD]">
            ~{finB?.payback_months || 12.0} oy
          </div>
        </div>

        {/* Row 5: Nearest Metro */}
        <div className="grid grid-cols-3 px-3 py-2.5 border-b border-black/[0.05] dark:border-white/[0.05] items-center">
          <div className="text-[#525854] dark:text-[#D1D5DB] font-medium">Metro Masofasi</div>
          <div className="text-center font-mono tabular-nums text-[#111111] dark:text-[#FDFDFD] font-semibold">
            {locA.context.nearest_metro ? `${locA.context.nearest_metro.distance_meters}m` : '>800m'}
          </div>
          <div className="text-center font-mono tabular-nums text-[#111111] dark:text-[#FDFDFD] font-semibold">
            {locB.context.nearest_metro ? `${locB.context.nearest_metro.distance_meters}m` : '>800m'}
          </div>
        </div>

        {/* Row 6: Direct Competitors */}
        <div className="grid grid-cols-3 px-3 py-2.5 items-center">
          <div className="text-[#525854] dark:text-[#D1D5DB] font-medium">Raqobatchilar</div>
          <div className="text-center font-mono tabular-nums text-amber-500 font-bold">
            {locA.context.direct_competitors_count} ta
          </div>
          <div className="text-center font-mono tabular-nums text-amber-500 font-bold">
            {locB.context.direct_competitors_count} ta
          </div>
        </div>
      </div>

      {/* Verdict Callout */}
      <div
        className={`p-3 rounded-xl border flex items-start gap-2.5 text-[11px] leading-relaxed select-text ${
          diffScore >= 0
            ? 'bg-[#0E9F6E]/10 border-[#0E9F6E]/30 text-[#111111] dark:text-[#E5E7EB]'
            : 'bg-indigo-500/10 border-indigo-500/30 text-[#111111] dark:text-[#E5E7EB]'
        }`}
      >
        <CheckCircle2
          className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
            diffScore >= 0 ? 'text-[#0E9F6E]' : 'text-indigo-500'
          }`}
        />
        <span>
          {diffScore >= 0 ? (
            <>
              <strong className="text-[#0E9F6E]">Lokatsiya A ({labelA})</strong> muqobil nuqtaga nisbatan{' '}
              <strong className="tabular-nums">+{diffScore.toFixed(1)} ball</strong> yuqori salohiyatga ega.
            </>
          ) : (
            <>
              <strong className="text-indigo-500">Lokatsiya B ({labelB})</strong> joriy nuqtaga nisbatan{' '}
              <strong className="tabular-nums">+{Math.abs(diffScore).toFixed(1)} ball</strong> ustunroq ko‘rsatkich qayd etdi.
            </>
          )}
        </span>
      </div>
    </div>
  );
};

export default CompareLocations;
