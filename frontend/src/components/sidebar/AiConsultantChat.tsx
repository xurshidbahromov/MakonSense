import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Send, Bot, User, Loader2, ShieldCheck, RotateCcw } from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { apiRequest } from '../../utils/apiClient';
import {
  calculateHuffMarketShare,
  recommendOptimalBusinessFormat,
  simulateUnitEconomics,
} from '../../utils/spatialIntelligenceModels';
import { computeDataConfidenceAndBenchmark } from '../../utils/uzbekistanMarketData';
import { getCategoryLabelUz } from '../../utils/categoryLabels';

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

const DEFAULT_PROMPTS = [
  "Shu joyda qanday format va menyu eng ko'p foyda beradi?",
  'Ijara egasi bilan qancha narxga savdolashishim kerak?',
  'Yaqin raqobatchilarni qanday yengish mumkin?',
  'Birinchi 90 kunlik ochilish va marketing rejasi',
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

export const AiConsultantChat: React.FC = () => {
  const { inspection, category, selectedCoords } = useAnalyticsStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [followups, setFollowups] = useState<string[]>(DEFAULT_PROMPTS);
  const [activeMode, setActiveMode] = useState<string>('MakonAI');
  const bottomRef = useRef<HTMLDivElement>(null);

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
        makonScore: inspection.makon_score,
      }),
    [inspection]
  );

  // Reset conversation neatly when user switches coordinates or business category
  useEffect(() => {
    setMessages([]);
    setFollowups(DEFAULT_PROMPTS);
  }, [locationKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  const askQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    const locationContext = {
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
      competitors: (inspection.context.competitors || []).slice(0, 6),
      anchors: (inspection.context.major_anchors || []).slice(0, 5),
    };

    try {
      const res = await apiRequest<AiConsultApiResponse>('/api/v1/ai/consult', {
        method: 'POST',
        body: {
          question,
          location_context: locationContext,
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
      // Offline resilient fallback grounded in current point metrics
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

  return (
    <div className="space-y-3">
      {/* Context & Data Confidence Banner */}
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
              className="px-2 py-0.5 rounded-full bg-[#0E9F6E]/[0.12] text-[#0E9F6E] border border-[#0E9F6E]/25 font-mono text-[9px] font-bold flex items-center gap-1"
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

        {/* Calibrated District Rent Negotiation Tip */}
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

      {/* Chat Messages Area */}
      {messages.length > 0 && (
        <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1 select-text">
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
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="font-mono">MakonAI tahlil qilmoqda...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Quick Founder Prompts */}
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

      {/* Chat Input Form */}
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
    </div>
  );
};

export default AiConsultantChat;
