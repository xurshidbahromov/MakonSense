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
  district: string;
  lat: number;
  lon: number;
  x: number; // SVG %
  y: number; // SVG %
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
    id: 'tashkent-city',
    name: 'Tashkent City IBC',
    district: 'Shayxontohur tumani',
    lat: 41.3145,
    lon: 69.2485,
    x: 37,
    y: 44,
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
    verdict: 'Flagship kafe, premium retail va ofis xizmatlari uchun Toshkentdagi eng yuqori oqimli klaster.',
  },
  {
    id: 'amir-temur',
    name: 'Amir Temur Xiyoboni',
    district: 'Yunusobod / Mirobod',
    lat: 41.3120,
    lon: 69.2800,
    x: 59,
    y: 47,
    score: 89.6,
    status: 'Yuqori salohiyat',
    dailyTraffic: '17,800',
    monthlyRev: '$21k – $29k',
    payback: '10.2 oy',
    huffShare: 57,
    nearestMetro: 'Amir Temur · 95m',
    rentRange: '$28–$39/m²',
    transit: 97,
    anchors: 89,
    competition: 52,
    residential: 82,
    verdict: 'Ikki metro liniyasi kesishmasi: ertalabki takeaway qahva va tezkor xizmatlar uchun maksimal konversiya.',
  },
  {
    id: 'oybek',
    name: 'Oybek & Mirabad Ave',
    district: 'Mirobod tumani',
    lat: 41.2981,
    lon: 69.2783,
    x: 62,
    y: 66,
    score: 87.8,
    status: 'Yuqori salohiyat',
    dailyTraffic: '15,200',
    monthlyRev: '$22k – $30k',
    payback: '10.8 oy',
    huffShare: 54,
    nearestMetro: 'Oybek · 140m',
    rentRange: '$30–$46/m²',
    transit: 91,
    anchors: 85,
    competition: 49,
    residential: 91,
    verdict: 'Eng yuqori xarid qobiliyati (94/100) — o‘rtacha chek yuqori bo‘lgan HoReCa va butiklar uchun ideal.',
  },
  {
    id: 'chorsu',
    name: 'Chorsu & Eski Shahar',
    district: 'Olmazor / Shayxontohur',
    lat: 41.3271,
    lon: 69.2346,
    x: 26,
    y: 30,
    score: 86.2,
    status: 'Yuqori salohiyat',
    dailyTraffic: '21,600',
    monthlyRev: '$19k – $26k',
    payback: '8.9 oy',
    huffShare: 64,
    nearestMetro: 'Chorsu · 110m',
    rentRange: '$22–$32/m²',
    transit: 98,
    anchors: 93,
    competition: 58,
    residential: 84,
    verdict: 'Maksimal ommaviy piyoda oqimi — dorixona, supermarket va tez aylanmali chakana savdo uchun kuchli.',
  },
  {
    id: 'chilonzor',
    name: 'Chilonzor 9-Mavze',
    district: 'Chilonzor tumani',
    lat: 41.2728,
    lon: 69.2062,
    x: 22,
    y: 74,
    score: 82.5,
    status: 'Yuqori salohiyat',
    dailyTraffic: '16,100',
    monthlyRev: '$17k – $23k',
    payback: '9.1 oy',
    huffShare: 66,
    nearestMetro: 'Chilonzor · 180m',
    rentRange: '$18–$27/m²',
    transit: 92,
    anchors: 80,
    competition: 46,
    residential: 95,
    verdict: 'Zich turar-joy massivi va mo‘tadil ijara narxi hisobiga eng tez o‘zini oqlaydigan hududlardan biri.',
  },
];

