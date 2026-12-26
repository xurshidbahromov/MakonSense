import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Header } from '../layout/Header';
import { MapView } from '../map/MapView';
import { ScoreCard } from '../sidebar/ScoreCard';
import { MetricsBreakdown } from '../sidebar/MetricsBreakdown';
import { AuditReportModal } from '../sidebar/AuditReportModal';
import { UpgradePaywallModal } from '../billing/UpgradePaywallModal';
import { DemoRequestModal } from '../landing/DemoRequestModal';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';

export const WorkspaceView: React.FC = () => {
  const { inspection, inspectPoint, syncSavedLocationsFromServer } = useAnalyticsStore();
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);

  useEffect(() => {
    inspectPoint();
    syncSavedLocationsFromServer();
  }, [inspectPoint, syncSavedLocationsFromServer]);

  const score = inspection?.makon_score ?? 0;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#FDFDFD] dark:bg-[#0D0D0F] text-[#111111] dark:text-[#FDFDFD] font-sans select-none">
      {/* Full-Screen Interactive Map Canvas (100% Viewport Background) */}
      <div className="absolute inset-0 w-full h-full z-0">
        <MapView />
      </div>

      {/* Top Floating Dynamic Island Navigation Bar */}
      <Header />

      {/* Bottom-Right Floating Frosted-Glass Analytics Island (Collapsible Sheet on Mobile) */}
      <aside
        aria-label="Manzil tahlili va ko'rsatkichlar paneli"
        className={`fixed z-20 bottom-2.5 left-2.5 right-2.5 md:top-[72px] md:bottom-3.5 md:right-3.5 md:left-auto md:w-[430px] lg:w-[465px] md:h-auto spatial-glass-island rounded-[24px] md:rounded-[28px] flex flex-col overflow-hidden transition-[height] duration-300 ${
          mobileSheetExpanded ? 'h-[52vh]' : 'h-[66px]'
        }`}
      >
        {/* Mobile Collapsible Drag Handle & Compact Summary Strip */}
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          aria-expanded={mobileSheetExpanded}
          aria-label={mobileSheetExpanded ? "Panelni yig'ish va xaritani ko'rish" : "Tahlil panelini ochish"}
          className="md:hidden flex-shrink-0 w-full px-4 py-2.5 flex items-center justify-between gap-2 border-b border-black/[0.06] dark:border-white/[0.07] bg-white/40 dark:bg-white/[0.03] cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded-full bg-[#0E9F6E]/15 text-[#0E9F6E] font-mono tabular-nums text-xs font-extrabold shrink-0">
              {score.toFixed(1)}
            </span>
            <span className="text-xs font-bold truncate">
              {inspection?.context?.location_label || 'Markaziy Nuqta'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E9F6E] shrink-0">
            <span>{mobileSheetExpanded ? 'Xarita' : 'Tahlil'}</span>
            {mobileSheetExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </span>
        </button>

        {/* 1. Pinned Score Header — Translucent glass top section */}
        <div
          className={`flex-shrink-0 p-3.5 sm:p-4 border-b border-black/[0.07] dark:border-white/[0.08] bg-white/30 dark:bg-white/[0.02] ${
            mobileSheetExpanded ? 'block' : 'hidden md:block'
          }`}
        >
          <ScoreCard />
        </div>

        {/* 2. Scrollable Deep Analytics & 6-Tab Breakdown — Pure frosted blur canvas */}
        <div
          className={`flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-3.5 bg-transparent ${
            mobileSheetExpanded ? 'block' : 'hidden md:block'
          }`}
        >
          <MetricsBreakdown />
        </div>
      </aside>

      {/* 5-Section Executive Spatial & Financial Audit Modal */}
      <AuditReportModal />

      {/* Pay-per-Report & Pro B2B Checkout Modal */}
      <UpgradePaywallModal />

      {/* B2B Demo Request Modal */}
      <DemoRequestModal />
    </div>
  );
};

export default WorkspaceView;
