import React, { Suspense, lazy, useEffect } from 'react';
import { LandingPage } from './components/landing/LandingPage';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { MakonScreenLoader } from './components/ui/MakonLoader';
import { useAnalyticsStore } from './store/useAnalyticsStore';
import { useAuthStore } from './store/useAuthStore';
import { useT } from './store/useLanguageStore';

// Lazy-load heavy views so Landing Page never downloads MapLibre (~1MB) or Deck.GL (~1MB)
const WorkspaceView = lazy(() => import('./components/workspace/WorkspaceView'));
const AuthPage = lazy(() => import('./components/auth/AuthPage'));
const SharedReportPage = lazy(() => import('./components/report/SharedReportPage'));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));

export const App: React.FC = () => {
  const { currentView, sharedReportId, syncRouteFromWindow, syncSavedLocationsFromServer } =
    useAnalyticsStore();
  const { verifySession, isAuthenticated, isGuest } = useAuthStore();
  const { lang } = useT();
  const isRu = lang === 'ru';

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
        <Suspense
          fallback={
            <MakonScreenLoader
              label={isRu ? 'Подготовка входа в аккаунт...' : 'Kirish oynasi tayyorlanmoqda...'}
              sublabel="MakonSense Auth"
            />
          }
        >
          <AuthPage />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (currentView === 'admin') {
    return (
      <ErrorBoundary>
        <Suspense
          fallback={
            <MakonScreenLoader
              label="Founder Admin paneli yuklanmoqda..."
              sublabel="MakonSense Operations"
            />
          }
        >
          <AdminDashboard />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (currentView === 'report' && sharedReportId) {
    return (
      <ErrorBoundary>
        <Suspense
          fallback={
            <MakonScreenLoader
              label={isRu ? 'Загрузка PDF-отчёта...' : 'Audit hisoboti yuklanmoqda...'}
              sublabel={sharedReportId}
            />
          }
        >
          <SharedReportPage reportId={sharedReportId} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <Suspense
        fallback={
          <MakonScreenLoader
            label={isRu ? 'Запуск спутниковой карты...' : 'Sputnik xarita ishga tushmoqda...'}
            sublabel="41.3111°N · 69.2797°E · H3"
          />
        }
      >
        <WorkspaceView />
      </Suspense>
    </ErrorBoundary>
  );
};

export default App;
