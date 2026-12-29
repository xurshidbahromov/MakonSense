import React, { useEffect, useMemo, useState } from 'react';
import {
  Layers,
  Train,
  Magnet,
  Users,
  ShieldAlert,
  GitCompare,
  Calculator,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Eye,
  Bot,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Lock,
  Check,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useBillingStore } from '../../store/useBillingStore';
import { useT } from '../../store/useLanguageStore';
import { CompetitorsRadar } from './CompetitorsRadar';
import { FootTrafficDynamics } from './FootTrafficDynamics';
import { CompareLocations } from './CompareLocations';
import { AiConsultantChat } from './AiConsultantChat';
import { TwinSiteCalibrator } from './TwinSiteCalibrator';
import { scanTopHotspots } from '../../utils/clientSpatialEngine';
import {
  recommendOptimalBusinessFormat,
  simulateUnitEconomics,
  computeScoreAttributions,
  evaluateLandlordRentOffer,
} from '../../utils/spatialIntelligenceModels';
import { computeDataConfidenceAndBenchmark } from '../../utils/uzbekistanMarketData';
import { getCategoryLabelUz } from '../../utils/categoryLabels';

type PrimaryGroupTab = 'tahlil' | 'bozor' | 'tanlash' | 'ai';

const LockedTabGate: React.FC<{
  title: string;
  description: string;
  bullets: string[];
  onUnlock: () => void;
}> = ({ title, description, bullets, onUnlock }) => (
  <div className="rounded-2xl bg-[#F5F6F5]/90 dark:bg-[#131517] border border-black/[0.08] dark:border-white/[0.09] p-4 space-y-4">
    <div className="space-y-1.5">
      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.07] text-[10px] font-mono font-semibold text-[#525855] dark:text-[#A1A1AA]">
        <Lock className="w-3 h-3" />
        <span>PRO · PULLIK REJA</span>
      </div>
      <h3 className="text-sm font-bold text-[#111312] dark:text-[#FAFAFA]">{title}</h3>
      <p className="text-xs text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">{description}</p>
    </div>

    <ul className="space-y-1.5">
      {bullets.map((item) => (
        <li key={item} className="flex items-start gap-2 text-xs text-[#3F4542] dark:text-[#D4D4D8]">
          <Check className="w-3.5 h-3.5 text-[#0E9F6E] shrink-0 mt-0.5" />
          <span>{item}</span>
        </li>
      ))}
    </ul>

    <div className="space-y-2 pt-1">
      <button
        type="button"
        onClick={onUnlock}
        className="w-full h-10 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
      >
        <span>To‘liq tahlilni ochish</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
      <p className="text-[10.5px] text-center text-[#6B726E] dark:text-[#8E9399]">
        1 ta manzil auditi 390,000 so‘mdan · yoki cheksiz Pro obuna
      </p>
    </div>
  </div>
);

