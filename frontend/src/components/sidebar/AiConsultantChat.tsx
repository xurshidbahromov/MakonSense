import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  ShieldCheck,
  RotateCcw,
  Compass,
  Camera,
  ArrowUpRight,
  Upload,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { apiRequest } from '../../utils/apiClient';
import {
  calculateHuffMarketShare,
  recommendOptimalBusinessFormat,
  simulateUnitEconomics,
} from '../../utils/spatialIntelligenceModels';
import { computeDataConfidenceAndBenchmark } from '../../utils/uzbekistanMarketData';
import { getCategoryLabelUz } from '../../utils/categoryLabels';
import { scanTopHotspots } from '../../utils/clientSpatialEngine';
import { MakonWaveLoader } from '../ui/MakonLoader';
import { BusinessCategory } from '../../types';

type AiSubMode = 'consult' | 'finder' | 'vision';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  aiMode?: string;
}

interface AiConsultApiResponse {
  answer: string;
  ai_mode: string;
  suggested_followups: string[];
}

interface SpotCandidateItem {
  id: string;
  name: string;
  district: string;
  region: string;
  latitude: number;
  longitude: number;
  category: string;
  score: number;
  estimated_rent_sqm_usd: number;
  monthly_revenue_range: string;
  metro_name?: string | null;
  metro_distance_m?: number | null;
  competitors_level: string;
  reason: string;
}

interface AiSpotFinderResponse {
  summary: string;
  ai_mode: string;
  parsed_filters: string[];
  detected_category: string;
  spots: SpotCandidateItem[];
}

interface AiVisionAuditResponse {
  ai_mode: string;
  vision_active: boolean;
  overall_score: number;
  visibility_score: number;
  signage_score: number;
  parking_access_score: number;
  pedestrian_appeal_score: number;
  verdict: string;
  strengths: string[];
  risks: string[];
  action_items: string[];
}

const DEFAULT_PROMPTS = [
  "Shu joyda qanday format va menyu eng ko'p foyda beradi?",
  'Ijara egasi bilan qancha narxga savdolashishim kerak?',
  'Yaqin raqobatchilarni qanday yengish mumkin?',
  'Birinchi 90 kunlik ochilish va marketing rejasi',
];

const FINDER_PRESETS = [
  'Chilonzor va Yunusobodda metroga 300m ichida dorixona uchun TOP nuqtalar',
  'Mirobod va Mirzo Ulug‘bekda raqobati kam qahvaxona nuqtalari',
  'Arzon ijara ($20 gacha) va zich aholili supermarket joylari',
  'Talabalar gavjum hududda o‘quv markazi uchun eng yaxshi nuqtalar',
];

