import React, { Suspense, lazy, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { LandingPage } from './components/landing/LandingPage';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { useAnalyticsStore } from './store/useAnalyticsStore';
import { useAuthStore } from './store/useAuthStore';

// Lazy-load heavy views so Landing Page never downloads MapLibre (~1MB) or Deck.GL (~1MB)
const WorkspaceView = lazy(() => import('./components/workspace/WorkspaceView'));
const AuthPage = lazy(() => import('./components/auth/AuthPage'));
const SharedReportPage = lazy(() => import('./components/report/SharedReportPage'));

const FullScreenLoader: React.FC<{ label?: string }> = ({ label = 'Yuklanmoqda...' }) => (
  <div className="h-screen w-screen flex flex-col items-center justify-center gap-3 bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5]">
    <div className="w-10 h-10 rounded-2xl bg-[#0E9F6E]/[0.12] border border-[#0E9F6E]/30 flex items-center justify-center">
      <Loader2 className="w-5 h-5 text-[#0E9F6E] animate-spin" />
    </div>
    <span className="text-xs font-mono text-[#5C635F] dark:text-[#9CA3AF]">{label}</span>
  </div>
);

export const App: React.FC = () => {
  const { currentView, sharedReportId, syncRouteFromWindow, syncSavedLocationsFromServer } =
    useAnalyticsStore();
  const { verifySession, isAuthenticated, isGuest } = useAuthStore();

  // Keep clean URL routes (/ , /app , /auth , /report/:id) synchronized with browser Back/Forward
  useEffect(() => {
    const onPopState = () => syncRouteFromWindow();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [syncRouteFromWindow]);

  // Verify persisted JWT token once on startup
  useEffect(() => {
    verifySession();
  }, [verifySession]);

  // Sync user's saved locations from PostgreSQL/SQLite whenever they log in
  useEffect(() => {
    if (isAuthenticated && !isGuest) {
      syncSavedLocationsFromServer();
    }
  }, [isAuthenticated, isGuest, syncSavedLocationsFromServer]);

  if (currentView === 'landing') {
    return (
      <ErrorBoundary>
        <LandingPage />
      </ErrorBoundary>
    );
  }

  if (currentView === 'auth') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<FullScreenLoader label="Kirish oynasi yuklanmoqda..." />}>
          <AuthPage />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (currentView === 'report' && sharedReportId) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<FullScreenLoader label="Audit hisoboti yuklanmoqda..." />}>
          <SharedReportPage reportId={sharedReportId} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={<FullScreenLoader label="GIS Xarita dvigateli ishga tushmoqda..." />}>
        <WorkspaceView />
      </Suspense>
    </ErrorBoundary>
  );
};

export default App;
