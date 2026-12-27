import React, { useState } from 'react';
import {
  MapPin,
  ArrowUpRight,
  Train,
  ShieldCheck,
  TrendingUp,
  Users,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';

interface ShowcaseHub {
  id: string;
  name: string;
  shortLabel: string;
  district: string;
  image: string;
  lat: number;
  lon: number;
  x: number; // % across satellite plate
  y: number; // % across satellite plate
  score: number;
  status: string;
  dailyTraffic: string;
  monthlyRev: string;
  payback: string;
  huffShare: number;
  nearestMetro: string;
  rentRange: string;
  transit: number;
  anchors: number;
  competition: number;
  residential: number;
  verdict: string;
}

const SHOWCASE_HUBS: ShowcaseHub[] = [
  {
    id: 'oybek',
    name: 'Oybek & Mirabad Ave',
    shortLabel: 'Mirobod',
    district: 'Mirobod tumani',
    image: '/images/sat-mirobod.jpg',
    lat: 41.2975,
    lon: 69.2765,
    x: 42,
    y: 48,
    score: 91.2,
    status: 'Yuqori salohiyat',
    dailyTraffic: '16,900',
    monthlyRev: '$23k – $31k',
    payback: '10.1 oy',
    huffShare: 58,
    nearestMetro: 'Oybek · 140m',
    rentRange: '$30–$44/m²',
    transit: 93,
    anchors: 90,
    competition: 47,
    residential: 92,
    verdict: 'Yuqori xarid qobiliyati va ofis-turar joy balansi — specialty kafe, restoran va premium butiklar uchun kuchli nuqta.',
  },
  {
    id: 'tashkent-city',
    name: 'Tashkent City IBC',
    shortLabel: 'Shayxontohur',
    district: 'Shayxontohur tumani',
    image: '/images/sat-shayxontohur.jpg',
    lat: 41.3155,
    lon: 69.2485,
    x: 52,
    y: 58,
    score: 92.4,
    status: 'Yuqori salohiyat',
    dailyTraffic: '19,400',
    monthlyRev: '$24k – $33k',
    payback: '9.4 oy',
    huffShare: 61,
    nearestMetro: 'Paxtakor · 260m',
    rentRange: '$30–$42/m²',
    transit: 94,
    anchors: 96,
    competition: 44,
    residential: 88,
    verdict: 'Flagship kafe, zamonaviy retail va biznes xizmatlari uchun poytaxtdagi eng yuqori oqimli klaster.',
  },
  {
    id: 'novza',
    name: 'Novza & Bunyodkor',
    shortLabel: 'Chilonzor',
    district: 'Chilonzor tumani',
    image: '/images/sat-chilonzor.jpg',
    lat: 41.2895,
    lon: 69.2220,
    x: 54,
    y: 38,
    score: 86.4,
    status: 'Yuqori salohiyat',
    dailyTraffic: '17,200',
    monthlyRev: '$18k – $25k',
    payback: '8.8 oy',
    huffShare: 65,
    nearestMetro: 'Novza · 160m',
    rentRange: '$19–$28/m²',
    transit: 95,
    anchors: 82,
    competition: 45,
    residential: 96,
    verdict: 'Zich turar-joy massivi va mo‘tadil ijara narxi hisobiga eng tez o‘zini oqlaydigan hududlardan biri.',
  },
  {
    id: 'bodomzor',
    name: 'Bodomzor & Minor',
    shortLabel: 'Yunusobod',
    district: 'Yunusobod tumani',
    image: '/images/sat-yunusobod.jpg',
    lat: 41.3315,
    lon: 69.2855,
    x: 34,
    y: 52,
    score: 87.9,
    status: 'Yuqori salohiyat',
    dailyTraffic: '15,800',
    monthlyRev: '$20k – $27k',
    payback: '9.9 oy',
    huffShare: 59,
    nearestMetro: 'Bodomzor · 190m',
    rentRange: '$24–$34/m²',
    transit: 91,
    anchors: 88,
    competition: 42,
    residential: 89,
    verdict: 'Park, biznes markazlar va zich mahalla kesishmasi — oilaviy kafe, dorixona va o‘quv markazlari uchun barqaror oqim.',
  },
  {
    id: 'ulugbek',
    name: 'Buyuk Ipak Yo‘li',
    shortLabel: 'M. Ulug‘bek',
    district: 'Mirzo Ulug‘bek tumani',
    image: '/images/sat-ulugbek.jpg',
    lat: 41.3248,
    lon: 69.3280,
    x: 47,
    y: 62,
    score: 85.1,
    status: 'Yuqori salohiyat',
    dailyTraffic: '18,100',
    monthlyRev: '$19k – $26k',
    payback: '9.2 oy',
    huffShare: 63,
    nearestMetro: 'Buyuk Ipak Yo‘li · 120m',
    rentRange: '$21–$31/m²',
    transit: 96,
    anchors: 84,
    competition: 51,
    residential: 93,
    verdict: 'Sharqiy transport tuguni: kun bo‘yi uzluksiz piyoda oqimi, minimarket va tezkor xizmatlar uchun qulay.',
  },
];

// Natural pin layout spread organically across the viewport frame
const PIN_POSITIONS: Record<string, { x: number; y: number }> = {
  oybek: { x: 42, y: 48 },
  'tashkent-city': { x: 24, y: 31 },
  novza: { x: 23, y: 72 },
  bodomzor: { x: 74, y: 28 },
  ulugbek: { x: 73, y: 71 },
};

export const InteractiveProductShowcase: React.FC = () => {
  // Start on a natural random Tashkent district each session
  const [activeId, setActiveId] = useState<string>(() => {
    const idx = Math.floor(Math.random() * SHOWCASE_HUBS.length);
    return SHOWCASE_HUBS[idx].id;
  });
  const { setSelectedCoords, setCurrentView } = useAnalyticsStore();

  const active = SHOWCASE_HUBS.find((h) => h.id === activeId) || SHOWCASE_HUBS[0];

  const handleOpenHub = () => {
    setSelectedCoords({ latitude: active.lat, longitude: active.lon });
    setCurrentView('app');
  };

  return (
    <div className="w-full max-w-6xl mx-auto mt-12 sm:mt-14">
      {/* Studio Browser / App Window Frame */}
      <div className="rounded-[24px] sm:rounded-[28px] bg-[#F5F6F5] dark:bg-[#101214] border border-black/[0.1] dark:border-white/[0.09] shadow-[0_28px_80px_-24px_rgba(17,19,18,0.16)] dark:shadow-[0_36px_100px_-20px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Minimal Studio Top Chrome */}
        <div className="h-11 px-4 sm:px-5 border-b border-black/[0.07] dark:border-white/[0.07] bg-[#EAECE9] dark:bg-[#141619] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/15" />
            <span className="ml-2 text-[11px] font-mono text-[#5E6561] dark:text-[#8E9399] hidden sm:inline">
              makonsense.uz/app · Toshkent H3 Spatial Engine
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-mono text-[#525855] dark:text-[#A1A1AA] font-medium">
              Jonli interaktiv namuna
            </span>
          </div>
        </div>

        {/* Split Spatial Studio Preview: Real District Satellite Imagery (Left) + Monochrome Inspector (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.42fr_1fr] min-h-[440px] sm:min-h-[480px]">
          {/* LEFT: Authentic Esri World Imagery Satellite Canvas (Crossfades per District) */}
          <div className="relative bg-[#141617] overflow-hidden min-h-[320px] sm:min-h-[380px] lg:min-h-full border-b lg:border-b-0 lg:border-r border-black/[0.08] dark:border-white/[0.08]">
            {SHOWCASE_HUBS.map((hub) => {
              const isActiveImg = hub.id === active.id;
              return (
                <img
                  key={hub.id}
                  src={hub.image}
                  alt={`${hub.name} — real sputnik tasviri`}
                  className={`absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-all duration-700 ease-out brightness-[0.84] contrast-[1.06] saturate-[0.68] dark:brightness-[0.42] dark:contrast-[1.16] dark:saturate-[0.24] ${
                    isActiveImg ? 'opacity-100 scale-[1.03]' : 'opacity-0 scale-100'
                  }`}
                />
              );
            })}

            {/* Balanced Atmospheric Vignette so UI Overlays Stay Effortlessly Legible */}
            <div
              className="absolute inset-0 pointer-events-none dark:hidden"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 48%, rgba(16,18,18,0.06) 35%, rgba(16,18,18,0.36) 100%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none hidden dark:block"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 48%, rgba(10,11,12,0.14) 25%, rgba(10,11,12,0.68) 100%)',
              }}
            />

            {/* Interactive Architectural Spatial Markers (Unified Floating Callout + Precision Ground Scope) */}
            {SHOWCASE_HUBS.map((hub) => {
              const isSelected = hub.id === active.id;
              const pos = PIN_POSITIONS[hub.id] || { x: hub.x, y: hub.y };

              if (isSelected) {
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => setActiveId(hub.id)}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    aria-label={`${hub.name} — ${hub.score.toFixed(1)} ball`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer focus:outline-none active:scale-[0.97] transition-transform duration-150 ease-out"
                  >
                    {/* Wide, Barely-Perceptible General Solid Wave Field */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[236px] h-[236px]"
                    >
                      <span className="spatial-wave-solid" />
                      <span className="spatial-wave-solid spatial-wave-solid--delay-1" />
                      <span className="spatial-wave-core w-11 h-11" />
                    </span>

                    {/* Exact Ground Contact Shadow + Precision Sculpted Location Pin Anchored at (x, y) */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-1.5 rounded-full bg-black/75 blur-[1.5px]"
                    />

                    {/* Unified Floating Callout + Precision Ground Location Pin */}
                    <span className="pointer-events-none absolute left-1/2 bottom-1/2 -translate-x-1/2 flex flex-col items-center">
                      <span key={active.id} className="spatial-pin-enter flex flex-col items-center">
                      {/* Concentric Callout Card: outer 13px = inner 8px + 5px padding */}
                      <span className="pointer-events-auto flex items-center gap-2.5 p-[5px] pr-3 rounded-[13px] bg-[#121417]/95 dark:bg-[#F5F6F5] text-white dark:text-[#0A0B0C] backdrop-blur-xl shadow-[0_2px_6px_rgba(0,0,0,0.45),0_16px_36px_-6px_rgba(0,0,0,0.75),0_0_0_1px_rgba(255,255,255,0.16)] dark:shadow-[0_2px_6px_rgba(0,0,0,0.35),0_16px_36px_-6px_rgba(0,0,0,0.65),0_0_0_1px_rgba(0,0,0,0.08)] transition-transform duration-200 ease-out group-hover:-translate-y-0.5">
                        {/* Concentric Inner Tabular Score Tile */}
                        <span className="h-7 px-2 rounded-[8px] bg-[#0E9F6E] text-white font-mono tabular-nums text-[11.5px] font-bold flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]">
                          {hub.score.toFixed(1)}
                        </span>

                        {/* Optical 2-Line Spatial Label */}
                        <span className="flex flex-col text-left leading-none">
                          <span className="text-[11.5px] font-semibold tracking-[-0.015em] whitespace-nowrap">
                            {hub.shortLabel}
                          </span>
                          <span className="mt-1 text-[9.5px] text-white/60 dark:text-[#525855] font-mono whitespace-nowrap">
                            {hub.nearestMetro}
                          </span>
                        </span>
                      </span>

                      {/* Subtle 6px Hairline Bridge to Ground Pin */}
                      <span className="w-px h-2 bg-gradient-to-b from-white/75 to-white/25 dark:from-[#F5F6F5] dark:to-white/30" />

                      {/* Sleek Miniature Precision Location Pin (Tip Lands Dead-Center on Ground Coordinate) */}
                      <svg
                        width="22"
                        height="27"
                        viewBox="0 0 22 27"
                        fill="none"
                        className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.7)]"
                        aria-hidden="true"
                      >
                        <path
                          d="M11 1C5.477 1 1 5.477 1 11C1 17.6 9.15 24.45 10.52 25.56C10.8 25.79 11.2 25.79 11.48 25.56C12.85 24.45 21 17.6 21 11C21 5.477 16.523 1 11 1Z"
                          className="fill-[#121417] dark:fill-[#F5F6F5] stroke-white/40 dark:stroke-black/20"
                          strokeWidth="1.2"
                        />
                        <circle cx="11" cy="10.8" r="3.4" fill="#0E9F6E" />
                      </svg>
                      </span>
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setActiveId(hub.id)}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 group cursor-pointer focus:outline-none active:scale-[0.96] transition-transform duration-150 ease-out"
                >
                  {/* Vertical Lockup: Label on Top, Location Pin Directly Underneath Anchored to Coordinate */}
                  <span className="pointer-events-none absolute left-1/2 bottom-1/2 -translate-x-1/2 flex flex-col items-center">
                    <span className="pointer-events-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[7px] bg-[#0F1113]/78 text-white/90 backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.45),0_0_0_1px_rgba(255,255,255,0.12)] group-hover:bg-[#121417] group-hover:text-white transition-[background-color,color] duration-150 ease-out text-[10.5px] font-medium whitespace-nowrap">
                      <span>{hub.shortLabel}</span>
                      <span className="font-mono tabular-nums text-[9.5px] text-white/55">
                        {hub.score.toFixed(1)}
                      </span>
                    </span>
                    <MapPin
                      className="mt-1 w-3.5 h-3.5 text-white/80 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] group-hover:text-[#34D399] group-hover:-translate-y-0.5 transition-[transform,color] duration-150 ease-out shrink-0"
                      strokeWidth={2}
                    />
                  </span>
                </button>
              );
            })}

            {/* Bottom Legend & Satellite Telemetry Chips */}
            <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#111312]/78 backdrop-blur-md border border-white/15 text-[11px] text-white/90">
                <Layers className="w-3.5 h-3.5 text-white/70" />
                <span>Sputnik · H3 Res 9 · Hududni tanlang</span>
              </div>
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111312]/78 backdrop-blur-md border border-white/15 font-mono text-[10px] tabular-nums text-white/80">
                {active.lat.toFixed(4)}°N, {active.lon.toFixed(4)}°E
              </div>
            </div>
          </div>

          {/* RIGHT: Crisp Monochrome Telemetry Inspector Preview */}
          <div className="p-5 sm:p-6 flex flex-col justify-between bg-[#F6F7F6] dark:bg-[#101214] text-left">
            <div className="space-y-5">
              {/* Location Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-black/[0.07] dark:border-white/[0.07]">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#666D69] dark:text-[#8E9399]">
                    <MapPin className="w-3.5 h-3.5 text-[#737A76] dark:text-[#71717A] shrink-0" />
                    <span className="truncate">{active.district}</span>
                  </div>
                  <h3 className="text-lg font-bold tracking-tight text-[#111312] dark:text-[#FAFAFA] mt-0.5 truncate">
                    {active.name}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#0E9F6E]/10 text-[#057A55] dark:text-[#34D399] border border-[#0E9F6E]/20 text-[11px] font-semibold whitespace-nowrap shrink-0">
                  {active.status}
                </span>
              </div>

              {/* Hero MakonScore + Monthly Revenue */}
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="text-[11px] text-[#666D69] dark:text-[#8E9399]">MakonScore™</div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-4xl font-extrabold font-mono tabular-nums tracking-tight text-[#111312] dark:text-[#FAFAFA]">
                      {active.score.toFixed(1)}
                    </span>
                    <span className="text-xs font-mono text-[#737A76] dark:text-[#71717A]">/ 100</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#666D69] dark:text-[#8E9399]">Oylik tushum prognozi</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#111312] dark:text-[#FAFAFA] mt-0.5">
                    {active.monthlyRev}
                  </div>
                </div>
              </div>

              {/* 3-Column Flat Divider Strip (Monochrome Icons) */}
              <div className="grid grid-cols-3 divide-x divide-black/[0.08] dark:divide-white/[0.08] py-3 border-y border-black/[0.07] dark:border-white/[0.07]">
                <div className="pr-3">
                  <div className="text-[10px] text-[#666D69] dark:text-[#8E9399] flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#737A76] dark:text-[#71717A]" />
                    <span>Kunlik oqim</span>
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#111312] dark:text-[#FAFAFA] mt-0.5">
                    {active.dailyTraffic}
                  </div>
                </div>
                <div className="px-3">
                  <div className="text-[10px] text-[#666D69] dark:text-[#8E9399] flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-[#737A76] dark:text-[#71717A]" />
                    <span>Bozor ulushi</span>
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#111312] dark:text-[#FAFAFA] mt-0.5">
                    ~{active.huffShare}%
                  </div>
                </div>
                <div className="pl-3">
                  <div className="text-[10px] text-[#666D69] dark:text-[#8E9399] flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#737A76] dark:text-[#71717A]" />
                    <span>Qoplash</span>
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#111312] dark:text-[#FAFAFA] mt-0.5">
                    {active.payback}
                  </div>
                </div>
              </div>

              {/* 4 Compact Factor Bars (Restrained Monochrome + Surgical Emerald Lead) */}
              <div className="space-y-2.5">
                {[
                  { label: 'Tranzit (Metro & Avtobus)', value: active.transit, barClass: 'bg-[#0E9F6E]' },
                  { label: 'Tortish markazlari (Anchors)', value: active.anchors, barClass: 'bg-[#18181B] dark:bg-[#F4F4F5]' },
                  { label: 'Turar-joy va aholi zichligi', value: active.residential, barClass: 'bg-[#18181B]/65 dark:bg-[#F4F4F5]/65' },
                  { label: 'Raqobat bosimi', value: active.competition, barClass: 'bg-[#18181B]/35 dark:bg-[#F4F4F5]/35' },
                ].map((f) => (
                  <div key={f.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#5C635F] dark:text-[#A1A1AA]">{f.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#111312] dark:text-[#FAFAFA]">
                        {f.value}
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-black/[0.07] dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${f.barClass} transition-all duration-400`}
                        style={{ width: `${f.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Quiet Strategist Note */}
              <div className="flex items-start gap-2 text-xs text-[#555C58] dark:text-[#A1A1AA] leading-relaxed">
                <Sparkles className="w-3.5 h-3.5 text-[#737A76] dark:text-[#71717A] shrink-0 mt-0.5" />
                <span>{active.verdict}</span>
              </div>
            </div>

            {/* Bottom Context & CTA */}
            <div className="mt-5 pt-4 border-t border-black/[0.07] dark:border-white/[0.07] flex items-center justify-between gap-3">
              <div className="text-[11px] text-[#666D69] dark:text-[#8E9399] flex items-center gap-1.5 truncate">
                <Train className="w-3.5 h-3.5 text-[#737A76] dark:text-[#71717A] shrink-0" />
                <span className="truncate">{active.nearestMetro} · {active.rentRange}</span>
              </div>
              <button
                type="button"
                onClick={handleOpenHub}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 cursor-pointer press-scale"
              >
                <span>Xaritada ochish</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InteractiveProductShowcase;
