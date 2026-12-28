import React from 'react';
import {
  MapPin,
  ArrowRight,
  Check,
  PanelRightClose,
  Coffee,
  Pill,
  ShoppingCart,
  GraduationCap,
  Store,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useBillingStore } from '../../store/useBillingStore';
import { useT } from '../../store/useLanguageStore';
import { BusinessCategory } from '../../types';
import { getCategoryLabelUz } from '../../utils/categoryLabels';

const CATEGORY_CARDS: {
  id: BusinessCategory;
  label: string;
  hint: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'cafe', label: 'Kafe & HoReCa', hint: 'Qahva, restoran, fast-food', Icon: Coffee },
  { id: 'pharmacy', label: 'Dorixona', hint: 'Tibbiyot va optika', Icon: Pill },
  { id: 'supermarket', label: 'Supermarket', hint: 'Oziq-ovqat va minimarket', Icon: ShoppingCart },
  { id: 'school', label: 'Ta’lim markazi', hint: 'O‘quv kurslari, maktab', Icon: GraduationCap },
  { id: 'retail', label: 'Chakana savdo', hint: 'Kiyim, texnika, xizmat', Icon: Store },
];

const RADIUS_OPTIONS = [
  { value: 300, label: '300m', sub: '~4 daq piyoda' },
  { value: 500, label: '500m', sub: '~7 daq piyoda' },
  { value: 1000, label: '1 km', sub: '~14 daq qamrov' },
];

const AREA_OPTIONS = [
  { value: 40, label: '40 m²', sub: 'Kichik nuqta' },
  { value: 80, label: '80 m²', sub: 'Standart zal' },
  { value: 150, label: '150 m²', sub: 'Katta format' },
  { value: 300, label: '300 m²', sub: 'Flagman' },
];

const ANALYSIS_STEPS = [
  {
    title: 'Sputnik va H3 geksagonal qatlamini o‘qish',
    detail: 'Bino zichligi, yo‘l tarmog‘i va ko‘rinish burchagi',
  },
  {
    title: 'Piyoda oqimi va tranzit tugunlarini hisoblash',
    detail: 'Yaqin metro, avtobus bekatlari va kunlik trafik',
  },
  {
    title: 'Raqobatchilar va tortish markazlarini aniqlash',
    detail: 'Huff bozor ulushi va mahalliy klaster bosimi',
  },
  {
    title: 'MakonScore™ va moliyaviy modelni yakunlash',
    detail: 'Oylik tushum, ijara stavkasi va qoplash muddati',
  },
];

interface AnalysisSetupPanelProps {
  onCollapseDesktop?: () => void;
}