function renderFormattedReply(text: string): React.ReactNode {
  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="leading-relaxed">
            {parts.map((part, idx) =>
              part.startsWith('**') && part.endsWith('**') ? (
                <strong key={idx} className="font-bold text-[#111111] dark:text-white">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <React.Fragment key={idx}>{part}</React.Fragment>
              )
            )}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Downscales a selected storefront image on an offscreen canvas to max 1024px JPEG
 * so multimodal upload stays fast (~120–240 KB) and crisp.
 */
async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Rasm formati qo‘llab-quvvatlanmaydi'));
      img.onload = () => {
        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const AiConsultantChat: React.FC = () => {
  const {
    inspection,
    category,
    radiusMeters,
    selectedCoords,
    setSelectedCoords,
    setCompareCoords,
    setCategory,
    setActiveSidebarTab,
  } = useAnalyticsStore();

  const [subMode, setSubMode] = useState<AiSubMode>('consult');

  // Mode 1: Strategic Consultant Chat
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [followups, setFollowups] = useState<string[]>(DEFAULT_PROMPTS);
  const [activeMode, setActiveMode] = useState<string>('MakonAI');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Mode 2: Agentic City Finder
  const [finderQuery, setFinderQuery] = useState('');
  const [finderLoading, setFinderLoading] = useState(false);
  const [finderResult, setFinderResult] = useState<AiSpotFinderResponse | null>(null);

  // Mode 3: Storefront Vision Audit
  const [visionImage, setVisionImage] = useState<string | null>(null);
  const [visionNotes, setVisionNotes] = useState('');
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionResult, setVisionResult] = useState<AiVisionAuditResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const locationKey = `${selectedCoords.latitude.toFixed(4)}_${selectedCoords.longitude.toFixed(4)}_${category}`;

  const huff = useMemo(() => calculateHuffMarketShare(inspection), [inspection]);
  const fmt = useMemo(
    () => recommendOptimalBusinessFormat(inspection, category),
    [inspection, category]
  );
  const fin = inspection.context.financials;
  const unitEcon = useMemo(
    () =>
      simulateUnitEconomics(
        inspection,
        category,
        fmt.defaultAreaSqm,
        fin?.avg_check_usd || 5.0,
        fin?.estimated_rent_sqm_usd || 22
      ),
    [inspection, category, fmt.defaultAreaSqm, fin?.avg_check_usd, fin?.estimated_rent_sqm_usd]
  );
  const confidence = useMemo(
    () =>
      computeDataConfidenceAndBenchmark({
        districtName: inspection.context.district_name,
        regionName: inspection.context.region_name,
        isLiveOsm: inspection.context.is_live_osm,
        scannedObjectsCount: inspection.context.scanned_objects_count,
        isochroneSource: inspection.context.isochrone_source,
        makonScore: inspection.makon_score,
      }),
    [inspection]
  );

  // Reset conversation & vision audit neatly when user switches coordinates or business category
  useEffect(() => {
    setMessages([]);
    setFollowups(DEFAULT_PROMPTS);
    setVisionResult(null);
  }, [locationKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  const buildLocationContext = () => ({
    location_label: inspection.context.location_label,
    district_name: inspection.context.district_name,
    business_category: category,
    makon_score: inspection.makon_score,
    status: inspection.status,
    transit_score: inspection.factors.transit_score,
    anchor_score: inspection.factors.anchor_score,
    competition_score: inspection.factors.competition_score,
    residential_score: inspection.factors.residential_density_score,
    huff_market_share_percent: huff.marketSharePercent,
    break_even_daily_customers: unitEcon.breakEvenDailyCustomers,
    daily_foot_traffic: fin?.daily_foot_traffic || 11000,
    monthly_revenue_min_usd: fin?.monthly_revenue_min_usd || 15000,
    monthly_revenue_max_usd: fin?.monthly_revenue_max_usd || 22000,
    estimated_rent_sqm_usd: fin?.estimated_rent_sqm_usd || confidence.benchmark.rentMedianUsd,
    bus_stops_count: inspection.context.bus_stops_count || 0,
    parking_spots_count: inspection.context.parking_spots_count || 0,
    competitors: (inspection.context.competitors || []).slice(0, 6),
    anchors: (inspection.context.major_anchors || []).slice(0, 5),
  });

  const askQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiRequest<AiConsultApiResponse>('/api/v1/ai/consult', {
        method: 'POST',
        body: {
          question,
          location_context: buildLocationContext(),
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        },
        timeoutMs: 12000,
      });

      setActiveMode(res.ai_mode.startsWith('gemini') ? 'Gemini AI Live' : 'MakonAI Engine');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          aiMode: res.ai_mode,
        },
      ]);
      if (Array.isArray(res.suggested_followups) && res.suggested_followups.length > 0) {
        setFollowups(res.suggested_followups);
      }
    } catch {
      const offlineReply =
        `**${inspection.context.location_label || 'Tanlangan nuqta'} (${getCategoryLabelUz(category)}) tahlili:**\n` +
        `• **Tavsiya etilgan format:** ${fmt.formatTitle} (${fmt.recommendedAreaSqm}).\n` +
        `• **Ijara muzokarasi:** Hudud medianasi $${confidence.benchmark.rentFirstLineMinUsd}–$${confidence.benchmark.rentFirstLineMaxUsd}/m². Muzokarani **$${confidence.negotiationTargetRentUsd}/m²** dan boshlang.\n` +
        `• **Bozor ulushi & Zararsizlik:** Huff ulushi ~**${huff.marketSharePercent}%**, zararsizlik nuqtasi kuniga **${unitEcon.breakEvenDailyCustomers} ta xarid**.`;
      setActiveMode('MakonAI Lokal');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: offlineReply,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const runAgenticCitySearch = async (rawQuery: string) => {
    const query = rawQuery.trim();
    if (query.length < 3 || finderLoading) return;
    setFinderQuery(query);
    setFinderLoading(true);

    try {
      const res = await apiRequest<AiSpotFinderResponse>('/api/v1/ai/find-spots', {
        method: 'POST',
        body: {
          query,
          default_category: category,
          radius_meters: radiusMeters,
          limit: 5,
        },
        timeoutMs: 8000,
      });
      setFinderResult(res);
    } catch {
      // Resilient local fallback using clientSpatialEngine hotspots
      const qLower = query.toLowerCase();
      let detectedCat: BusinessCategory = category;
      if (/dorixona|apteka|аптек/.test(qLower)) detectedCat = 'pharmacy';
      else if (/supermarket|minimarket|маркет/.test(qLower)) detectedCat = 'supermarket';
      else if (/o'quv|o‘quv|maktab|школ|ielts/.test(qLower)) detectedCat = 'school';
      else if (/kiyim|do'kon|do‘kon|retail|магази/.test(qLower)) detectedCat = 'retail';
      else if (/kafe|qahva|coffee|кофей|кафе/.test(qLower)) detectedCat = 'cafe';

      const allSpots = scanTopHotspots(detectedCat, radiusMeters);
      const tokens = qLower.split(/[\s,]+/).filter((t) => t.length >= 4);
      const matched = allSpots.filter((s) =>
        tokens.some((tok) => `${s.name} ${s.district} ${s.region}`.toLowerCase().includes(tok))
      );
      const picks = (matched.length > 0 ? matched : allSpots).slice(0, 5);

      setFinderResult({
        summary: `So‘rovingiz bo‘yicha **${picks.length} ta** eng kuchli nomzod topildi (lokal fazoviy indeks).`,
        ai_mode: 'makonai-local-agent',
        parsed_filters: [`Soha: ${getCategoryLabelUz(detectedCat)}`, `Radius: ${radiusMeters}m`],
        detected_category: detectedCat,
        spots: picks.map((p) => ({
          id: p.id,
          name: p.name,
          district: p.district,
          region: p.region,
          latitude: p.coordinates.latitude,
          longitude: p.coordinates.longitude,
          category: detectedCat,
          score: p.score,
          estimated_rent_sqm_usd: 22,
          monthly_revenue_range: p.monthlyRevenueRange,
          metro_name: p.nearestMetroName,
          metro_distance_m: null,
          competitors_level: p.competitorsCount <= 1 ? 'Past' : 'O‘rtacha',
          reason: p.highlightReason,
        })),
      });
    } finally {
      setFinderLoading(false);
    }
  };

  const handleSelectPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setVisionImage(dataUrl);
      setVisionResult(null);
    } catch {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const runVisionAudit = async () => {
    if (visionLoading) return;
    setVisionLoading(true);
    try {
      const res = await apiRequest<AiVisionAuditResponse>('/api/v1/ai/vision-audit', {
        method: 'POST',
        body: {
          image_base64: visionImage || undefined,
          mime_type: 'image/jpeg',
          notes: visionNotes.trim() || undefined,
          location_context: buildLocationContext(),
        },
        timeoutMs: 18000,
      });
      setVisionResult(res);
    } catch {
      const t = Math.round(inspection.factors.transit_score);
      const a = Math.round(inspection.factors.anchor_score);
      const overall = Math.round((t + a + 66 + 70) / 4);
      setVisionResult({
        ai_mode: 'spatial-visibility-checklist',
        vision_active: false,
        overall_score: overall,
        visibility_score: Math.min(92, Math.max(54, Math.round(t * 0.55 + a * 0.35))),
        signage_score: 70,
        parking_access_score: 62,
        pedestrian_appeal_score: Math.min(94, Math.max(52, Math.round(t * 0.8))),
        verdict:
          'Server bilan aloqa yo‘q — joriy nuqtaning fazoviy ko‘rinuvchanlik chek-listi ko‘rsatildi.',
        strengths: [
          '1-qator ko‘cha fronti va yaqin tranzit oqimi tashqi vitrina konversiyasi uchun mos.',
        ],
        risks: [
          'Daraxt soyasi, qo‘shni bannerlar va parkovka yetishmasligini joyida tekshiring.',
        ],
        action_items: [
          'Ko‘cha oqimiga 90° konsol yorug‘lik peshlavhasi va shaffof vitrina qo‘ying.',
        ],
      });
    } finally {
      setVisionLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Compact 3-Mode Solid Segmented Switch */}
      <div
        className="grid grid-cols-3 p-1 rounded-full bg-black/[0.045] dark:bg-[#141619] border border-black/[0.06] dark:border-white/[0.08] select-none"
        role="tablist"
        aria-label="MakonAI rejimlari"
      >
        {[
          { id: 'consult' as AiSubMode, label: 'Maslahatchi', icon: <Bot className="w-3 h-3" /> },
          { id: 'finder' as AiSubMode, label: 'Shahar AI', icon: <Compass className="w-3 h-3" /> },
          { id: 'vision' as AiSubMode, label: 'Fasad AI', icon: <Camera className="w-3 h-3" /> },
        ].map((tab) => {
          const active = subMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubMode(tab.id)}
              className={`press-scale py-1.5 px-2 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                  : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================ */}
      {/* MODE 1: STRATEGIC CONSULTANT CHAT                                */}
      {/* ================================================================ */}
      {subMode === 'consult' && (
        <>
          <div className="spatial-glass-subcard rounded-2xl p-3 space-y-2 border-l-2 border-l-[#0E9F6E]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1.5 rounded-lg bg-[#0E9F6E]/15 text-[#0E9F6E] shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#111111] dark:text-[#FDFDFD] truncate">
                    MakonAI Strategik Konsultant
                  </div>
                  <div className="text-[10px] text-[#7A807C] dark:text-[#9CA3AF] truncate">
                    {inspection.context.location_label || 'Joriy nuqta'} · {activeMode}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  title={confidence.sourceSummary}
                  className={`px-2 py-0.5 rounded-full font-mono text-[9px] font-bold flex items-center gap-1 border ${
                    confidence.tier === 'high'
                      ? 'bg-[#0E9F6E]/[0.12] text-[#0E9F6E] border-[#0E9F6E]/25'
                      : confidence.tier === 'medium'
                      ? 'bg-amber-500/[0.12] text-amber-700 dark:text-amber-400 border-amber-500/25'
                      : 'bg-rose-500/[0.12] text-rose-600 dark:text-rose-400 border-rose-500/25'
                  }`}
                >
                  <ShieldCheck className="w-2.5 h-2.5" />
                  {confidence.confidencePercent}%
                </span>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setFollowups(DEFAULT_PROMPTS);
                    }}
                    title="Suhbatni yangilash"
                    className="p-1 rounded-md hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#7A807C] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-black/[0.05] dark:border-white/[0.06] text-[#525854] dark:text-[#9CA3AF]">
              <span className="truncate">{confidence.benchmark.label} 1-qator ijara:</span>
              <span className="font-mono tabular-nums font-bold text-[#111111] dark:text-[#FDFDFD] shrink-0 ml-2">
                ${confidence.benchmark.rentFirstLineMinUsd}–${confidence.benchmark.rentFirstLineMaxUsd}/m²
                <span className="text-[#0E9F6E] ml-1.5">
                  (Maqsad: ${confidence.negotiationTargetRentUsd})
                </span>
              </span>
            </div>
          </div>

          {messages.length > 0 && (
            <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1 select-text">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-6 h-6 rounded-lg bg-[#0E9F6E]/15 border border-[#0E9F6E]/30 flex items-center justify-center text-[#0E9F6E] shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div
                    className={`max-w-[88%] rounded-2xl px-3 py-2 text-[11px] ${
                      msg.role === 'user'
                        ? 'bg-[#111111] text-white dark:bg-[#FDFDFD] dark:text-[#111111] font-medium'
                        : 'spatial-glass-subcard text-[#374151] dark:text-[#D1D5DB]'
                    }`}
                  >
                    {msg.role === 'assistant' ? renderFormattedReply(msg.content) : msg.content}
                  </div>
                  {msg.role === 'user' && (
                    <div className="w-6 h-6 rounded-lg bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-[#525854] dark:text-[#D1D5DB] shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-[11px] text-[#0E9F6E] px-2 py-1">
                  <MakonWaveLoader />
                  <span className="font-mono">MakonAI tahlil qilmoqda...</span>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#7A807C] dark:text-[#9CA3AF]">
              Tezkor savollar:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {followups.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => askQuestion(prompt)}
                  className="press-scale text-left px-2.5 py-1.5 rounded-xl bg-white/55 dark:bg-white/[0.05] hover:bg-[#0E9F6E]/[0.12] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0E9F6E]/40 text-[10.5px] font-medium text-[#111111] dark:text-[#E5E7EB] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(input);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Masalan: Kechki smenada qanday mahsulot sotsam foydali?"
              className="flex-1 h-9 px-3 rounded-full bg-white/65 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] focus:border-[#0E9F6E] text-xs text-[#111111] dark:text-[#FDFDFD] placeholder-[#7A807C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || input.trim().length < 2}
              aria-label="Savol yuborish"
              className="press-scale w-9 h-9 rounded-full bg-[#0E9F6E] hover:bg-[#0B875D] disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </>
      )}

      {/* ================================================================ */}
      {/* MODE 2: AGENTIC CITY SPOT FINDER                                 */}
      {/* ================================================================ */}
      {subMode === 'finder' && (
        <div className="space-y-3">
          <div className="spatial-glass-subcard rounded-2xl p-3 space-y-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#0E9F6E]/15 text-[#0E9F6E] shrink-0">
                <Compass className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA]">
                  Shahar bo‘ylab AI Qidiruv Agenti
                </div>
                <div className="text-[10px] text-[#6B726E] dark:text-[#9CA3AF]">
                  Shartlaringizni oddiy tilda yozing — TOP-5 nuqtani xaritaga chiqaramiz
                </div>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAgenticCitySearch(finderQuery);
              }}
              className="flex items-center gap-1.5 pt-1"
            >
              <input
                type="text"
                value={finderQuery}
                onChange={(e) => setFinderQuery(e.target.value)}
                placeholder="Masalan: Chilonzorda metroga 300m, dorixona..."
                className="flex-1 h-9 px-3 rounded-xl bg-white/70 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] focus:border-[#0E9F6E] text-xs text-[#111312] dark:text-[#FAFAFA] placeholder-[#7A807C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={finderLoading || finderQuery.trim().length < 3}
                className="press-scale h-9 px-3.5 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
              >
                {finderLoading ? <MakonWaveLoader /> : 'Topish'}
              </button>
            </form>
          </div>

          {!finderResult && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#7A807C] dark:text-[#9CA3AF]">
                Namuna so‘rovlar:
              </div>
              <div className="space-y-1.5">
                {FINDER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={finderLoading}
                    onClick={() => runAgenticCitySearch(preset)}
                    className="press-scale w-full text-left px-3 py-2 rounded-xl bg-white/55 dark:bg-white/[0.04] hover:bg-[#0E9F6E]/10 border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0E9F6E]/40 text-[11px] text-[#111312] dark:text-[#E5E7EB] transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}

          {finderResult && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1">
                {finderResult.parsed_filters.map((f) => (
                  <span
                    key={f}
                    className="px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[9.5px] font-mono text-[#3F4542] dark:text-[#D4D4D8]"
                  >
                    {f}
                  </span>
                ))}
              </div>

              <div className="text-[11px] text-[#4B524E] dark:text-[#D1D5DB] px-0.5">
                {renderFormattedReply(finderResult.summary)}
              </div>

              <div className="space-y-2">
                {finderResult.spots.map((spot, idx) => (
                  <div
                    key={spot.id}
                    onClick={() => {
                      if (
                        ['cafe', 'pharmacy', 'supermarket', 'school', 'retail'].includes(
                          spot.category
                        )
                      ) {
                        setCategory(spot.category as BusinessCategory);
                      }
                      setSelectedCoords(
                        { latitude: spot.latitude, longitude: spot.longitude },
                        { autoRun: true }
                      );
                    }}
                    className="spatial-glass-subcard hover:border-[#0E9F6E]/45 rounded-2xl p-2.5 cursor-pointer transition-colors space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA] truncate">
                            {spot.name}
                          </div>
                          <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] truncate">
                            {spot.district} · ~${spot.estimated_rent_sqm_usd}/m² · Raqobat:{' '}
                            {spot.competitors_level}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="px-1.5 py-0.5 rounded-md bg-[#0E9F6E]/[0.14] text-[#057A55] dark:text-[#34D399] font-mono tabular-nums text-[11px] font-bold">
                          {spot.score.toFixed(1)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCompareCoords({
                              latitude: spot.latitude,
                              longitude: spot.longitude,
                            });
                            setActiveSidebarTab('compare');
                          }}
                          title="B nuqta sifatida solishtirish"
                          className="press-scale px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] text-[9.5px] font-mono font-semibold cursor-pointer"
                        >
                          A/B
                        </button>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#6B726E]" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] pt-1 border-t border-black/[0.05] dark:border-white/[0.06] text-[#5C635F] dark:text-[#9CA3AF]">
                      <span className="truncate">{spot.reason}</span>
                      <span className="font-mono font-semibold text-[#111312] dark:text-[#FAFAFA] shrink-0 ml-2">
                        {spot.monthly_revenue_range}/oy
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* MODE 3: STOREFRONT / STREET VISION AI AUDIT                      */}
      {/* ================================================================ */}
      {subMode === 'vision' && (
        <div className="space-y-3">
          <div className="spatial-glass-subcard rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#0E9F6E]/15 text-[#0E9F6E] shrink-0">
                <Camera className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA]">
                  Bino fasadi & Ko‘rinuvchanlik Vision AI
                </div>
                <div className="text-[10px] text-[#6B726E] dark:text-[#9CA3AF] truncate">
                  {inspection.context.location_label || 'Joriy nuqta'} · Vitrina, parkovka va kirish auditi
                </div>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleSelectPhoto}
              className="hidden"
            />

            {visionImage ? (
              <div className="relative rounded-xl overflow-hidden border border-black/[0.08] dark:border-white/[0.1]">
                <img
                  src={visionImage}
                  alt="Yuklangan fasad rasmi"
                  className="w-full h-36 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setVisionImage(null);
                    setVisionResult(null);
                  }}
                  aria-label="Rasmni o‘chirish"
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-5 px-3 rounded-xl border border-dashed border-black/15 dark:border-white/15 hover:border-[#0E9F6E]/50 bg-black/[0.02] dark:bg-white/[0.02] flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#0E9F6E]" />
                <span className="text-[11px] font-semibold text-[#111312] dark:text-[#FAFAFA]">
                  Bino fasadi yoki ko‘cha rasmini yuklang
                </span>
                <span className="text-[10px] text-[#6B726E] dark:text-[#8E9399]">
                  JPG / PNG · avtomatik siqiladi (yoki rasmsiz fazoviy chek-list oling)
                </span>
              </button>
            )}

            <input
              type="text"
              value={visionNotes}
              onChange={(e) => setVisionNotes(e.target.value)}
              placeholder="Ixtiyoriy izoh (masalan: burchak bino, 1-qavat, 4 ta zina bor)"
              className="w-full h-8 px-2.5 rounded-xl bg-white/70 dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] focus:border-[#0E9F6E] text-[11px] text-[#111312] dark:text-[#FAFAFA] placeholder-[#7A807C] focus:outline-none"
            />

            <button
              type="button"
              disabled={visionLoading}
              onClick={runVisionAudit}
              className="press-scale w-full h-9 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {visionLoading ? (
                <>
                  <MakonWaveLoader />
                  <span>Vision AI tahlil qilmoqda...</span>
                </>
              ) : (
                <span>
                  {visionImage ? 'Rasmni Vision AI bilan baholash' : 'Fazoviy ko‘rinuvchanlik chek-listi'}
                </span>
              )}
            </button>
          </div>

          {visionResult && (
            <div className="spatial-glass-subcard rounded-2xl p-3 space-y-3 select-text">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#6B726E] dark:text-[#8E9399]">
                    {visionResult.vision_active ? 'Gemini Vision Live' : 'Fazoviy Chek-list Rejimi'}
                  </span>
                  <div className="text-sm font-extrabold font-mono text-[#111312] dark:text-[#FAFAFA]">
                    Fasad indeksi: {visionResult.overall_score}/100
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-mono font-semibold ${
                    visionResult.vision_active
                      ? 'bg-[#0E9F6E]/15 text-[#057A55] dark:text-[#34D399]'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {visionResult.vision_active ? 'Rasm tahlil qilindi' : 'Bazaviy rejim'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono">
                {[
                  { label: 'Ko‘rinuvchanlik', val: visionResult.visibility_score },
                  { label: 'Peshlavha joyi', val: visionResult.signage_score },
                  { label: 'Parkovka qulayligi', val: visionResult.parking_access_score },
                  { label: 'Piyoda jozibasi', val: visionResult.pedestrian_appeal_score },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] px-2.5 py-1.5 flex items-center justify-between"
                  >
                    <span className="font-sans text-[#5C635F] dark:text-[#9CA3AF] truncate">
                      {m.label}
                    </span>
                    <span className="font-bold text-[#111312] dark:text-[#FAFAFA] ml-1">
                      {m.val}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] leading-relaxed text-[#3F4542] dark:text-[#D4D4D8]">
                {visionResult.verdict}
              </p>

              <div className="space-y-1.5 pt-1 border-t border-black/[0.06] dark:border-white/[0.07]">
                {visionResult.strengths.map((s) => (
                  <div key={s} className="flex items-start gap-1.5 text-[10.5px] text-[#3F4542] dark:text-[#D4D4D8]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0E9F6E] shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </div>
                ))}
                {visionResult.risks.map((r) => (
                  <div key={r} className="flex items-start gap-1.5 text-[10.5px] text-[#3F4542] dark:text-[#D4D4D8]">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>

              {visionResult.action_items.length > 0 && (
                <div className="rounded-xl bg-[#0E9F6E]/[0.08] border border-[#0E9F6E]/20 p-2.5 space-y-1">
                  <div className="text-[10px] font-mono font-bold uppercase text-[#057A55] dark:text-[#34D399]">
                    Amaliy tavsiyalar
                  </div>
                  {visionResult.action_items.map((a) => (
                    <div key={a} className="text-[10.5px] text-[#111312] dark:text-[#E5E7EB] leading-snug">
                      • {a}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AiConsultantChat;
