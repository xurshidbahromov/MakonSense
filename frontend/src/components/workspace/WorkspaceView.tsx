import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, PanelRightOpen } from 'lucide-react';
import { Header } from '../layout/Header';
import { MapView } from '../map/MapView';
import { ScoreCard } from '../sidebar/ScoreCard';
import { MetricsBreakdown } from '../sidebar/MetricsBreakdown';
import { MapWelcomePanel } from '../sidebar/MapWelcomePanel';
import { AnalysisSetupPanel } from '../sidebar/AnalysisSetupPanel';
import { AuditReportModal } from '../sidebar/AuditReportModal';
import { UpgradePaywallModal } from '../billing/UpgradePaywallModal';
import { DemoRequestModal } from '../landing/DemoRequestModal';
import { OnboardingFlow } from './OnboardingFlow';
import { WorkspaceHome } from './WorkspaceHome';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useBillingStore } from '../../store/useBillingStore';
import { useAuthStore } from '../../store/useAuthStore';

export const WorkspaceView: React.FC = () => {
  const {
    inspection,
    hasSelectedPoint,
    analysisStage,
    pinPreviewLabel,
    clearSelectedPoint,
    syncSavedLocationsFromServer,
    workspaceMode,
    hasCompletedOnboarding,
  } = useAnalyticsStore();
  const { syncEntitlementsFromServer } = useBillingStore();
  const { isOfflineDemo } = useAuthStore();
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [desktopPanelCollapsed, setDesktopPanelCollapsed] = useState(false);
  const [offlineBannerDismissed, setOfflineBannerDismissed] = useState(false);

  useEffect(() => {
    syncSavedLocationsFromServer();
    syncEntitlementsFromServer();
  }, [syncSavedLocationsFromServer, syncEntitlementsFromServer]);

  // Allow pressing Escape on the map to cancel an uncommitted pin configuration
  useEffect(() => {
    if (workspaceMode !== 'map' || analysisStage !== 'configuring') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearSelectedPoint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspaceMode, analysisStage, clearSelectedPoint]);

  // Whenever the user clicks a point on the map, open the setup/inspector smoothly on both desktop & mobile
  useEffect(() => {
    if (hasSelectedPoint) {
      setDesktopPanelCollapsed(false);
      setMobileSheetExpanded(true);
    }
  }, [hasSelectedPoint, analysisStage]);

  const isReady = hasSelectedPoint && analysisStage === 'ready';
  const isConfiguringOrAnalyzing =
    hasSelectedPoint && (analysisStage === 'configuring' || analysisStage === 'analyzing');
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

      {/* Quiet Offline Local-Session Notice (only when backend was unreachable on login) */}
      {isOfflineDemo && !offlineBannerDismissed && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-amber-500/[0.14] border border-amber-500/30 backdrop-blur-md text-[11px] font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <span>Mahalliy sinov rejimi · Ma’lumotlar shu brauzerda saqlanadi</span>
          <button
            type="button"
            onClick={() => setOfflineBannerDismissed(true)}
            className="font-mono text-[10px] opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Desktop Collapsed Floating Summary Pill */}
      {desktopPanelCollapsed && (
        <button
          type="button"
          onClick={() => setDesktopPanelCollapsed(false)}
          aria-label="Panelni ochish"
          className="hidden md:flex fixed z-20 top-[74px] right-4 h-11 px-4 rounded-full spatial-glass-island items-center gap-2.5 hover:border-black/25 dark:hover:border-white/25 transition-colors cursor-pointer"
        >
          <span className="font-mono text-xs font-bold text-[#111312] dark:text-white">
            {isReady
              ? score.toFixed(1)
              : analysisStage === 'analyzing'
              ? '...'
              : isConfiguringOrAnalyzing
              ? 'Sozlash'
              : 'Yo‘riqnoma'}
          </span>
          {hasSelectedPoint && (
            <span className="text-xs font-medium text-[#5C635F] dark:text-[#A1A1AA] max-w-[160px] truncate">
              {isReady ? inspection?.context?.location_label || pinPreviewLabel : pinPreviewLabel}
            </span>
          )}
          <span className="h-4 w-px bg-black/10 dark:bg-white/10" />
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#111312] dark:text-[#F4F4F5]">
            <PanelRightOpen className="w-3.5 h-3.5" />
            <span>{isReady ? 'Tahlil' : 'Ochish'}</span>
          </span>
        </button>
      )}

      {/* Sleek Right Spatial Panel: Welcome -> Parameter Setup -> Deliberate Analysis -> Live Results */}
      <aside
        aria-label={isReady ? "Manzil tahlili va ko'rsatkichlar paneli" : "Joylashuvni sozlash va yo'riqnoma"}
        className={`fixed z-20 bottom-2.5 left-2.5 right-2.5 md:top-[70px] md:bottom-4 md:right-4 md:left-auto md:w-[388px] lg:w-[398px] md:h-auto spatial-glass-island rounded-[22px] flex flex-col overflow-hidden transition-[height] duration-300 ${
          mobileSheetExpanded ? 'h-[58vh]' : 'h-[60px]'
        } ${desktopPanelCollapsed ? 'md:hidden' : ''}`}
      >
        {/* Mobile Collapsible Drag Handle & Compact Summary Strip */}
        <button
          type="button"
          onClick={() => setMobileSheetExpanded((prev) => !prev)}
          aria-expanded={mobileSheetExpanded}
          aria-label={mobileSheetExpanded ? "Panelni yig'ish va xaritani ko'rish" : "Panelni ochish"}
          className="md:hidden flex-shrink-0 w-full px-4 py-2.5 flex items-center justify-between gap-2 border-b border-black/[0.06] dark:border-white/[0.07] bg-white/40 dark:bg-white/[0.03] cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {isReady ? (
              <>
                <span className="px-2 py-0.5 rounded-full bg-[#0E9F6E]/[0.12] text-[#057A55] dark:text-[#34D399] font-mono tabular-nums text-xs font-bold shrink-0">
                  {score.toFixed(1)}
                </span>
                <span className="text-xs font-bold truncate">
                  {inspection?.context?.location_label || 'Tanlangan nuqta'}
                </span>
              </>
            ) : isConfiguringOrAnalyzing ? (
              <>
                <span className="px-2 py-0.5 rounded-full bg-black/[0.07] dark:bg-white/[0.1] font-mono text-[10.5px] font-semibold shrink-0">
                  {analysisStage === 'analyzing' ? 'Tahlil...' : '2-qadam'}
                </span>
                <span className="text-xs font-bold truncate">{pinPreviewLabel}</span>
              </>
            ) : (
              <span className="text-xs font-semibold truncate">
                Xaritadan istalgan nuqtani bosing
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C635F] dark:text-[#A1A1AA] shrink-0">
            <span>
              {mobileSheetExpanded
                ? 'Xarita'
                : isReady
                ? 'Tahlil'
                : isConfiguringOrAnalyzing
                ? 'Sozlash'
                : 'Yo‘riqnoma'}
            </span>
            {mobileSheetExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </span>
        </button>

        {!hasSelectedPoint ? (
          <div className={`flex-1 min-h-0 flex flex-col ${mobileSheetExpanded ? 'flex' : 'hidden md:flex'}`}>
            <MapWelcomePanel onCollapseDesktop={() => setDesktopPanelCollapsed(true)} />
          </div>
        ) : isConfiguringOrAnalyzing ? (
          <div className={`flex-1 min-h-0 flex flex-col ${mobileSheetExpanded ? 'flex' : 'hidden md:flex'}`}>
            <AnalysisSetupPanel onCollapseDesktop={() => setDesktopPanelCollapsed(true)} />
          </div>
        ) : (
          <>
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
          </>
        )}
      </aside>

      {/* Modals */}
      <AuditReportModal />
      <UpgradePaywallModal />
      <DemoRequestModal />
    </div>
  );
};

export default WorkspaceView;
