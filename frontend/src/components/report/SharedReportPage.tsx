import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Printer,
  Share2,
  Check,
  DollarSign,
  ShieldCheck,
  Compass,
  Loader2,
  Sun,
  Moon,
} from 'lucide-react';
import { AuditReport, BusinessCategory } from '../../types';
import { apiRequest } from '../../utils/apiClient';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { toggleThemeWithoutSmear, useIsDarkTheme } from '../../utils/themeUtils';

interface SharedReportPageProps {
  reportId: string;
}

export const SharedReportPage: React.FC<SharedReportPageProps> = ({ reportId }) => {
  const { setCurrentView, setWorkspaceMode, setSelectedCoords, setCategory } = useAnalyticsStore();
  const [report, setReport] = useState<AuditReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const isDark = useIsDarkTheme();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    apiRequest<AuditReport>(`/api/v1/reports/${encodeURIComponent(reportId)}`, {
      method: 'GET',
      auth: false,
      timeoutMs: 5000,
    })
      .then((data) => {
        if (active) {
          setReport(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.detail || 'Hisobot topilmadi yoki havola noto‘g‘ri.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reportId]);

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenOnMap = () => {
    if (!report) return;
    const validCategories: BusinessCategory[] = [
      'cafe',
      'pharmacy',
      'supermarket',
      'school',
      'retail',
    ];
    if (validCategories.includes(report.business_category as BusinessCategory)) {
      setCategory(report.business_category as BusinessCategory);
    }
    setSelectedCoords(report.target_location, { autoRun: true });
    setWorkspaceMode('map');
    setCurrentView('app');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 text-[#0E9F6E] animate-spin" />
        <p className="text-sm font-medium text-[#5C635F] dark:text-[#9CA3AF]">
          Audit hisoboti yuklanmoqda ({reportId})...
        </p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] flex flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-500">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold">Hisobot topilmadi</h1>
          <p className="text-sm text-[#7A807C] mt-1 max-w-md">{error}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentView('landing')}
            className="px-4 py-2 rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-xs font-semibold cursor-pointer"
          >
            Bosh sahifaga
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('app')}
            className="px-4 py-2 rounded-full bg-[#0E9F6E] text-white text-xs font-semibold cursor-pointer"
          >
            Xaritani ochish
          </button>
        </div>
      </div>
    );
  }

  const fin = report.context?.financials;
  const scoreColor =
    report.makon_score >= 80
      ? 'text-[#0E9F6E]'
      : report.makon_score >= 55
      ? 'text-amber-500'
      : 'text-rose-500';

  return (
    <div className="min-h-screen bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] py-6 sm:py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top Action Bar (hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => setCurrentView('landing')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F6F7F6] dark:bg-[#141619] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#0E9F6E]" />
            <span>MakonSense</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleThemeWithoutSmear(!isDark)}
              aria-label={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
              title={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
              className="press-scale w-8 h-8 rounded-full bg-[#F6F7F6] dark:bg-[#141619] border border-black/[0.08] dark:border-white/[0.1] text-[#5C635F] dark:text-[#A1A1AA] hover:text-[#111312] dark:hover:text-white flex items-center justify-center cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleOpenOnMap}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0E9F6E]/[0.12] text-[#057A55] dark:text-[#34D399] border border-[#0E9F6E]/30 text-xs font-semibold cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Xaritada ochish</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F6F7F6] dark:bg-[#141619] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0E9F6E]" />
                  <span className="text-[#0E9F6E]">Havola nusxalandi</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#7A807C]" />
                  <span>Ulashish</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111111] dark:bg-[#FDFDFD] text-white dark:text-[#111111] text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#0E9F6E]" />
              <span>PDF / Chop etish</span>
            </button>
          </div>
        </div>

        {/* Main Executive Document Card */}
        <article className="bg-[#F6F7F6] dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.1] rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-black/[0.07] dark:border-white/[0.08]">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#0E9F6E] font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>MakonSense B2B Audit · {report.report_id}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {report.business_name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#7A807C] dark:text-[#9CA3AF] font-mono">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#0E9F6E]" />
                  {report.target_location.latitude.toFixed(5)},{' '}
                  {report.target_location.longitude.toFixed(5)}
                </span>
                <span>•</span>
                <span>{report.generated_at}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-[#F8F9F8] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] rounded-2xl px-4 py-3 shrink-0">
              <div className="text-right">
                <div className="text-[10px] font-mono uppercase text-[#7A807C]">MakonScore</div>
                <div className={`text-3xl font-extrabold font-mono tabular-nums ${scoreColor}`}>
                  {report.makon_score.toFixed(1)}
                </div>
              </div>
              <div className="h-10 w-px bg-black/10 dark:bg-white/10" />
              <div className="text-xs font-bold leading-snug max-w-[140px]">
                <div>{report.status}</div>
                <div className="text-[10px] font-mono font-medium text-[#7A807C] mt-0.5">
                  {report.risk_level}
                </div>
              </div>
            </div>
          </div>

          {/* Executive Summary & Recommendation */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F8F9F8] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.07] p-4 space-y-1.5">
              <h2 className="text-xs font-mono uppercase font-bold text-[#7A807C]">
                Ijroiy Xulosa (Executive Summary)
              </h2>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                {report.executive_summary}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0E9F6E]/[0.07] border border-[#0E9F6E]/25 p-4 space-y-1.5">
              <h2 className="text-xs font-mono uppercase font-bold text-[#0E9F6E]">
                Strategik Format Tavsiyasi
              </h2>
              <p className="text-xs sm:text-[13px] leading-relaxed text-[#111111] dark:text-[#E5E7EB]">
                {report.recommendation}
              </p>
            </div>
          </div>

          {/* 4 Spatial Factor Bars */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Tranzit (T)', val: report.factors.transit_score, accent: 'bg-[#0E9F6E]' },
              { label: 'Magnitlar (A)', val: report.factors.anchor_score, accent: 'bg-indigo-500' },
              { label: 'Raqobat (C)', val: report.factors.competition_score, accent: 'bg-amber-500' },
              {
                label: 'Turar-joy (R)',
                val: report.factors.residential_density_score,
                accent: 'bg-[#111111] dark:bg-white',
              },
            ].map((f) => (
              <div
                key={f.label}
                className="rounded-2xl bg-[#F8F9F8] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.07] p-3.5 space-y-2"
              >
                <div className="text-[11px] text-[#7A807C]">{f.label}</div>
                <div className="text-xl font-mono font-bold tabular-nums">{f.val.toFixed(1)}</div>
                <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div className={`h-full rounded-full ${f.accent}`} style={{ width: `${f.val}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Financial Forecast Strip (when present) */}
          {fin && (
            <div className="rounded-2xl bg-[#F8F9F8] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.07] p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <DollarSign className="w-4 h-4 text-[#0E9F6E]" />
                <span>Moliyaviy Prognoz Ko‘rsatkichlari</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-[10px] font-sans text-[#7A807C] block">Kunlik piyoda oqimi</span>
                  <strong className="text-sm">{fin.daily_foot_traffic.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#7A807C] block">Oylik aylanma</span>
                  <strong className="text-sm text-[#0E9F6E]">
                    ${Math.round(fin.monthly_revenue_min_usd / 1000)}k – $
                    {Math.round(fin.monthly_revenue_max_usd / 1000)}k
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#7A807C] block">Taxminiy ijara</span>
                  <strong className="text-sm">~${fin.estimated_rent_sqm_usd}/m²</strong>
                </div>
                <div>
                  <span className="text-[10px] font-sans text-[#7A807C] block">O‘zini oqlash (ROI)</span>
                  <strong className="text-sm">~{fin.payback_months} oy</strong>
                </div>
              </div>
            </div>
          )}

          {/* SWOT Matrix */}
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { title: 'Kuchli tomonlar (Strengths)', items: report.swot_analysis.strengths, good: true },
              { title: 'Zaif tomonlar (Weaknesses)', items: report.swot_analysis.weaknesses, good: false },
              { title: 'Imkoniyatlar (Opportunities)', items: report.swot_analysis.opportunities, good: true },
              { title: 'Xavflar (Threats)', items: report.swot_analysis.threats, good: false },
            ].map((quad) => (
              <div
                key={quad.title}
                className="rounded-2xl bg-[#F8F9F8] dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.07] p-4 space-y-2"
              >
                <h3 className="text-xs font-bold flex items-center gap-1.5">
                  {quad.good ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0E9F6E]" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  <span>{quad.title}</span>
                </h3>
                <ul className="space-y-1.5 text-xs text-[#525854] dark:text-[#9CA3AF] list-disc pl-4">
                  {(quad.items || []).map((line, i) => (
                    <li key={i} className="leading-relaxed">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};

export default SharedReportPage;
