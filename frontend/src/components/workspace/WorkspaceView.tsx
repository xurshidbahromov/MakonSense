import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, PanelRightOpen } from 'lucide-react';
import { Header } from '../layout/Header';
import { MapView } from '../map/MapView';
import { ScoreCard } from '../sidebar/ScoreCard';
import { MetricsBreakdown } from '../sidebar/MetricsBreakdown';
import { AuditReportModal } from '../sidebar/AuditReportModal';
import { UpgradePaywallModal } from '../billing/UpgradePaywallModal';
import { DemoRequestModal } from '../landing/DemoRequestModal';
import { OnboardingFlow } from './OnboardingFlow';
import { WorkspaceHome } from './WorkspaceHome';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';

export const WorkspaceView: React.FC = () => {
  const {
    inspection,
    hasSelectedPoint,
    inspectPoint,
    syncSavedLocationsFromServer,
    workspaceMode,
    hasCompletedOnboarding,
  } = useAnalyticsStore();
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);
  const [desktopPanelCollapsed, setDesktopPanelCollapsed] = useState(false);

  useEffect(() => {
    if (hasSelectedPoint) {
      inspectPoint();
    }
    syncSavedLocationsFromServer();
  }, [hasSelectedPoint, inspectPoint, syncSavedLocationsFromServer]);

  // Whenever the user clicks a fresh point on the map, make sure the inspector opens cleanly
  useEffect(() => {
    if (hasSelectedPoint) {
      setDesktopPanelCollapsed(false);
    }
  }, [hasSelectedPoint]);

  const score = inspection?.makon_score ?? 0;

  if (workspaceMode === 'home') {
    return (
      <>
        {hasCompletedOnboarding ? <WorkspaceHome /> : <OnboardingFlow />}
        <AuditReportModal />
        <UpgradePaywallModal />
        <DemoRequestModal />
      </>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] font-sans select-none">
      {/* Full-Screen Pure Satellite Map Canvas */}
      <div className="absolute inset-0 w-full h-full z-0">
        <MapView />
      </div>

      {/* Top Floating Dynamic Island Navigation Bar */}
      <Header />

      {/* Quiet Prompt Pill when No Point Has Been Clicked Yet */}
      {!hasSelectedPoint && (
        <div className="fixed z-20 bottom-6 left-1/2 -translate-x-1/2 pointer-events-none px-4 w-full max-w-md flex justify-center">
          <div className="spatial-glass-island px-4 py-2.5 rounded-full flex items-center gap-2.5 text-xs font-medium text-[#111312] dark:text-[#F4F4F5] shadow-xl">
            <span className="w-2 h-2 rounded-full bg-[#0E9F6E] shrink-0" />
            <MapPin className="w-3.5 h-3.5 text-[#5C635F] dark:text-[#A1A1AA] shrink-0" />
            <span className="whitespace-nowrap">
              Tahlil qilish uchun xaritadan istalgan nuqtani bosing
            </span>
          </div>
        </div>
      )}

      {/* Desktop Collapsed Floating Summary Pill */}
      {hasSelectedPoint && desktopPanelCollapsed && (
        <button
          type="button"
          onClick={() => setDesktopPanelCollapsed(false)}
          aria-label="Tahlil panelini ochish"
          className="hidden md:flex fixed z-20 top-[74px] right-4 h-11 px-4 rounded-full spatial-glass-island items-center gap-2.5 hover:border-black/25 dark:hover:border-white/25 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#111312] dark:text-white">
            <span className="w-2 h-2 rounded-full bg-[#0E9F6E]" />
            <span>{score.toFixed(1)}</span>
          </span>
          <span className="text-xs font-medium text-[#5C635F] dark:text-[#A1A1AA] max-w-[160px] truncate">
            {inspection?.context?.location_label || 'Tanlangan nuqta'}
          </span>
          <span className="h-4 w-px bg-black/10 dark:bg-white/10" />
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#111312] dark:text-[#F4F4F5]">
            <PanelRightOpen className="w-3.5 h-3.5" />
            <span>Tahlil</span>
          </span>
        </button>
      )}

      {/* Sleek Collapsible Right Spatial Inspector Panel (Appears Only After User Picks a Point) */}
      {hasSelectedPoint && (
        <aside
          aria-label="Manzil tahlili va ko'rsatkichlar paneli"
          className={`fixed z-20 bottom-2.5 left-2.5 right-2.5 md:top-[70px] md:bottom-4 md:right-4 md:left-auto md:w-[388px] lg:w-[398px] md:h-auto spatial-glass-island rounded-[22px] flex flex-col overflow-hidden transition-[height] duration-300 ${
            mobileSheetExpanded ? 'h-[52vh]' : 'h-[60px]'
          } ${desktopPanelCollapsed ? 'md:hidden' : ''}`}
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
              <span className="px-2 py-0.5 rounded-full bg-[#0E9F6E]/12 text-[#057A55] dark:text-[#34D399] font-mono tabular-nums text-xs font-bold shrink-0">
                {score.toFixed(1)}
              </span>
              <span className="text-xs font-bold truncate">
                {inspection?.context?.location_label || 'Tanlangan nuqta'}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C635F] dark:text-[#A1A1AA] shrink-0">
              <span>{mobileSheetExpanded ? 'Xarita' : 'Tahlil'}</span>
              {mobileSheetExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </span>
          </button>

          {/* 1. Pinned Score Header */}
          <div
            className={`flex-shrink-0 p-3.5 sm:p-4 border-b border-black/[0.07] dark:border-white/[0.08] bg-white/25 dark:bg-white/[0.02] ${
              mobileSheetExpanded ? 'block' : 'hidden md:block'
            }`}
          >
            <ScoreCard onCollapseDesktop={() => setDesktopPanelCollapsed(true)} />
          </div>

          {/* 2. Scrollable Progressive-Disclosure Analytics */}
          <div
            className={`flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3.5 bg-transparent ${
              mobileSheetExpanded ? 'block' : 'hidden md:block'
            }`}
          >
            <MetricsBreakdown />
          </div>
        </aside>
      )}

      {/* Modals */}
      <AuditReportModal />
      <UpgradePaywallModal />
      <DemoRequestModal />
    </div>
  );
};

export default WorkspaceView;