export const InteractiveProductShowcase: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('amir-temur');
  const { setSelectedCoords, setCurrentView } = useAnalyticsStore();

  const active = SHOWCASE_HUBS.find((h) => h.id === activeId) || SHOWCASE_HUBS[1];

  const handleOpenHub = () => {
    setSelectedCoords({ latitude: active.lat, longitude: active.lon });
    setCurrentView('app');
  };

  return (
    <div className="w-full max-w-6xl mx-auto mt-12 sm:mt-14">
      {/* Studio Browser / App Window Frame */}
      <div className="rounded-[24px] sm:rounded-[28px] bg-white dark:bg-[#111315] border border-black/[0.09] dark:border-white/[0.1] shadow-[0_32px_90px_-24px_rgba(17,19,18,0.16)] dark:shadow-[0_36px_100px_-20px_rgba(0,0,0,0.7)] overflow-hidden">
        {/* Minimal Studio Top Chrome */}
        <div className="h-11 px-4 sm:px-5 border-b border-black/[0.06] dark:border-white/[0.07] bg-[#FAFAFA] dark:bg-[#15181B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/15" />
            <span className="ml-2 text-[11px] font-mono text-[#6B726E] dark:text-[#8E9692] hidden sm:inline">
              makonsense.uz/app · Toshkent H3 Spatial Engine
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#0E9F6E] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0E9F6E] animate-pulse" />
              <span>Jonli interaktiv namuna</span>
            </span>
          </div>
        </div>

        {/* Split Spatial Studio Preview: Interactive Vector Map (Left) + Crisp Inspector (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.38fr_1fr] min-h-[430px] sm:min-h-[470px]">
          {/* LEFT: Clean Architectural Spatial Map Canvas */}
          <div className="relative bg-[#F4F6F5] dark:bg-[#0C0E10] overflow-hidden min-h-[300px] sm:min-h-[360px] lg:min-h-full border-b lg:border-b-0 lg:border-r border-black/[0.06] dark:border-white/[0.07]">
            {/* Subtle Architectural Coordinate Grid + Stylized Urban Road Corridors */}
            <svg
              viewBox="0 0 800 500"
              className="absolute inset-0 w-full h-full object-cover select-none"
              aria-hidden="true"
            >
              <defs>
                <pattern id="spatial-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.6"
                    className="text-black/[0.05] dark:text-white/[0.05]"
                  />
                </pattern>
                <radialGradient id="active-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#0E9F6E" stopOpacity="0.28" />
                  <stop offset="65%" stopColor="#0E9F6E" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#0E9F6E" stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect width="800" height="500" fill="url(#spatial-grid)" />

              {/* Major Tashkent Arterials & Metro Lines (Subtle Architectural Strokes) */}
              <g
                fill="none"
                stroke="currentColor"
                className="text-black/[0.09] dark:text-white/[0.09]"
                strokeLinecap="round"
              >
                {/* Ring road curve */}
                <path d="M 80 390 Q 210 80 510 95 T 740 360 Q 520 470 150 420 Z" strokeWidth="1.4" strokeDasharray="4 6" />
                {/* Chilonzor Metro Line */}
                <path d="M 140 410 L 296 220 L 472 235 L 690 150" strokeWidth="2.2" className="text-[#0E9F6E]/30" />
                {/* Uzbekistan Metro Line */}
                <path d="M 170 110 L 296 220 L 496 330 L 660 390" strokeWidth="2" className="text-indigo-500/25" />
                {/* Yunusobod Line */}
                <path d="M 465 55 L 472 235 L 496 330" strokeWidth="2" className="text-emerald-600/25" />
                {/* Secondary street vectors */}
                <path d="M 90 250 L 720 250" strokeWidth="0.9" />
                <path d="M 380 40 L 380 465" strokeWidth="0.9" />
                <path d="M 210 150 L 620 340" strokeWidth="0.9" />
              </g>

              {/* Soft Emerald Catchment Isochrone around active hub */}
              <circle
                cx={(active.x / 100) * 800}
                cy={(active.y / 100) * 500}
                r="118"
                fill="url(#active-glow)"
                style={{ transition: 'cx 380ms cubic-bezier(0.22,1,0.36,1), cy 380ms cubic-bezier(0.22,1,0.36,1)' }}
              />
              <circle
                cx={(active.x / 100) * 800}
                cy={(active.y / 100) * 500}
                r="66"
                fill="none"
                stroke="#0E9F6E"
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                style={{ transition: 'cx 380ms cubic-bezier(0.22,1,0.36,1), cy 380ms cubic-bezier(0.22,1,0.36,1)' }}
              />

              {/* Subtle H3 Hex Cluster Polygons around active point */}
              {[-1, 0, 1].map((q) =>
                [-1, 0, 1].map((r) => {
                  if (Math.abs(q + r) > 1) return null;
                  const cx = (active.x / 100) * 800 + (q + r / 2) * 44;
                  const cy = (active.y / 100) * 500 + r * 38;
                  const pts = Array.from({ length: 6 }, (_, i) => {
                    const ang = ((60 * i + 30) * Math.PI) / 180;
                    return `${(cx + 22 * Math.cos(ang)).toFixed(1)},${(cy + 22 * Math.sin(ang)).toFixed(1)}`;
                  }).join(' ');
                  const isCenter = q === 0 && r === 0;
                  return (
                    <polygon
                      key={`${q}-${r}`}
                      points={pts}
                      fill="#0E9F6E"
                      fillOpacity={isCenter ? 0.24 : 0.08}
                      stroke="#0E9F6E"
                      strokeOpacity={isCenter ? 0.65 : 0.25}
                      strokeWidth={isCenter ? 1.4 : 0.8}
                      style={{ transition: 'all 350ms cubic-bezier(0.22,1,0.36,1)' }}
                    />
                  );
                })
              )}
            </svg>

            {/* Interactive Clickable Hotspot Pins */}
            {SHOWCASE_HUBS.map((hub) => {
              const isSelected = hub.id === active.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setActiveId(hub.id)}
                  style={{ left: `${hub.x}%`, top: `${hub.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? 'z-20 bg-[#111312] text-white dark:bg-[#F5F7F6] dark:text-[#111312] shadow-lg scale-105 ring-4 ring-[#0E9F6E]/25'
                      : 'z-10 bg-white/90 dark:bg-[#181B1E]/90 text-[#111312] dark:text-[#E5E7EB] border border-black/[0.1] dark:border-white/[0.12] hover:border-[#0E9F6E] hover:scale-105 shadow-sm'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isSelected ? 'bg-[#0E9F6E]' : 'bg-[#0E9F6E]/70'
                    }`}
                  />
                  <span className="whitespace-nowrap">{hub.name.split(' ')[0]}</span>
                  <span
                    className={`font-mono tabular-nums text-[10px] font-bold ${
                      isSelected
                        ? 'text-[#10B981] dark:text-[#057A55]'
                        : 'text-[#0E9F6E]'
                    }`}
                  >
                    {hub.score.toFixed(1)}
                  </span>
                </button>
              );
            })}

            {/* Bottom-Left Quiet Legend Tag */}
            <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/85 dark:bg-[#14171A]/85 backdrop-blur-md border border-black/[0.07] dark:border-white/[0.08] text-[11px] text-[#5C635F] dark:text-[#9CA3AF]">
                <Layers className="w-3.5 h-3.5 text-[#0E9F6E]" />
                <span>H3 Geksagonal tahlil · Hududni tanlab ko‘ring</span>
              </div>
              <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 dark:bg-[#14171A]/85 backdrop-blur-md border border-black/[0.07] dark:border-white/[0.08] font-mono text-[10px] tabular-nums text-[#5C635F] dark:text-[#9CA3AF]">
                {active.lat.toFixed(4)}°N, {active.lon.toFixed(4)}°E
              </div>
            </div>
          </div>

          {/* RIGHT: Crisp Swiss / Linear Telemetry Inspector Preview */}
          <div className="p-5 sm:p-6 flex flex-col justify-between bg-white dark:bg-[#111315] text-left">
            <div className="space-y-5">
              {/* Location Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.07]">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#6B726E] dark:text-[#8E9692]">
                    <MapPin className="w-3.5 h-3.5 text-[#0E9F6E] shrink-0" />
                    <span className="truncate">{active.district}</span>
                  </div>
                  <h3 className="text-lg font-bold tracking-tight text-[#111312] dark:text-[#F5F7F6] mt-0.5 truncate">
                    {active.name}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#0E9F6E]/10 text-[#0E9F6E] text-[11px] font-semibold whitespace-nowrap shrink-0">
                  {active.status}
                </span>
              </div>

              {/* Hero MakonScore + 3 Flat Hairline KPIs */}
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="text-[11px] text-[#6B726E] dark:text-[#8E9692]">MakonScore™</div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-4xl font-extrabold font-mono tabular-nums tracking-tight text-[#111312] dark:text-[#F5F7F6]">
                      {active.score.toFixed(1)}
                    </span>
                    <span className="text-xs font-mono text-[#6B726E]">/ 100</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#6B726E] dark:text-[#8E9692]">Oylik tushum prognozi</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#0E9F6E] mt-0.5">
                    {active.monthlyRev}
                  </div>
                </div>
              </div>

              {/* 3-Column Clean Divider Strip (No Nested Boxes) */}
              <div className="grid grid-cols-3 divide-x divide-black/[0.07] dark:divide-white/[0.08] py-3 border-y border-black/[0.06] dark:border-white/[0.07]">
                <div className="pr-3">
                  <div className="text-[10px] text-[#6B726E] dark:text-[#8E9692] flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#0E9F6E]" />
                    <span>Kunlik oqim</span>
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#111312] dark:text-[#F5F7F6] mt-0.5">
                    {active.dailyTraffic}
                  </div>
                </div>
                <div className="px-3">
                  <div className="text-[10px] text-[#6B726E] dark:text-[#8E9692] flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-[#0E9F6E]" />
                    <span>Bozor ulushi</span>
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#111312] dark:text-[#F5F7F6] mt-0.5">
                    ~{active.huffShare}%
                  </div>
                </div>
                <div className="pl-3">
                  <div className="text-[10px] text-[#6B726E] dark:text-[#8E9692] flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#0E9F6E]" />
                    <span>Qoplash</span>
                  </div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#111312] dark:text-[#F5F7F6] mt-0.5">
                    {active.payback}
                  </div>
                </div>
              </div>

              {/* 4 Compact Factor Bars */}
              <div className="space-y-2.5">
                {[
                  { label: 'Tranzit (Metro & Avtobus)', value: active.transit, color: 'bg-[#0E9F6E]' },
                  { label: 'Tortish markazlari (Anchors)', value: active.anchors, color: 'bg-indigo-500' },
                  { label: 'Turar-joy va aholi zichligi', value: active.residential, color: 'bg-[#111312] dark:bg-white' },
                  { label: 'Raqobat bosimi', value: active.competition, color: 'bg-amber-500' },
                ].map((f) => (
                  <div key={f.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#5C635F] dark:text-[#9CA3AF]">{f.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#111312] dark:text-[#F5F7F6]">
                        {f.value}
                      </span>
                    </div>
                    <div className="w-full h-1 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${f.color} transition-all duration-400`}
                        style={{ width: `${f.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Quiet Strategist Note */}
              <div className="flex items-start gap-2 text-xs text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">
                <Sparkles className="w-3.5 h-3.5 text-[#0E9F6E] shrink-0 mt-0.5" />
                <span>{active.verdict}</span>
              </div>
            </div>

            {/* Bottom Context & CTA */}
            <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-3">
              <div className="text-[11px] text-[#6B726E] dark:text-[#8E9692] flex items-center gap-1.5 truncate">
                <Train className="w-3.5 h-3.5 text-[#0E9F6E] shrink-0" />
                <span className="truncate">{active.nearestMetro} · {active.rentRange}</span>
              </div>
              <button
                type="button"
                onClick={handleOpenHub}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111312] dark:bg-[#F5F7F6] text-white dark:text-[#111312] text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 cursor-pointer press-scale"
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
