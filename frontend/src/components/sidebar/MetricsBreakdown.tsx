import React, { useEffect, useMemo, useState } from 'react';
import {
  Layers,
  Train,
  Magnet,
  Users,
  ShieldAlert,
  Activity,
  GitCompare,
  Compass,
  Calculator,
  Sparkles,
  ArrowUpRight,
  Eye,
  Clock,
  Target,
  Bot,
  ShieldCheck,
} from 'lucide-react';
import { useAnalyticsStore, SidebarTabKey } from '../../store/useAnalyticsStore';
import { CompetitorsRadar } from './CompetitorsRadar';
import { FootTrafficDynamics } from './FootTrafficDynamics';
import { CompareLocations } from './CompareLocations';
import { AiConsultantChat } from './AiConsultantChat';
import { scanTopHotspots } from '../../utils/clientSpatialEngine';
import {
  recommendOptimalBusinessFormat,
  simulateUnitEconomics,
} from '../../utils/spatialIntelligenceModels';
import { computeDataConfidenceAndBenchmark } from '../../utils/uzbekistanMarketData';
import { getCategoryLabelUz } from '../../utils/categoryLabels';

export const MetricsBreakdown: React.FC = () => {
  const {
    inspection,
    category,
    radiusMeters,
    activeSidebarTab,
    setActiveSidebarTab,
    setSelectedCoords,
    setCompareCoords,
    setHighlightedPoiCoords,
  } = useAnalyticsStore();

  const factors = inspection?.factors;
  const context = inspection?.context;
  const fin = context?.financials;

  const formatAdvisor = useMemo(
    () => recommendOptimalBusinessFormat(inspection, category),
    [inspection, category]
  );

  const [customAreaSqm, setCustomAreaSqm] = useState<number>(85);
  const [customAvgCheck, setCustomAvgCheck] = useState<number>(fin?.avg_check_usd || 5.0);
  const [regionFilter, setRegionFilter] = useState<'all' | 'tashkent' | 'regions'>('all');

  // Sync default area and avgCheck when category changes
  useEffect(() => {
    setCustomAreaSqm(formatAdvisor.defaultAreaSqm);
    setCustomAvgCheck(fin?.avg_check_usd || 5.0);
  }, [category]);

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
      return hotspots.filter((h) => h.region.includes('Toshkent')).slice(0, 7);
    }
    if (regionFilter === 'regions') {
      return hotspots.filter((h) => !h.region.includes('Toshkent')).slice(0, 7);
    }
    return hotspots.slice(0, 8);
  }, [hotspots, regionFilter]);

  const rentPerSqm = fin?.estimated_rent_sqm_usd || 22;
  const dataConfidence = useMemo(
    () =>
      computeDataConfidenceAndBenchmark({
        districtName: context?.district_name,
        regionName: context?.region_name,
        isLiveOsm: context?.is_live_osm,
        scannedObjectsCount: context?.scanned_objects_count,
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

  const tabs: { id: SidebarTabKey; label: string; icon: React.ReactNode }[] = [
    { id: 'factors', label: 'Omillar', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'competitors', label: 'Raqobat', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
    { id: 'traffic', label: 'Trafik', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'compare', label: 'A/B', icon: <GitCompare className="w-3.5 h-3.5" /> },
    { id: 'hotspots', label: 'Top', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'ai', label: 'AI', icon: <Bot className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-4">
      {/* Crisp Linear-Style Underline Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Fazoviy tahlil bo'limlari"
        className="grid grid-cols-6 border-b border-black/[0.07] dark:border-white/[0.08] -mx-1 select-none"
      >
        {tabs.map((tab) => {
          const isActive = activeSidebarTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveSidebarTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 pb-2 pt-1 text-[10.5px] leading-tight font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#111312] dark:text-[#F5F7F6]'
                  : 'text-[#6B726E] dark:text-[#8E9692] hover:text-[#111312] dark:hover:text-white'
              }`}
            >
              <span className={isActive ? 'text-[#111312] dark:text-[#F4F4F5]' : ''}>{tab.icon}</span>
              <span className="whitespace-nowrap">{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 inset-x-1.5 h-[2px] rounded-full bg-[#111312] dark:bg-[#F4F4F5]" />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Flat Hairline Spatial Factors + AI Format + Unit-Economics */}
      {activeSidebarTab === 'factors' && (
        <div className="space-y-4">
          {/* 1. Unified Flat 4-Factor Breakdown (Clean Hairlines, zero card-in-card clutter) */}
          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
            {/* Factor 1: Transit */}
            <div className="py-2.5 first:pt-0 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111312] dark:text-[#F4F4F5] flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9692]" />
                  <span>Tranzit va Piyodalar</span>
                  <span className="text-[10px] font-mono text-[#6B726E]">30%</span>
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
                  className="w-full text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between cursor-pointer hover:text-[#0E9F6E] transition-colors text-left"
                >
                  <span className="truncate">
                    Yaqin bekat: <strong className="text-[#111312] dark:text-[#E5E7EB] font-medium">{context.nearest_metro.name}</strong>
                    {typeof context.bus_stops_count === 'number' && context.bus_stops_count > 0 && (
                      <span className="text-[10px] font-mono text-[#0E9F6E] ml-1">
                        (+{context.bus_stops_count} avtobus)
                      </span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#0E9F6E] flex items-center gap-1 shrink-0 ml-2">
                    {context.nearest_metro.distance_meters.toFixed(0)}m
                    <Eye className="w-3 h-3" />
                  </span>
                </button>
              )}
            </div>

            {/* Factor 2: Anchors */}
            <div className="py-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111312] dark:text-[#F4F4F5] flex items-center gap-1.5">
                  <Magnet className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9692]" />
                  <span>Tortish Markazlari</span>
                  <span className="text-[10px] font-mono text-[#6B726E]">25%</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[#111312] dark:text-[#F4F4F5]">
                  {aScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-black/[0.07] dark:bg-white/[0.08] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[#111312]/75 dark:bg-white/80 h-full rounded-full"
                  style={{ width: `${aScore}%`, transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </div>
              {context?.major_anchors && context.major_anchors.length > 0 ? (
                <div className="space-y-0.5">
                  {context.major_anchors.slice(0, 2).map((a, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (a.lat && a.lon) {
                          setHighlightedPoiCoords({ latitude: a.lat, longitude: a.lon, name: a.name });
                        }
                      }}
                      className="w-full text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between cursor-pointer hover:text-indigo-500 transition-colors text-left"
                    >
                      <span className="truncate max-w-[250px] text-[#111312] dark:text-[#E5E7EB] font-medium">
                        {a.name}
                      </span>
                      <span className="font-mono tabular-nums text-indigo-500 font-semibold text-[10.5px] flex items-center gap-1 shrink-0">
                        {a.distance_meters.toFixed(0)}m
                        <Eye className="w-2.5 h-2.5" />
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[#6B726E]">Yaqin radiusda yirik savdo/universitet magnitlari kam.</p>
              )}
            </div>

            {/* Factor 3: Competition */}
            <div className="py-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111312] dark:text-[#F5F7F6] flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                  <span>Raqobat Bosimi</span>
                  <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">-22%</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                  {cScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-black/[0.06] dark:bg-white/[0.08] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded-full"
                  style={{ width: `${cScore}%`, transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </div>
              <div className="text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between">
                <span>
                  Toifadoshlar: <strong className="text-[#111312] dark:text-[#E5E7EB] tabular-nums">{context?.direct_competitors_count ?? 0} ta</strong> ({radiusMeters}m)
                </span>
                {context?.nearest_competitor_meters && (
                  <span>
                    Eng yaqini: <strong className="font-mono tabular-nums text-amber-600 dark:text-amber-400">{context.nearest_competitor_meters.toFixed(0)}m</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Factor 4: Residential */}
            <div className="py-2.5 last:pb-0 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111312] dark:text-[#F4F4F5] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#6B726E] dark:text-[#8E9692]" />
                  <span>Turar-joy va Aholi</span>
                  <span className="text-[10px] font-mono text-[#6B726E]">23%</span>
                </span>
                <span className="font-mono tabular-nums font-bold text-[#111312] dark:text-[#F4F4F5]">
                  {rScore.toFixed(1)}
                </span>
              </div>
              <div className="w-full bg-black/[0.07] dark:bg-white/[0.08] h-1 rounded-full overflow-hidden">
                <div
                  className="bg-[#111312]/55 dark:bg-white/55 h-full rounded-full"
                  style={{ width: `${rScore}%`, transition: 'width 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </div>
              <div className="text-[11px] text-[#5C635F] dark:text-[#9CA3AF] flex items-center justify-between">
                <span>Doimiy rezidentlar:</span>
                <span className="font-mono tabular-nums font-semibold text-[#111312] dark:text-[#E5E7EB]">
                  ~{(context?.estimated_households ?? 0).toLocaleString()} xonadon
                </span>
              </div>
            </div>
          </div>

          {/* 2. MakonAI Optimal Format & Data Confidence Callout */}
          <div className="spatial-glass-subcard rounded-2xl p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold text-[#0E9F6E] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Tavsiya etilgan format</span>
                </span>
                <div className="text-[13px] font-bold text-[#111312] dark:text-[#F5F7F6] mt-0.5 select-text">
                  {formatAdvisor.formatTitle}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[#0E9F6E]/10 text-[#0E9F6E] font-mono tabular-nums text-[10.5px] font-bold shrink-0">
                {formatAdvisor.recommendedAreaSqm}
              </span>
            </div>

            <div className="flex flex-col gap-1 text-[11px] text-[#5C635F] dark:text-[#9CA3AF]">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-[#0E9F6E] shrink-0" />
                <span>{formatAdvisor.operatingHours}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Target className="w-3 h-3 text-indigo-500 shrink-0" />
                <span>{formatAdvisor.pricingPositioning}</span>
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed text-[#5C635F] dark:text-[#9CA3AF] select-text">
              {formatAdvisor.strategicAdvice}
            </p>

            <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-2 text-[11px]">
              <span
                title={dataConfidence.sourceSummary}
                className="inline-flex items-center gap-1 font-mono font-semibold text-[#0E9F6E]"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Aniqlik: {dataConfidence.confidencePercent}%</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveSidebarTab('ai')}
                className="font-semibold text-[#111312] dark:text-[#F5F7F6] hover:text-[#0E9F6E] transition-colors cursor-pointer"
              >
                AI dan so‘rash →
              </button>
            </div>
          </div>

          {/* 5. Interactive Unit-Economics, Break-Even & 3-Scenario Simulator */}
          <div className="bg-[#0E9F6E]/[0.07] dark:bg-[#0E9F6E]/[0.1] border border-[#0E9F6E]/25 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111111] dark:text-[#FDFDFD] flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#0E9F6E]" />
                <span>Unit-Ekonomika & Break-Even Simulyatori</span>
              </span>
              <span className="font-mono tabular-nums text-[10px] font-bold text-[#0E9F6E]">
                ~${rentPerSqm}/m² ijara
              </span>
            </div>

            {/* Sliders: Area (m2) and Avg Check ($) */}
            <div className="grid grid-cols-2 gap-3 pt-0.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <label htmlFor="rent-area-slider" className="text-[#6E7470] dark:text-[#9CA3AF]">
                    Maydon:
                  </label>
                  <span className="font-mono tabular-nums font-bold text-[#111111] dark:text-[#FDFDFD]">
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
                  aria-label="Savdo maydoni kvadrat metrda"
                  onChange={(e) => setCustomAreaSqm(Number(e.target.value))}
                  className="w-full accent-[#0E9F6E] h-1.5 bg-black/10 dark:bg-white/15 rounded-lg cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <label htmlFor="avg-check-slider" className="text-[#6E7470] dark:text-[#9CA3AF]">
                    O‘rtacha chek:
                  </label>
                  <span className="font-mono tabular-nums font-bold text-[#0E9F6E]">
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
                  aria-label="O'rtacha xarid cheki dollarda"
                  onChange={(e) => setCustomAvgCheck(Number(e.target.value))}
                  className="w-full accent-[#0E9F6E] h-1.5 bg-black/10 dark:bg-white/15 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            {/* Break-Even & Rent KPI Strip */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] select-text">
              <div className="bg-white/55 dark:bg-white/[0.04] rounded-xl p-2 border border-black/[0.05] dark:border-white/[0.06]">
                <span className="text-[9px] text-[#7A807C] dark:text-[#9CA3AF] block">
                  Oylik ijara
                </span>
                <span className="font-mono tabular-nums font-bold text-xs text-[#111111] dark:text-[#FDFDFD]">
                  ${unitEcon.monthlyRentUsd.toLocaleString()}
                </span>
                <span className="text-[9px] font-mono text-[#7A807C] block">
                  {unitEcon.rentToRevenuePercent}% tushumdan
                </span>
              </div>

              <div className="bg-white/55 dark:bg-white/[0.04] rounded-xl p-2 border border-black/[0.05] dark:border-white/[0.06]">
                <span className="text-[9px] text-[#7A807C] dark:text-[#9CA3AF] block">
                  Zararsizlik (Break-even)
                </span>
                <span className="font-mono tabular-nums font-bold text-xs text-[#111111] dark:text-[#FDFDFD]">
                  {unitEcon.breakEvenDailyCustomers} ta/kun
                </span>
                <span
                  className={`text-[9px] font-mono font-semibold block ${
                    unitEcon.safetyMarginPercent >= 0 ? 'text-[#0E9F6E]' : 'text-rose-500'
                  }`}
                >
                  {unitEcon.safetyMarginPercent >= 0
                    ? `+${unitEcon.safetyMarginPercent}% xavfsiz`
                    : `${unitEcon.safetyMarginPercent}% tanqislik`}
                </span>
              </div>

              <div className="bg-white/55 dark:bg-white/[0.04] rounded-xl p-2 border border-black/[0.05] dark:border-white/[0.06]">
                <span className="text-[9px] text-[#7A807C] dark:text-[#9CA3AF] block">
                  Boshlang‘ich CAPEX
                </span>
                <span className="font-mono tabular-nums font-bold text-xs text-[#0E9F6E]">
                  ${(unitEcon.estimatedCapexUsd / 1000).toFixed(1)}k
                </span>
                <span className="text-[9px] font-mono text-[#7A807C] block">
                  Marja ~{unitEcon.grossMarginPercent}%
                </span>
              </div>
            </div>

            {/* 3-Scenario Financial Forecast Matrix */}
            <div className="bg-white/60 dark:bg-white/[0.04] rounded-xl p-2 border border-black/[0.05] dark:border-white/[0.07] space-y-1.5 select-text">
              <div className="grid grid-cols-4 text-[9px] font-mono uppercase text-[#7A807C] dark:text-[#9CA3AF] pb-1 border-b border-black/[0.05] dark:border-white/[0.06]">
                <span>Ssenariy</span>
                <span className="text-right">Aylanma/oy</span>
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
                  className={`grid grid-cols-4 items-center text-[10px] font-mono tabular-nums py-0.5 ${
                    i === 1
                      ? 'font-bold text-[#0E9F6E]'
                      : 'text-[#525854] dark:text-[#9CA3AF]'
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
        </div>
      )}

      {/* TAB 2: Competitors Radar */}
      {activeSidebarTab === 'competitors' && <CompetitorsRadar />}

      {/* TAB 3: Foot Traffic Dynamics */}
      {activeSidebarTab === 'traffic' && <FootTrafficDynamics />}

      {/* TAB 4: A/B Location Compare */}
      {activeSidebarTab === 'compare' && <CompareLocations />}

      {/* TAB 5: AI Top Hotspots Scanner */}
      {activeSidebarTab === 'hotspots' && (
        <div className="space-y-3">
          <div className="spatial-glass-subcard rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-[#0E9F6E]/10 text-[#0E9F6E] border border-[#0E9F6E]/25">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-[#7A807C] dark:text-[#9CA3AF] tracking-wider block">
                  AI Optimal Joylashuv Qidiruvi
                </span>
                <div className="text-xs font-bold text-[#111111] dark:text-[#FDFDFD]">
                  {getCategoryLabelUz(category)} uchun eng yuqori balli nuqtalar
                </div>
              </div>
            </div>
          </div>

          {/* Region Filter Pills */}
          <div className="flex items-center gap-1.5 select-none">
            {[
              { id: 'all', label: 'Barcha hududlar' },
              { id: 'tashkent', label: 'Toshkent sh.' },
              { id: 'regions', label: 'Viloyat markazlari' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRegionFilter(f.id as any)}
                className={`press-scale px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer ${
                  regionFilter === f.id
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#111111]'
                    : 'bg-black/[0.04] dark:bg-white/[0.05] text-[#6E7470] dark:text-[#9CA3AF]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Ranked Hotspots List */}
          <div className="space-y-2">
            {filteredHotspots.map((spot, idx) => (
              <div
                key={spot.id}
                onClick={() => setSelectedCoords(spot.coordinates)}
                className="spatial-glass-subcard hover:border-[#0E9F6E]/60 rounded-2xl p-3 transition-colors cursor-pointer group space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#0E9F6E]/15 text-[#0E9F6E] font-mono tabular-nums text-[10px] font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#111111] dark:text-[#FDFDFD] group-hover:text-[#0E9F6E] transition-colors truncate">
                        {spot.name}
                      </div>
                      <div className="text-[10px] text-[#7A807C] dark:text-[#9CA3AF] truncate">
                        {spot.district} · {spot.region}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-[#0E9F6E]/15 text-[#0E9F6E] font-mono tabular-nums text-xs font-bold">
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
                      className="press-scale px-1.5 py-1 rounded bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 text-[9px] font-mono font-semibold cursor-pointer"
                    >
                      A/B
                    </button>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#7A807C] group-hover:text-[#0E9F6E]" />
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-black/[0.04] dark:border-white/[0.05] text-[#525854] dark:text-[#9CA3AF]">
                  <span className="truncate">{spot.highlightReason}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#0E9F6E] shrink-0 ml-2">
                    {spot.monthlyRevenueRange}/oy
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* TAB 6: MakonAI Strategic Consultant Chat */}
      {activeSidebarTab === 'ai' && <AiConsultantChat />}
    </div>
  );
};

export default MetricsBreakdown;
