import React, { useMemo, useState } from 'react';
import {
  Dna,
  ArrowUpRight,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  MapPin,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { KNOWN_DISTRICTS } from '../../utils/clientSpatialEngine';
import {
  computeTwinSiteMatches,
  type TwinSiteReference,
} from '../../utils/spatialIntelligenceModels';
import { getCategoryLabelUz } from '../../utils/categoryLabels';

const TWIN_REF_STORAGE_KEY = 'makonsense_twin_site_ref_v1';

function loadStoredReference(): TwinSiteReference | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TWIN_REF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.coordinates && parsed.actualMonthlyRevenueUsd) {
      return parsed as TwinSiteReference;
    }
  } catch {
    // ignore corrupted storage
  }
  return null;
}

export const TwinSiteCalibrator: React.FC = () => {
  const {
    inspection,
    selectedCoords,
    category,
    radiusMeters,
    targetAreaSqm,
    setSelectedCoords,
    setCompareCoords,
    setActiveSidebarTab,
  } = useAnalyticsStore();

  const [reference, setReference] = useState<TwinSiteReference | null>(() =>
    loadStoredReference()
  );

  const fin = inspection.context.financials;
  const defaultRev = fin
    ? Math.round((fin.monthly_revenue_min_usd + fin.monthly_revenue_max_usd) / 2 / 500) * 500
    : 22000;

  const [actualRevInput, setActualRevInput] = useState<string>(
    String(reference?.actualMonthlyRevenueUsd || defaultRev)
  );
  const [branchAreaInput, setBranchAreaInput] = useState<string>(
    String(reference?.areaSqm || targetAreaSqm || 80)
  );

  const handleCalibrateFromCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    const actualRev = Math.max(2000, Number(actualRevInput) || defaultRev);
    const areaSqm = Math.max(15, Number(branchAreaInput) || targetAreaSqm || 80);
    const modelBase = Math.max(
      4000,
      fin ? (fin.monthly_revenue_min_usd + fin.monthly_revenue_max_usd) / 2 : 18000
    );
    const rawMult = actualRev / modelBase;
    const calibrationMultiplier = Number(Math.min(2.4, Math.max(0.45, rawMult)).toFixed(2));

    const nextRef: TwinSiteReference = {
      name: inspection.context.location_label || 'Mening etalon filialim',
      coordinates: { ...selectedCoords },
      category,
      actualMonthlyRevenueUsd: actualRev,
      areaSqm,
      factors: { ...inspection.factors },
      modelBaseRevenueUsd: Math.round(modelBase),
      calibrationMultiplier,
    };

    setReference(nextRef);
    try {
      window.localStorage.setItem(TWIN_REF_STORAGE_KEY, JSON.stringify(nextRef));
    } catch {
      // ignore storage errors
    }
  };

  const handleClearReference = () => {
    setReference(null);
    try {
      window.localStorage.removeItem(TWIN_REF_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const matches = useMemo(() => {
    if (!reference) return [];
    const candidates = KNOWN_DISTRICTS.map((d, idx) => ({
      id: `twin-cand-${idx}`,
      name: d.name,
      district: d.district,
      region: d.region,
      coordinates: { latitude: d.lat, longitude: d.lon },
    }));
    return computeTwinSiteMatches(reference, candidates, radiusMeters);
  }, [reference, radiusMeters]);

  return (
    <div className="space-y-3">
      {/* Calibration Setup / Active Reference Card */}
      <div className="spatial-glass-subcard rounded-2xl p-3 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-[#0E9F6E]/15 text-[#0E9F6E] shrink-0">
              <Dna className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA]">
                Twin-Site · Filial DNK kalibrlash
              </div>
              <div className="text-[10px] text-[#6B726E] dark:text-[#9CA3AF]">
                Eng zo‘r filialingiz tushumi asosida shahardagi o‘xshash nuqtalarni toping
              </div>
            </div>
          </div>

          {reference && (
            <button
              type="button"
              onClick={handleClearReference}
              title="Kalibrlashni tozalash"
              className="p-1 rounded-md text-[#6B726E] hover:text-[#111312] dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <form onSubmit={handleCalibrateFromCurrent} className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5 text-[10.5px] text-[#5C635F] dark:text-[#9CA3AF]">
            <MapPin className="w-3 h-3 text-[#0E9F6E] shrink-0" />
            <span className="truncate">
              Etalon nuqta:{' '}
              <strong className="text-[#111312] dark:text-[#FAFAFA]">
                {inspection.context.location_label || 'Joriy tanlangan nuqta'}
              </strong>{' '}
              ({getCategoryLabelUz(category)})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label
                htmlFor="twin-rev-input"
                className="text-[10px] text-[#6B726E] dark:text-[#8E9399] block"
              >
                Real oylik tushum ($)
              </label>
              <input
                id="twin-rev-input"
                type="number"
                min={2000}
                max={500000}
                step={500}
                value={actualRevInput}
                onChange={(e) => setActualRevInput(e.target.value)}
                className="w-full h-8 px-2.5 rounded-xl bg-white/70 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] focus:border-[#0E9F6E] text-xs font-mono text-[#111312] dark:text-[#FAFAFA] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="twin-area-input"
                className="text-[10px] text-[#6B726E] dark:text-[#8E9399] block"
              >
                Filial maydoni (m²)
              </label>
              <input
                id="twin-area-input"
                type="number"
                min={15}
                max={1000}
                step={5}
                value={branchAreaInput}
                onChange={(e) => setBranchAreaInput(e.target.value)}
                className="w-full h-8 px-2.5 rounded-xl bg-white/70 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] focus:border-[#0E9F6E] text-xs font-mono text-[#111312] dark:text-[#FAFAFA] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="press-scale w-full h-9 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {reference ? 'Etalon filialni yangilash' : 'Shu filial DNKsi bilan kalibrlash'}
            </span>
          </button>
        </form>
      </div>

      {/* Active Brand Calibration Summary */}
      {reference && (
        <div className="rounded-2xl bg-[#0E9F6E]/[0.08] border border-[#0E9F6E]/25 p-3 space-y-2 select-text">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#057A55] dark:text-[#34D399] min-w-0">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Etalon: {reference.name}</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#0E9F6E]/15 text-[#057A55] dark:text-[#34D399] font-mono text-[10px] font-bold shrink-0">
              {reference.calibrationMultiplier.toFixed(2)}x brend koeff.
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1 text-[9.5px] font-mono text-center">
            {[
              { k: 'Tranzit', v: reference.factors.transit_score },
              { k: 'Magnit', v: reference.factors.anchor_score },
              { k: 'Aholi', v: reference.factors.residential_density_score },
              { k: 'Raqobat', v: reference.factors.competition_score },
            ].map((dna) => (
              <div
                key={dna.k}
                className="rounded-lg bg-white/60 dark:bg-black/25 py-1 px-1"
              >
                <div className="text-[#6B726E] dark:text-[#9CA3AF] font-sans">{dna.k}</div>
                <div className="font-bold text-[#111312] dark:text-[#FAFAFA]">
                  {dna.v.toFixed(0)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ranked Twin-Site Matches */}
      {reference && matches.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-semibold text-[#111312] dark:text-[#FAFAFA]">
              Eng o‘xshash {matches.length} ta bo‘sh nomzod
            </span>
            <span className="font-mono text-[#6B726E] dark:text-[#8E9399]">
              &gt;650m kannibalizatsiyasiz
            </span>
          </div>

          {matches.map((m) => (
            <div
              key={m.id}
              onClick={() => setSelectedCoords(m.coordinates, { autoRun: true })}
              className="spatial-glass-subcard hover:border-[#0E9F6E]/45 rounded-2xl p-2.5 cursor-pointer transition-colors space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA] truncate">
                    {m.name}
                  </div>
                  <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] truncate">
                    {m.district} · Etalondan {m.distanceFromRefKm} km
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#0E9F6E]/[0.14] text-[#057A55] dark:text-[#34D399] font-mono tabular-nums text-[10.5px] font-bold">
                    {m.similarityPercent}% DNK
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCompareCoords(m.coordinates);
                      setActiveSidebarTab('compare');
                    }}
                    className="press-scale px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-[9.5px] font-mono font-semibold cursor-pointer"
                  >
                    A/B
                  </button>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#6B726E]" />
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] pt-1 border-t border-black/[0.05] dark:border-white/[0.06]">
                <span className="text-[#5C635F] dark:text-[#9CA3AF] truncate">{m.matchSummary}</span>
                <span className="font-mono tabular-nums font-bold text-[#111312] dark:text-[#FAFAFA] shrink-0 ml-2">
                  ~${(m.calibratedRevenueUsd / 1000).toFixed(1)}k/oy{' '}
                  <span
                    className={
                      m.revenueDeltaPercent >= 0 ? 'text-[#0E9F6E]' : 'text-amber-600 dark:text-amber-400'
                    }
                  >
                    ({m.revenueDeltaPercent >= 0 ? `+${m.revenueDeltaPercent}%` : `${m.revenueDeltaPercent}%`})
                  </span>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TwinSiteCalibrator;
