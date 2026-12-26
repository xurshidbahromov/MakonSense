import React, { useEffect } from 'react';
import { Header } from '../layout/Header';
import { MapView } from '../map/MapView';
import { ScoreCard } from '../sidebar/ScoreCard';
import { MetricsBreakdown } from '../sidebar/MetricsBreakdown';
import { AuditReportModal } from '../sidebar/AuditReportModal';
import { UpgradePaywallModal } from '../billing/UpgradePaywallModal';
import { DemoRequestModal } from '../landing/DemoRequestModal';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';

export const WorkspaceView: React.FC = () => {
  const { inspectPoint, syncSavedLocationsFromServer } = useAnalyticsStore();

  useEffect(() => {
    inspectPoint();
    syncSavedLocationsFromServer();
  }, [inspectPoint, syncSavedLocationsFromServer]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#FDFDFD] dark:bg-[#0D0D0F] text-[#111111] dark:text-[#FDFDFD] font-sans select-none">
      {/* Full-Screen Interactive Map Canvas (100% Viewport Background) */}
      <div className="absolute inset-0 w-full h-full z-0">
        <MapView />
      </div>

      {/* Top Floating Dynamic Island Navigation Bar */}
      <Header />

      {/* Bottom-Right Floating Frosted-Glass Analytics Island */}
      <aside
        aria-label="Manzil tahlili va ko'rsatkichlar paneli"
        className="fixed z-20 bottom-2.5 left-2.5 right-2.5 h-[48vh] md:top-[72px] md:bottom-3.5 md:right-3.5 md:left-auto md:w-[420px] lg:w-[460px] md:h-auto spatial-glass-island rounded-[24px] md:rounded-[28px] flex flex-col overflow-hidden transition-all duration-300"
      >
        {/* 1. Pinned Score Header — Translucent glass top section */}
        <div className="flex-shrink-0 p-3.5 sm:p-4 border-b border-black/[0.07] dark:border-white/[0.08] bg-white/30 dark:bg-white/[0.02]">
          <ScoreCard />
        </div>

        {/* 2. Scrollable Deep Analytics & 5-Tab Breakdown — Pure frosted blur canvas */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-3.5 bg-transparent">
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