export const MetricsBreakdown: React.FC = () => {
  const {
    inspection,
    selectedCoords,
    category,
    radiusMeters,
    targetAreaSqm,
    activeSidebarTab,
    setActiveSidebarTab,
    setSelectedCoords,
    setCompareCoords,
    setHighlightedPoiCoords,
  } = useAnalyticsStore();
  const { isLocationUnlocked, openPaywall } = useBillingStore();
  const { lang } = useT();
  const isRu = lang === 'ru';

  const hasFullAccess = isLocationUnlocked(selectedCoords.latitude, selectedCoords.longitude);

  const factors = inspection?.factors;
  const context = inspection?.context;
  const fin = context?.financials;

  const formatAdvisor = useMemo(
    () => recommendOptimalBusinessFormat(inspection, category),
    [inspection, category]
  );

  const scoreAttributions = useMemo(
    () => computeScoreAttributions(inspection),
    [inspection]
  );

  // Progressive disclosure: financial simulator stays collapsed by default even for PRO
  const [financeOpen, setFinanceOpen] = useState(false);
  const [customAreaSqm, setCustomAreaSqm] = useState<number>(targetAreaSqm || 80);
  const [customAvgCheck, setCustomAvgCheck] = useState<number>(fin?.avg_check_usd || 5.0);
  const [askingRentInput, setAskingRentInput] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<'all' | 'tashkent' | 'regions'>('all');

  useEffect(() => {
    setCustomAreaSqm(targetAreaSqm || formatAdvisor.defaultAreaSqm);
    setCustomAvgCheck(fin?.avg_check_usd || 5.0);
    setAskingRentInput('');
  }, [category, targetAreaSqm, formatAdvisor.defaultAreaSqm, fin?.avg_check_usd, selectedCoords.latitude, selectedCoords.longitude]);

  const activeGroup: PrimaryGroupTab =
    activeSidebarTab === 'competitors' || activeSidebarTab === 'traffic'
      ? 'bozor'
      : activeSidebarTab === 'compare' ||
        activeSidebarTab === 'hotspots' ||
        activeSidebarTab === 'twinsite'
      ? 'tanlash'
      : activeSidebarTab === 'ai'
      ? 'ai'
      : 'tahlil';

  const handleGroupClick = (group: PrimaryGroupTab) => {
    if (group === 'tahlil') setActiveSidebarTab('factors');
    else if (group === 'bozor') setActiveSidebarTab(activeSidebarTab === 'traffic' ? 'traffic' : 'competitors');
    else if (group === 'tanlash')
      setActiveSidebarTab(
        activeSidebarTab === 'hotspots' || activeSidebarTab === 'twinsite'
          ? activeSidebarTab
          : 'compare'
      );
    else setActiveSidebarTab('ai');
  };

  const triggerUnlock = (reason?: string) => {
    openPaywall(
      'pro_monthly',
      reason ||
        'Ushbu nuqta bo‘yicha asosiy moliya, raqobatchilar, format tavsiyasi va MakonAI tahlilini ochish uchun tarifni tanlang.'
    );
  };

  const tScore = factors?.transit_score ?? 0;
  const aScore = factors?.anchor_score ?? 0;
  const cScore = factors?.competition_score ?? 0;
  const rScore = factors?.residential_density_score ?? 0;

  const hotspots = useMemo(
    () => scanTopHotspots(category, radiusMeters),
    [category, radiusMeters]
  );

  const filteredHotspots = useMemo(() => {
    if (regionFilter === 'tashkent') {
      return hotspots.filter((h) => h.region.includes('Toshkent')).slice(0, 6);
    }
    if (regionFilter === 'regions') {
      return hotspots.filter((h) => !h.region.includes('Toshkent')).slice(0, 6);
    }
    return hotspots.slice(0, 7);
  }, [hotspots, regionFilter]);

  const rentPerSqm = fin?.estimated_rent_sqm_usd || 22;
  const dataConfidence = useMemo(
    () =>
      computeDataConfidenceAndBenchmark({
        districtName: context?.district_name,
        regionName: context?.region_name,
        isLiveOsm: context?.is_live_osm,
        scannedObjectsCount: context?.scanned_objects_count,
        isochroneSource: context?.isochrone_source,
        makonScore: inspection?.makon_score ?? 0,
      }),
    [context, inspection?.makon_score]
  );
  const unitEcon = useMemo(
    () =>
      simulateUnitEconomics(
        inspection,
        category,
        customAreaSqm,
        customAvgCheck,
        rentPerSqm
      ),
    [inspection, category, customAreaSqm, customAvgCheck, rentPerSqm]
  );

  const parsedAskingRent = Number(askingRentInput);
  const rentVerdict = useMemo(() => {
    if (!askingRentInput.trim() || Number.isNaN(parsedAskingRent) || parsedAskingRent < 4) {
      return null;
    }
    return evaluateLandlordRentOffer({
      askingRentSqmUsd: parsedAskingRent,
      areaSqm: customAreaSqm,
      baseMonthlyRevenueUsd: unitEcon.scenarios.base.monthlyRevenueUsd,
      estimatedCapexUsd: unitEcon.estimatedCapexUsd,
      grossMarginPercent: unitEcon.grossMarginPercent,
      monthlyFixedOpexUsd: unitEcon.monthlyFixedOpexUsd,
      districtMedianSqmUsd: dataConfidence.benchmark.rentMedianUsd,
      districtMinSqmUsd: dataConfidence.benchmark.rentFirstLineMinUsd,
      districtMaxSqmUsd: dataConfidence.benchmark.rentFirstLineMaxUsd,
    });
  }, [askingRentInput, parsedAskingRent, customAreaSqm, unitEcon, dataConfidence]);

  const primaryTabs: { id: PrimaryGroupTab; label: string; icon: React.ReactNode; locked?: boolean }[] = [
    { id: 'tahlil', label: isRu ? 'Анализ' : 'Tahlil', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'bozor', label: isRu ? 'Рынок' : 'Bozor', icon: <ShieldAlert className="w-3.5 h-3.5" />, locked: !hasFullAccess },
    { id: 'tanlash', label: isRu ? 'Выбор' : 'Tanlash', icon: <GitCompare className="w-3.5 h-3.5" />, locked: !hasFullAccess },
    { id: 'ai', label: 'MakonAI', icon: <Bot className="w-3.5 h-3.5" />, locked: !hasFullAccess },
  ];

  return (
    <div className="space-y-4">
      {/* Crisp 4-Tab Underline Bar */}
      <div
        role="tablist"
        aria-label="Fazoviy tahlil bo'limlari"
        className="grid grid-cols-4 border-b border-black/[0.07] dark:border-white/[0.08] -mx-1 select-none"
      >
        {primaryTabs.map((tab) => {
          const isActive = activeGroup === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleGroupClick(tab.id)}
              className={`relative flex items-center justify-center gap-1 pb-2.5 pt-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#111312] dark:text-[#FAFAFA]'
                  : 'text-[#6B726E] dark:text-[#8E9399] hover:text-[#111312] dark:hover:text-white'
              }`}
            >
              <span className="opacity-80">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.locked && <Lock className="w-2.5 h-2.5 opacity-60 shrink-0" />}
              {isActive && (
                <span className="absolute bottom-0 inset-x-2 h-[2px] rounded-full bg-[#111312] dark:bg-[#F4F4F5]" />
              )}
            </button>
          );
        })}
      </div>

      {/* GROUP 1: TAHLIL (2 Free Surface Signals + Paid Core Intelligence) */}
      {activeGroup === 'tahlil' && (
        <div className="space-y-4">
          {/* FREE PUBLIC SIGNALS: Transit & Residential */}
          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
            {/* Free Factor 1: Transit */}
            <div className="py-2.5 first:pt-0 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111312] dark:text-[#F4F4F5] flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9399]" />
                  <span>Tranzit va piyodalar</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[#111312] dark:text-[#F4F4F5]">
                  {tScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-black/[0.07] dark:bg-white/[0.08] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[#0E9F6E] h-full rounded-full"
                  style={{ width: `${tScore}%`, transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </div>
              {context?.nearest_metro && (
                <button
                  type="button"
                  onClick={() => {
                    if (context.nearest_metro?.lat && context.nearest_metro?.lon) {
                      setHighlightedPoiCoords({
                        latitude: context.nearest_metro.lat,
                        longitude: context.nearest_metro.lon,
                        name: context.nearest_metro.name,
                      });
                    }
                  }}
                  className="w-full text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between cursor-pointer hover:text-[#111312] dark:hover:text-white transition-colors text-left"
                >
                  <span className="truncate">
                    Yaqin bekat: <strong className="text-[#111312] dark:text-[#E4E4E7] font-medium">{context.nearest_metro.name}</strong>
                  </span>
                  <span className="font-mono tabular-nums font-semibold flex items-center gap-1 shrink-0 ml-2">
                    {context.nearest_metro.distance_meters.toFixed(0)}m
                    <Eye className="w-3 h-3 opacity-70" />
                  </span>
                </button>
              )}
            </div>

            {/* Free Factor 2: Residential */}
            <div className="py-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111312] dark:text-[#F4F4F5] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9399]" />
                  <span>Turar-joy va aholi</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[#111312] dark:text-[#F4F4F5]">
                  {rScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-black/[0.07] dark:bg-white/[0.08] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[#18181B]/65 dark:bg-[#F4F4F5]/65 h-full rounded-full"
                  style={{ width: `${rScore}%`, transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </div>
              <div className="text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between">
                <span>Doimiy rezidentlar</span>
                <span className="font-mono tabular-nums font-semibold text-[#111312] dark:text-[#E4E4E7]">
                  ~{(context?.estimated_households ?? 0).toLocaleString()} xonadon
                </span>
              </div>
            </div>

            {/* Explainable Score Attribution ("Ball asoslanishi") — transparent +/- drivers */}
            <div className="py-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-mono uppercase tracking-[0.1em] text-[#6B726E] dark:text-[#8E9399] font-semibold">
                  Ball asoslanishi ({inspection.makon_score.toFixed(1)})
                </span>
                <span className="text-[10px] font-mono text-[#6B726E] dark:text-[#8E9399]">
                  Shaffof model
                </span>
              </div>
              <div className="space-y-1.5">
                {scoreAttributions.slice(0, hasFullAccess ? 4 : 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2.5 rounded-xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06] px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold text-[#111312] dark:text-[#F4F4F5] leading-snug truncate">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] leading-snug mt-0.5">
                        {item.detail}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-mono tabular-nums text-[10.5px] font-bold px-1.5 py-0.5 rounded-md ${
                        item.direction === 'positive'
                          ? 'bg-[#0E9F6E]/[0.12] text-[#057A55] dark:text-[#34D399]'
                          : 'bg-rose-500/[0.12] text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {item.impactPoints > 0 ? `+${item.impactPoints}` : item.impactPoints}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* PAID FACTORS: Shown cleanly when unlocked */}
            {hasFullAccess && (
              <>
                <div className="py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111312] dark:text-[#F4F4F5] flex items-center gap-1.5">
                      <Magnet className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9399]" />
                      <span>Tortish markazlari</span>
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#111312] dark:text-[#F4F4F5]">
                      {aScore.toFixed(1)}
                    </span>
                  </div>
                  <div className="w-full bg-black/[0.07] dark:bg-white/[0.08] h-1 rounded-full overflow-hidden">
                    <div
                      className="bg-[#18181B]/80 dark:bg-[#F4F4F5]/85 h-full rounded-full"
                      style={{ width: `${aScore}%`, transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                  </div>
                  {context?.major_anchors && context.major_anchors.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const topAnchor = context.major_anchors![0];
                        if (topAnchor?.lat && topAnchor?.lon) {
                          setHighlightedPoiCoords({
                            latitude: topAnchor.lat,
                            longitude: topAnchor.lon,
                            name: topAnchor.name,
                          });
                        }
                      }}
                      className="w-full text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between cursor-pointer hover:text-[#111312] dark:hover:text-white transition-colors text-left"
                    >
                      <span className="truncate max-w-[230px]">{context.major_anchors[0].name}</span>
                      <span className="font-mono tabular-nums font-semibold shrink-0 ml-2">
                        {context.major_anchors[0].distance_meters.toFixed(0)}m
                      </span>
                    </button>
                  )}
                </div>

                <div className="py-2.5 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111312] dark:text-[#F4F4F5] flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9399]" />
                      <span>Raqobat bosimi</span>
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#111312] dark:text-[#F4F4F5]">
                      {cScore.toFixed(1)}
                    </span>
                  </div>
                  <div className="w-full bg-black/[0.07] dark:bg-white/[0.08] h-1 rounded-full overflow-hidden">
                    <div
                      className="bg-[#18181B]/35 dark:bg-[#F4F4F5]/35 h-full rounded-full"
                      style={{ width: `${cScore}%`, transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                  </div>
                  <div className="text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between">
                    <span>{context?.direct_competitors_count ?? 0} ta raqobatchi ({radiusMeters}m)</span>
                    {context?.nearest_competitor_meters && (
                      <span className="font-mono tabular-nums">
                        Eng yaqini {context.nearest_competitor_meters.toFixed(0)}m
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* CORE ANALYTICS GATE FOR FREE USERS / FULL DETAILS FOR PAID USERS */}
          {!hasFullAccess ? (
            <div className="relative rounded-2xl overflow-hidden border border-black/[0.09] dark:border-white/[0.1] bg-[#F5F6F5]/85 dark:bg-[#131517]/90">
              {/* Subtle Blurred Real Structure Behind the Lock */}
              <div
                aria-hidden="true"
                className="absolute inset-0 p-4 space-y-3 blur-[6px] opacity-35 select-none pointer-events-none"
              >
                <div className="flex justify-between text-xs">
                  <span>Raqobat bosimi va Huff ulushi</span>
                  <span className="font-mono">62%</span>
                </div>
                <div className="h-1.5 rounded-full bg-black/20 dark:bg-white/25 w-3/4" />
                <div className="flex justify-between text-xs">
                  <span>Oylik sof foyda & Break-even</span>
                  <span className="font-mono">$8.4k/oy</span>
                </div>
                <div className="h-1.5 rounded-full bg-black/20 dark:bg-white/25 w-2/3" />
                <div className="h-10 rounded-xl bg-black/10 dark:bg-white/10" />
              </div>

              {/* Clean Crisp Unlock Overlay (Natural flow so copy never crowds CTA) */}
              <div className="relative z-10 flex flex-col gap-4 p-4 bg-[#F5F6F5]/85 dark:bg-[#111315]/85 backdrop-blur-[2px]">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold text-[#525855] dark:text-[#A1A1AA]">
                    <Lock className="w-3 h-3" />
                    <span>{isRu ? 'ГЛУБОКИЙ АНАЛИЗ ЗАКРЫТ' : 'ASOSIY TAHLIL YOPIQ'}</span>
                  </div>
                  <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA]">
                    {isRu
                      ? 'Откройте прогноз выручки, конкурентов и аренды'
                      : 'Daromad, raqobat va ijara prognozini oching'}
                  </div>
                  <p className="text-[11px] text-[#5C635F] dark:text-[#9CA3AF] leading-snug">
                    {isRu
                      ? 'Выручка в месяц, точка безубыточности (Break-even), карта конкурентов и стратегия MakonAI.'
                      : 'Oylik tushum, zararsizlik (Break-even), raqobatchilar xaritasi va MakonAI strategiyasi.'}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => triggerUnlock()}
                    className="w-full h-10 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <span>{isRu ? 'Открыть полный анализ' : 'To‘liq tahlilni ochish'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="text-[10px] text-center text-[#6B726E] dark:text-[#8E9399]">
                    {isRu
                      ? '1 аудит от 390,000 UZS · или Pro-подписка'
                      : '1 ta audit 390,000 so‘mdan · yoki Pro obuna'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Concise Optimal Format Note */}
              <div className="spatial-glass-subcard rounded-2xl p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-medium text-[#6B726E] dark:text-[#8E9399] flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      <span>Tavsiya etilgan format</span>
                    </span>
                    <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA] mt-0.5 select-text">
                      {formatAdvisor.formatTitle}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.07] font-mono tabular-nums text-[10px] font-semibold shrink-0">
                    {formatAdvisor.recommendedAreaSqm}
                  </span>
                </div>

                <p className="text-[11.5px] leading-relaxed text-[#5C635F] dark:text-[#9CA3AF] select-text">
                  {formatAdvisor.strategicAdvice}
                </p>

                <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      title={dataConfidence.sourceSummary}
                      className="inline-flex items-center gap-1 font-mono text-[#6B726E] dark:text-[#8E9399]"
                    >
                      <ShieldCheck
                        className={`w-3.5 h-3.5 ${
                          dataConfidence.tier === 'high'
                            ? 'text-[#0E9F6E]'
                            : dataConfidence.tier === 'medium'
                            ? 'text-amber-500'
                            : 'text-rose-500'
                        }`}
                      />
                      <span>
                        Aniqlik {dataConfidence.confidencePercent}% · {dataConfidence.label}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSidebarTab('ai')}
                      className="font-semibold text-[#111312] dark:text-[#FAFAFA] hover:underline cursor-pointer shrink-0"
                    >
                      MakonAI →
                    </button>
                  </div>
                  <div className="text-[10px] font-mono text-[#6B726E] dark:text-[#8E9399] truncate">
                    {dataConfidence.sourceSummary}
                    {context?.isochrone_minutes ? ` · ~${context.isochrone_minutes} daq piyoda` : ''}
                  </div>
                  {dataConfidence.coverageWarning && (
                    <div className="text-[10.5px] text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5 leading-snug">
                      {dataConfidence.coverageWarning}
                    </div>
                  )}
                </div>
              </div>

              {/* Optional Power Action: Live Landlord Rent Verdict */}
              <div className="spatial-glass-subcard rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="asking-rent-input"
                    className="text-[11px] font-semibold text-[#111312] dark:text-[#FAFAFA]"
                  >
                    Ijarachi narxini tekshirish
                  </label>
                  <span className="text-[10px] font-mono text-[#6B726E] dark:text-[#8E9399]">
                    Bozor: ${dataConfidence.benchmark.rentFirstLineMinUsd}–${dataConfidence.benchmark.rentFirstLineMaxUsd}/m²
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      id="asking-rent-input"
                      type="number"
                      min={5}
                      max={200}
                      step={1}
                      value={askingRentInput}
                      onChange={(e) => setAskingRentInput(e.target.value)}
                      placeholder={`Masalan: ${dataConfidence.benchmark.rentMedianUsd} ($/m²)`}
                      className="w-full h-8 pl-2.5 pr-12 rounded-xl bg-white/70 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] focus:border-[#0E9F6E] text-xs font-mono text-[#111312] dark:text-[#FAFAFA] placeholder-[#7A807C] focus:outline-none"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#6B726E] dark:text-[#8E9399] pointer-events-none">
                      $/m²
                    </span>
                  </div>
                  {rentVerdict && (
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-xl text-[10.5px] font-semibold ${
                        rentVerdict.verdict === 'great'
                          ? 'bg-[#0E9F6E]/[0.14] text-[#057A55] dark:text-[#34D399]'
                          : rentVerdict.verdict === 'fair'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {rentVerdict.badgeLabel}
                    </span>
                  )}
                </div>
                {rentVerdict && (
                  <div className="space-y-1.5 pt-1 border-t border-black/[0.05] dark:border-white/[0.06]">
                    <p className="text-[11px] leading-relaxed text-[#4B524E] dark:text-[#D1D5DB]">
                      {rentVerdict.advice}
                    </p>
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#6B726E] dark:text-[#9CA3AF]">
                      <span>Jami: ${rentVerdict.monthlyRentTotalUsd.toLocaleString()}/oy ({rentVerdict.rentToRevenuePercent}%)</span>
                      <span className="text-[#0E9F6E] font-bold">
                        Maqsad: ${rentVerdict.counterOfferSqmUsd}/m²
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Financial & Rent Simulator (PRO) */}
              <div className="spatial-glass-subcard rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setFinanceOpen((prev) => !prev)}
                  aria-expanded={financeOpen}
                  className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Calculator className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9399] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#111312] dark:text-[#FAFAFA] truncate">
                        Moliyaviy kalkulyator va ijara
                      </div>
                      <div className="text-[10.5px] font-mono text-[#6B726E] dark:text-[#8E9399]">
                        ~${rentPerSqm}/m² · Break-even {unitEcon.breakEvenDailyCustomers} mijoz/kun
                      </div>
                    </div>
                  </div>
                  {financeOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#6B726E] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#6B726E] shrink-0" />
                  )}
                </button>

                {financeOpen && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.07] space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <label htmlFor="rent-area-slider" className="text-[#6B726E] dark:text-[#8E9399]">
                            Maydon
                          </label>
                          <span className="font-mono tabular-nums font-semibold">
                            {customAreaSqm} m²
                          </span>
                        </div>
                        <input
                          id="rent-area-slider"
                          type="range"
                          min={25}
                          max={350}
                          step={5}
                          value={customAreaSqm}
                          onChange={(e) => setCustomAreaSqm(Number(e.target.value))}
                          className="w-full accent-[#111312] dark:accent-[#F4F4F5] h-1 bg-black/10 dark:bg-white/15 rounded-lg cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <label htmlFor="avg-check-slider" className="text-[#6B726E] dark:text-[#8E9399]">
                            O‘rtacha chek
                          </label>
                          <span className="font-mono tabular-nums font-semibold">
                            ${customAvgCheck.toFixed(1)}
                          </span>
                        </div>
                        <input
                          id="avg-check-slider"
                          type="range"
                          min={2}
                          max={40}
                          step={0.5}
                          value={customAvgCheck}
                          onChange={(e) => setCustomAvgCheck(Number(e.target.value))}
                          className="w-full accent-[#111312] dark:accent-[#F4F4F5] h-1 bg-black/10 dark:bg-white/15 rounded-lg cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-black/[0.07] dark:divide-white/[0.07] py-2 border-y border-black/[0.06] dark:border-white/[0.06] text-[10.5px] select-text">
                      <div className="pr-2">
                        <span className="text-[#6B726E] dark:text-[#8E9399] block">Oylik ijara</span>
                        <span className="font-mono font-bold text-xs">${unitEcon.monthlyRentUsd.toLocaleString()}</span>
                      </div>
                      <div className="px-2">
                        <span className="text-[#6B726E] dark:text-[#8E9399] block">Break-even</span>
                        <span className="font-mono font-bold text-xs">{unitEcon.breakEvenDailyCustomers}/kun</span>
                      </div>
                      <div className="pl-2">
                        <span className="text-[#6B726E] dark:text-[#8E9399] block">CAPEX</span>
                        <span className="font-mono font-bold text-xs">${(unitEcon.estimatedCapexUsd / 1000).toFixed(1)}k</span>
                      </div>
                    </div>

                    <div className="space-y-1 text-[10.5px] font-mono tabular-nums select-text">
                      <div className="grid grid-cols-4 text-[9.5px] uppercase text-[#6B726E] dark:text-[#8E9399] pb-1">
                        <span>Ssenariy</span>
                        <span className="text-right">Aylanma</span>
                        <span className="text-right">Sof foyda</span>
                        <span className="text-right">Qoplash</span>
                      </div>
                      {[
                        unitEcon.scenarios.pessimistic,
                        unitEcon.scenarios.base,
                        unitEcon.scenarios.optimistic,
                      ].map((sc, i) => (
                        <div
                          key={sc.label}
                          className={`grid grid-cols-4 items-center py-0.5 ${
                            i === 1
                              ? 'font-bold text-[#0E9F6E]'
                              : 'text-[#5C635F] dark:text-[#9CA3AF]'
                          }`}
                        >
                          <span className="font-sans truncate">{sc.label}</span>
                          <span className="text-right">${(sc.monthlyRevenueUsd / 1000).toFixed(1)}k</span>
                          <span className="text-right">${(sc.monthlyNetProfitUsd / 1000).toFixed(1)}k</span>
                          <span className="text-right">{sc.paybackMonths} oy</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* GROUP 2: BOZOR (PRO-Gated Competitors & Hourly Traffic) */}
      {activeGroup === 'bozor' &&
        (!hasFullAccess ? (
          <LockedTabGate
            title="Raqobatchilar va soatlik trafik"
            description="Tanlangan nuqta atrofidagi har bir raqobatchi, Huff bozor ulushi va 24 soatlik mijoz oqimi dinamikasi."
            bullets={[
              'Aniq raqobatchilar ro‘yxati va masofalari',
              'Huff gravitatsion bozor ulushi hisobi',
              'Kun davomidagi pik soatlar va konversiya grafigi',
            ]}
            onUnlock={() =>
              triggerUnlock('Raqobatchilar xaritasi va soatlik trafik tahlilini ochish uchun tarifni tanlang.')
            }
          />
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 p-1 rounded-full bg-black/[0.045] dark:bg-[#141619] border border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setActiveSidebarTab('competitors')}
                className={`py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  activeSidebarTab !== 'traffic'
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                    : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                Raqobatchilar
              </button>
              <button
                type="button"
                onClick={() => setActiveSidebarTab('traffic')}
                className={`py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  activeSidebarTab === 'traffic'
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                    : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                Soatlik trafik
              </button>
            </div>

            {activeSidebarTab === 'traffic' ? <FootTrafficDynamics /> : <CompetitorsRadar />}
          </div>
        ))}

      {/* GROUP 3: TANLASH (PRO-Gated A/B Compare & Top Hotspots) */}
      {activeGroup === 'tanlash' &&
        (!hasFullAccess ? (
          <LockedTabGate
            title="A/B taqqoslash va TOP hududlar"
            description="Ikki xil manzilni yonma-yon solishtiring yoki sizning sohangiz uchun eng daromadli bo‘sh nuqtalarni toping."
            bullets={[
              'A va B nuqtalarni aniq raqamlarda solishtirish',
              'O‘zbekiston bo‘ylab TOP hududlar reytingi',
              'Kannibalizatsiya va erkin bozor (White-Space) radari',
            ]}
            onUnlock={() =>
              triggerUnlock('A/B taqqoslash va TOP nuqtalar radarini ochish uchun tarifni tanlang.')
            }
          />
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 p-1 rounded-full bg-black/[0.045] dark:bg-[#141619] border border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setActiveSidebarTab('compare')}
                className={`py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeSidebarTab !== 'hotspots' && activeSidebarTab !== 'twinsite'
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                    : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                A/B Solishtirish
              </button>
              <button
                type="button"
                onClick={() => setActiveSidebarTab('hotspots')}
                className={`py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeSidebarTab === 'hotspots'
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                    : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                Top nuqtalar
              </button>
              <button
                type="button"
                onClick={() => setActiveSidebarTab('twinsite')}
                className={`py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeSidebarTab === 'twinsite'
                    ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                    : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                }`}
              >
                O‘xshash joy
              </button>
            </div>

            {activeSidebarTab === 'twinsite' ? (
              <TwinSiteCalibrator />
            ) : activeSidebarTab === 'hotspots' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111312] dark:text-[#FAFAFA]">
                    {getCategoryLabelUz(category)} — eng yaxshi hududlar
                  </span>
                </div>

                <div className="flex items-center gap-1.5 select-none">
                  {[
                    { id: 'all', label: 'Barchasi' },
                    { id: 'tashkent', label: 'Toshkent' },
                    { id: 'regions', label: 'Viloyatlar' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRegionFilter(f.id as 'all' | 'tashkent' | 'regions')}
                      className={`press-scale px-2.5 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer ${
                        regionFilter === f.id
                          ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C]'
                          : 'bg-black/[0.04] dark:bg-white/[0.05] text-[#5C635F] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  {filteredHotspots.map((spot, idx) => (
                    <div
                      key={spot.id}
                      onClick={() => setSelectedCoords(spot.coordinates)}
                      className="spatial-glass-subcard hover:border-black/25 dark:hover:border-white/25 rounded-2xl p-3 transition-colors cursor-pointer group space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] font-mono tabular-nums text-[10px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA] truncate">
                              {spot.name}
                            </div>
                            <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] truncate">
                              {spot.district}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2 py-0.5 rounded-md bg-[#0E9F6E]/[0.12] text-[#057A55] dark:text-[#34D399] font-mono tabular-nums text-xs font-bold">
                            {spot.score.toFixed(1)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCompareCoords(spot.coordinates);
                              setActiveSidebarTab('compare');
                            }}
                            title="B nuqta sifatida taqqoslash"
                            className="press-scale px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-[9.5px] font-mono font-semibold cursor-pointer"
                          >
                            A/B
                          </button>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#6B726E]" />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-black/[0.05] dark:border-white/[0.06] text-[#5C635F] dark:text-[#9CA3AF]">
                        <span className="truncate">{spot.highlightReason}</span>
                        <span className="font-mono tabular-nums font-semibold text-[#111312] dark:text-[#FAFAFA] shrink-0 ml-2">
                          {spot.monthlyRevenueRange}/oy
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <CompareLocations />
            )}
          </div>
        ))}

      {/* GROUP 4: MakonAI Consultant (PRO-Gated) */}
      {activeGroup === 'ai' &&
        (!hasFullAccess ? (
          <LockedTabGate
            title="MakonAI — shaxsiy fazoviy maslahatchi"
            description="Tanlangan nuqta bo‘yicha xavf-xatarlar, ijara muzokarasi va ochish strategiyasini AI tahlilchi bilan muhokama qiling."
            bullets={[
              'Aniq manzilga mos SWOT va xavf tahlili',
              'Ijara egasi bilan savdolashish uchun raqamli dalillar',
              'O‘zbek tilida cheksiz strategik savol-javob',
            ]}
            onUnlock={() =>
              triggerUnlock('MakonAI shaxsiy strategik maslahatchisini ochish uchun tarifni tanlang.')
            }
          />
        ) : (
          <AiConsultantChat />
        ))}
    </div>
  );
};

export default MetricsBreakdown;