export const AnalysisSetupPanel: React.FC<AnalysisSetupPanelProps> = ({
  onCollapseDesktop,
}) => {
  const {
    selectedCoords,
    pinPreviewLabel,
    pinPreviewDistrict,
    analysisStage,
    analysisStepIndex,
    category,
    setCategory,
    radiusMeters,
    setRadiusMeters,
    targetAreaSqm,
    setTargetAreaSqm,
    runLocationAnalysis,
    cancelAnalysis,
    clearSelectedPoint,
  } = useAnalyticsStore();

  const { isProUser, getRemainingScans, freeDailyScanLimit } = useBillingStore();
  const { t } = useT();
  const isPro = isProUser();
  const remainingScans = getRemainingScans();
  const isAnalyzing = analysisStage === 'analyzing';

  const progressPct = isAnalyzing
    ? Math.min(96, Math.round(((analysisStepIndex + 1) / ANALYSIS_STEPS.length) * 100))
    : 0;

  return (
    <div className="flex flex-col h-full">
      {/* Top Pinned Location & 3-Step Workflow Rail */}
      <div className="p-4 sm:p-5 border-b border-black/[0.07] dark:border-white/[0.08] bg-white/25 dark:bg-white/[0.02] space-y-3">
        {/* Clean 3-Step Flow Indicator */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10.5px] font-mono">
            <span className="inline-flex items-center gap-1 text-[#057A55] dark:text-[#34D399] font-semibold">
              <Check className="w-3 h-3" />
              <span>{t.setupStepPoint}</span>
            </span>
            <span className="text-black/20 dark:text-white/20">/</span>
            <span
              className={
                isAnalyzing
                  ? 'inline-flex items-center gap-1 text-[#057A55] dark:text-[#34D399] font-semibold'
                  : 'text-[#111312] dark:text-white font-semibold'
              }
            >
              {isAnalyzing && <Check className="w-3 h-3" />}
              <span>{t.setupStepParams}</span>
            </span>
            <span className="text-black/20 dark:text-white/20">/</span>
            <span
              className={
                isAnalyzing
                  ? 'text-[#111312] dark:text-white font-semibold'
                  : 'text-[#6B726E] dark:text-[#71717A]'
              }
            >
              {t.setupStepAnalyze}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!isAnalyzing && (
              <button
                type="button"
                onClick={clearSelectedPoint}
                title="Bekor qilish"
                className="press-scale px-2.5 h-7 rounded-full border border-black/[0.08] dark:border-white/[0.08] bg-black/[0.03] dark:bg-white/[0.04] text-[10.5px] font-medium text-[#5C635F] dark:text-[#A1A1AA] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
              >
                Bekor
              </button>
            )}
            {onCollapseDesktop && (
              <button
                type="button"
                onClick={onCollapseDesktop}
                aria-label="Panelni yig‘ish"
                title="Panelni yig‘ish"
                className="hidden md:flex press-scale w-7 h-7 rounded-full border bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#6B726E] hover:text-[#111312] dark:hover:text-white items-center justify-center cursor-pointer shrink-0"
              >
                <PanelRightClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Selected Coordinate Summary */}
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-bold tracking-[-0.02em] text-[#111312] dark:text-[#FAFAFA] truncate">
              {pinPreviewLabel}
            </h2>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#5C635F] dark:text-[#8E9399]">
              <span className="truncate">{pinPreviewDistrict}</span>
              <span>·</span>
              <span className="font-mono tabular-nums text-[10px] shrink-0">
                {selectedCoords.latitude.toFixed(4)}°N, {selectedCoords.longitude.toFixed(4)}°E
              </span>
            </div>
          </div>
        </div>
      </div>

      {isAnalyzing ? (
        /* STAGE 3: Calm Deliberate 4-Stage Analytical Execution */
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            {/* Progress Header & Thin Monochrome Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111312] dark:text-[#FAFAFA]">
                  Joylashuv hisoblanmoqda
                </span>
                <span className="text-xs font-mono tabular-nums font-bold text-[#111312] dark:text-[#FAFAFA]">
                  {progressPct}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-black/[0.08] dark:bg-white/[0.09] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#111312] dark:bg-[#F4F4F5] transition-[width] duration-500 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#6B726E] dark:text-[#8E9399]">
                <span>{getCategoryLabelUz(category)}</span>
                <span>·</span>
                <span>{radiusMeters === 1000 ? '1 km' : `${radiusMeters}m`}</span>
                <span>·</span>
                <span>{targetAreaSqm} m²</span>
              </div>
            </div>

            {/* 4-Stage Real Diagnostic Checklist */}
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07] rounded-2xl border border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] px-3.5">
              {ANALYSIS_STEPS.map((step, idx) => {
                const isDone = idx < analysisStepIndex;
                const isActive = idx === analysisStepIndex;
                return (
                  <div key={step.title} className="py-3 flex items-start gap-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isDone
                          ? 'bg-[#0E9F6E] text-white'
                          : isActive
                          ? 'bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C]'
                          : 'bg-black/[0.05] dark:bg-white/[0.06] text-[#6B726E] dark:text-[#71717A]'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : isActive ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <span className="text-[10px] font-mono font-semibold">{idx + 1}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs font-semibold leading-snug ${
                          isDone || isActive
                            ? 'text-[#111312] dark:text-[#FAFAFA]'
                            : 'text-[#6B726E] dark:text-[#71717A]'
                        }`}
                      >
                        {step.title}
                      </div>
                      <div className="text-[11px] text-[#6B726E] dark:text-[#8E9399] mt-0.5 leading-snug">
                        {step.detail}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={cancelAnalysis}
            className="w-full h-9 rounded-xl border border-black/[0.08] dark:border-white/[0.09] text-xs font-medium text-[#5C635F] dark:text-[#A1A1AA] hover:text-[#111312] dark:hover:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Parametrlarga qaytish</span>
          </button>
        </div>
      ) : (
        /* STAGE 2: Deliberate Parameter Configuration Before Launching Analysis */
        <>
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
            {/* Step 2A: Business Category Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C635F] dark:text-[#8E9399] font-semibold">
                  1. Biznes yo‘nalishi
                </label>
                <span className="text-[10.5px] text-[#6B726E] dark:text-[#71717A]">
                  Model vazni moslashadi
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORY_CARDS.map(({ id, label, hint, Icon }, idx) => {
                  const isActive = category === id;
                  const isFullSpan = idx === CATEGORY_CARDS.length - 1;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setCategory(id)}
                      className={`press-scale text-left rounded-xl px-3 py-2.5 border transition-colors cursor-pointer flex items-center gap-2.5 ${
                        isFullSpan ? 'col-span-2' : ''
                      } ${
                        isActive
                          ? 'bg-[#111312] text-white border-[#111312] dark:bg-[#F4F4F5] dark:text-[#0A0B0C] dark:border-[#F4F4F5]'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#111312] dark:text-[#E4E4E7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive
                            ? 'text-white dark:text-[#0A0B0C]'
                            : 'text-[#6B726E] dark:text-[#8E9399]'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold leading-tight truncate">
                          {label}
                        </div>
                        <div
                          className={`text-[10px] leading-tight mt-0.5 truncate ${
                            isActive
                              ? 'text-white/70 dark:text-[#525855]'
                              : 'text-[#6B726E] dark:text-[#8E9399]'
                          }`}
                        >
                          {hint}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2B: Catchment Radius */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C635F] dark:text-[#8E9399] font-semibold">
                  2. Tahlil radiusi
                </label>
                <span className="text-[10.5px] text-[#6B726E] dark:text-[#71717A]">
                  Qamrov zonasi
                </span>
              </div>
              <div
                role="group"
                aria-label="Tahlil radiusi"
                className="grid grid-cols-3 gap-1.5"
              >
                {RADIUS_OPTIONS.map((opt) => {
                  const isSelected =
                    radiusMeters === opt.value || (opt.value === 1000 && radiusMeters === 800);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setRadiusMeters(opt.value)}
                      className={`press-scale rounded-xl py-2 px-2 border text-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#111312] text-white border-[#111312] dark:bg-[#F4F4F5] dark:text-[#0A0B0C] dark:border-[#F4F4F5]'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#111312] dark:text-[#E4E4E7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="text-xs font-mono font-bold tabular-nums">{opt.label}</div>
                      <div
                        className={`text-[9.5px] mt-0.5 ${
                          isSelected
                            ? 'text-white/70 dark:text-[#525855]'
                            : 'text-[#6B726E] dark:text-[#8E9399]'
                        }`}
                      >
                        {opt.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2C: Target Store Footprint (m²) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C635F] dark:text-[#8E9399] font-semibold">
                  3. Mo‘ljallangan maydon
                </label>
                <span className="text-[10.5px] text-[#6B726E] dark:text-[#71717A]">
                  Ijara va ROI uchun
                </span>
              </div>
              <div
                role="group"
                aria-label="Mo‘ljallangan maydon"
                className="grid grid-cols-4 gap-1.5"
              >
                {AREA_OPTIONS.map((opt) => {
                  const isSelected = targetAreaSqm === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setTargetAreaSqm(opt.value)}
                      className={`press-scale rounded-xl py-2 px-1.5 border text-center transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#111312] text-white border-[#111312] dark:bg-[#F4F4F5] dark:text-[#0A0B0C] dark:border-[#F4F4F5]'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#111312] dark:text-[#E4E4E7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="text-[11.5px] font-mono font-bold tabular-nums">
                        {opt.label}
                      </div>
                      <div
                        className={`text-[9px] mt-0.5 truncate ${
                          isSelected
                            ? 'text-white/70 dark:text-[#525855]'
                            : 'text-[#6B726E] dark:text-[#8E9399]'
                        }`}
                      >
                        {opt.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sticky Commit Footer */}
          <div className="flex-shrink-0 p-4 border-t border-black/[0.07] dark:border-white/[0.08] bg-white/30 dark:bg-white/[0.02] space-y-2">
            <button
              type="button"
              onClick={() => runLocationAnalysis()}
              className="press-scale w-full h-11 rounded-xl bg-[#111312] hover:bg-[#1E2120] text-white dark:bg-[#F4F4F5] dark:hover:bg-white dark:text-[#0A0B0C] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <span>{t.setupStartBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="flex items-center justify-between text-[10.5px] text-[#6B726E] dark:text-[#8E9399] px-0.5">
              <span>{t.setupDragHint}</span>
              <span className="font-mono tabular-nums font-semibold text-[#111312] dark:text-[#D4D4D8] shrink-0">
                {isPro ? 'PRO · Cheksiz' : `${remainingScans}/${freeDailyScanLimit}`}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AnalysisSetupPanel;
