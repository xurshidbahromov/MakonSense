import { create } from 'zustand';
import {
  Coordinates,
  InspectResult,
  AuditReport,
  BusinessCategory,
  SavedLocation,
  DealStatus,
} from '../types';
import { calculateLocalSpatialScore } from '../utils/clientSpatialEngine';
import { fetchLiveOsmSpatialIntelligence } from '../utils/liveOsmSpatialService';
import {
  calculateHuffMarketShare,
  recommendOptimalBusinessFormat,
  simulateUnitEconomics,
} from '../utils/spatialIntelligenceModels';
import { apiRequest, getStoredAuthToken } from '../utils/apiClient';
import { useBillingStore } from './useBillingStore';
import { getCategoryLabelUz } from '../utils/categoryLabels';

export type AppViewMode = 'landing' | 'app' | 'auth' | 'report' | 'admin';
export type WorkspaceMode = 'home' | 'map';
export type AnalysisStage = 'idle' | 'configuring' | 'analyzing' | 'ready';

let activeAnalysisRunId = 0;

const ONBOARDING_KEY = 'makonsense_onboarding_done_v1';

function loadOnboardingDone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === '1';
  } catch {
    return false;
  }
}

function resolveRouteFromWindow(): { view: AppViewMode; reportId: string | null } {
  if (typeof window === 'undefined') {
    return { view: 'landing', reportId: null };
  }
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const reportMatch = pathname.match(/^\/report\/([A-Za-z0-9_-]+)$/i);
  if (reportMatch) {
    return { view: 'report', reportId: reportMatch[1].toUpperCase() };
  }
  if (pathname === '/app' || window.location.hash === '#app') {
    return { view: 'app', reportId: null };
  }
  if (pathname === '/auth') {
    return { view: 'auth', reportId: null };
  }
  if (pathname === '/admin') {
    return { view: 'admin', reportId: null };
  }
  return { view: 'landing', reportId: null };
}

function pushUrlForView(view: AppViewMode, reportId?: string | null) {
  if (typeof window === 'undefined') return;
  let targetPath = '/';
  if (view === 'app') targetPath = '/app';
  else if (view === 'auth') targetPath = '/auth';
  else if (view === 'admin') targetPath = '/admin';
  else if (view === 'report' && reportId) targetPath = `/report/${reportId}`;

  if (window.location.pathname !== targetPath || window.location.hash) {
    window.history.pushState({ view, reportId: reportId || null }, '', targetPath);
  }
}

const initialRoute = resolveRouteFromWindow();

export interface LayerVisibility {
  hexagons: boolean;
  pois: boolean;
  transit: boolean;
  scanRadius: boolean;
}

export type SidebarTabKey = 'factors' | 'competitors' | 'traffic' | 'compare' | 'hotspots' | 'twinsite' | 'ai';

const DEFAULT_COORDS: Coordinates = {
  latitude: 41.2975,
  longitude: 69.2765,
};

const DEFAULT_COMPARE_COORDS: Coordinates = {
  latitude: 41.3145,
  longitude: 69.2485,
};

const SAVED_LOCATIONS_KEY = 'makonsense_saved_locations_v1';

function loadInitialSavedLocations(): SavedLocation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_LOCATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const preset1 = calculateLocalSpatialScore({ latitude: 41.3120, longitude: 69.2800 }, 'cafe', 500);
  const preset2 = calculateLocalSpatialScore({ latitude: 41.3145, longitude: 69.2485 }, 'retail', 500);
  return [
    {
      id: 'saved-default-1',
      name: preset1.context.location_label || 'Amir Temur Xiyoboni',
      district: preset1.context.district_name || 'Mirobod / Yunusobod',
      coordinates: { latitude: 41.3120, longitude: 69.2800 },
      category: 'cafe',
      radiusMeters: 500,
      score: preset1.makon_score,
      status: preset1.status,
      savedAt: 'Standart namuna',
    },
    {
      id: 'saved-default-2',
      name: preset2.context.location_label || 'Tashkent City IBC',
      district: preset2.context.district_name || 'Shayxontohur tumani',
      coordinates: { latitude: 41.3145, longitude: 69.2485 },
      category: 'retail',
      radiusMeters: 500,
      score: preset2.makon_score,
      status: preset2.status,
      savedAt: 'Standart namuna',
    },
  ];
}

interface AnalyticsState {
  selectedCoords: Coordinates;
  hasSelectedPoint: boolean;
  analysisStage: AnalysisStage;
  analysisStepIndex: number;
  targetAreaSqm: number;
  pinPreviewLabel: string;
  pinPreviewDistrict: string;
  category: BusinessCategory;
  radiusMeters: number;
  inspection: InspectResult;
  loading: boolean;
  osmScanning: boolean;
  error: string | null;
  activeLayers: LayerVisibility;
  reportModalOpen: boolean;
  auditReport: AuditReport | null;
  auditLoading: boolean;
  basemapMode: 'light' | 'dark' | 'satellite';
  pitchMode: '2d' | '3d';
  currentView: AppViewMode;
  workspaceMode: WorkspaceMode;
  hasCompletedOnboarding: boolean;
  sharedReportId: string | null;

  // A/B Compare state
  compareCoords: Coordinates;
  compareInspection: InspectResult;
  isPickingCompareOnMap: boolean;
  showComparePinOnMap: boolean;

  // Sidebar & Bookmarks state
  activeSidebarTab: SidebarTabKey;
  savedLocations: SavedLocation[];
  highlightedPoiCoords: { latitude: number; longitude: number; name: string } | null;
  recentHistory: Coordinates[];

  // Actions
  setSelectedCoords: (coords: Coordinates, options?: { autoRun?: boolean }) => void;
  setTargetAreaSqm: (sqm: number) => void;
  runLocationAnalysis: () => Promise<void>;
  cancelAnalysis: () => void;
  reconfigureCurrentPoint: () => void;
  clearSelectedPoint: () => void;
  goBackLocation: () => void;
  setCategory: (cat: BusinessCategory) => void;
  setRadiusMeters: (r: number) => void;
  toggleLayer: (key: keyof LayerVisibility) => void;
  setBasemapMode: (mode: 'light' | 'dark' | 'satellite') => void;
  togglePitchMode: () => void;
  setCurrentView: (view: AppViewMode, reportId?: string | null) => void;
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  syncRouteFromWindow: () => void;
  setReportModalOpen: (open: boolean) => void;
  inspectPoint: (coords?: Coordinates) => Promise<void>;
  generateAuditReport: () => Promise<void>;

  // New Actions
  setCompareCoords: (coords: Coordinates) => void;
  setIsPickingCompareOnMap: (picking: boolean) => void;
  setShowComparePinOnMap: (show: boolean) => void;
  swapCompareLocations: () => void;
  setActiveSidebarTab: (tab: SidebarTabKey) => void;
  syncSavedLocationsFromServer: () => Promise<void>;
  saveCurrentLocation: (customName?: string) => void;
  updateSavedLocationMeta: (
    id: string,
    patch: { dealStatus?: DealStatus; askingRentSqmUsd?: number | null; note?: string }
  ) => void;
  removeSavedLocation: (id: string) => void;
  setHighlightedPoiCoords: (poi: { latitude: number; longitude: number; name: string } | null) => void;
}

export const useAnalyticsStore = create<AnalyticsState>((set, get) => ({
  selectedCoords: DEFAULT_COORDS,
  hasSelectedPoint: false,
  analysisStage: 'idle',
  analysisStepIndex: 0,
  targetAreaSqm: 80,
  pinPreviewLabel: 'Tanlangan nuqta',
  pinPreviewDistrict: 'Toshkent sh.',
  category: 'cafe',
  radiusMeters: 500,
  inspection: calculateLocalSpatialScore(DEFAULT_COORDS, 'cafe', 500),
  loading: false,
  osmScanning: false,
  error: null,
  activeLayers: {
    hexagons: false,
    pois: false,
    transit: false,
    scanRadius: false,
  },
  reportModalOpen: false,
  auditReport: null,
  auditLoading: false,
  basemapMode: 'satellite',
  pitchMode: '3d',
  currentView: initialRoute.view,
  workspaceMode: 'map',
  hasCompletedOnboarding: loadOnboardingDone(),
  sharedReportId: initialRoute.reportId,

  compareCoords: DEFAULT_COMPARE_COORDS,
  compareInspection: calculateLocalSpatialScore(DEFAULT_COMPARE_COORDS, 'cafe', 500),
  isPickingCompareOnMap: false,
  showComparePinOnMap: false,

  activeSidebarTab: 'factors',
  savedLocations: loadInitialSavedLocations(),
  highlightedPoiCoords: null,
  recentHistory: [],

  setBasemapMode: (mode: 'light' | 'dark' | 'satellite') => {
    set({ basemapMode: mode });
  },

  togglePitchMode: () => {
    set((state) => ({
      pitchMode: state.pitchMode === '3d' ? '2d' : '3d',
    }));
  },

  setCurrentView: (view: AppViewMode, reportId?: string | null) => {
    pushUrlForView(view, reportId);
    set({
      currentView: view,
      sharedReportId: view === 'report' ? (reportId || get().sharedReportId) : null,
    });
  },

  setWorkspaceMode: (mode: WorkspaceMode) => {
    set({ workspaceMode: mode });
  },

  completeOnboarding: () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(ONBOARDING_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }
    set({ hasCompletedOnboarding: true });
  },

  resetOnboarding: () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(ONBOARDING_KEY);
      } catch {
        // ignore storage errors
      }
    }
    set({ hasCompletedOnboarding: false, workspaceMode: 'home' });
  },

  syncRouteFromWindow: () => {
    const resolved = resolveRouteFromWindow();
    set({ currentView: resolved.view, sharedReportId: resolved.reportId });
  },

  setSelectedCoords: (coords: Coordinates, options?: { autoRun?: boolean }) => {
    const prev = get().selectedCoords;
    const hadPoint = get().hasSelectedPoint;
    const isSame =
      hadPoint &&
      Math.abs(prev.latitude - coords.latitude) < 0.0001 &&
      Math.abs(prev.longitude - coords.longitude) < 0.0001;

    const nextHistory =
      !hadPoint || isSame
        ? get().recentHistory
        : [prev, ...get().recentHistory].slice(0, 10);

    // Lightweight local preview for street/district label only (score stays hidden until user commits to analyze)
    const preview = calculateLocalSpatialScore(coords, get().category, get().radiusMeters);
    activeAnalysisRunId += 1;

    set({
      selectedCoords: coords,
      hasSelectedPoint: true,
      analysisStage: 'configuring',
      analysisStepIndex: 0,
      pinPreviewLabel: preview.context.location_label || 'Tanlangan nuqta',
      pinPreviewDistrict: preview.context.district_name || 'Toshkent sh.',
      highlightedPoiCoords: null,
      recentHistory: nextHistory,
      loading: false,
      osmScanning: false,
    });

    if (options?.autoRun) {
      get().runLocationAnalysis();
    }
  },

  setTargetAreaSqm: (sqm: number) => {
    set({ targetAreaSqm: sqm });
  },

  runLocationAnalysis: async () => {
    const { selectedCoords, category, radiusMeters } = get();
    if (!useBillingStore.getState().recordScan()) {
      return;
    }

    const runId = ++activeAnalysisRunId;
    const localData = calculateLocalSpatialScore(selectedCoords, category, radiusMeters);

    set({
      analysisStage: 'analyzing',
      analysisStepIndex: 0,
      loading: true,
      osmScanning: true,
      inspection: localData,
      pinPreviewLabel: localData.context.location_label || get().pinPreviewLabel,
      pinPreviewDistrict: localData.context.district_name || get().pinPreviewDistrict,
    });

    // Fire live OSM spatial intelligence in parallel while stepping through the 4 diagnostic stages
    let resolvedLive: InspectResult | null = null;
    const livePromise = fetchLiveOsmSpatialIntelligence(selectedCoords, category, radiusMeters)
      .then((res) => {
        resolvedLive = res;
        return res;
      })
      .catch(() => null);

    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const stepDurations = [560, 620, 620, 520];

    for (let idx = 0; idx < stepDurations.length; idx++) {
      await wait(stepDurations[idx]);
      if (activeAnalysisRunId !== runId) return;
      if (idx < stepDurations.length - 1) {
        set({ analysisStepIndex: idx + 1 });
      }
    }

    if (activeAnalysisRunId !== runId) return;

    const finalInspection = resolvedLive || localData;
    set({
      inspection: finalInspection,
      pinPreviewLabel: finalInspection.context.location_label || get().pinPreviewLabel,
      pinPreviewDistrict: finalInspection.context.district_name || get().pinPreviewDistrict,
      analysisStage: 'ready',
      analysisStepIndex: 4,
      loading: false,
      osmScanning: !resolvedLive,
    });

    // If live OSM resolves slightly after step 4, seamlessly enrich in place
    if (!resolvedLive) {
      livePromise.then((liveOsmData) => {
        if (activeAnalysisRunId !== runId || !liveOsmData) {
          if (activeAnalysisRunId === runId) set({ osmScanning: false });
          return;
        }
        set({
          inspection: liveOsmData,
          pinPreviewLabel: liveOsmData.context.location_label || get().pinPreviewLabel,
          pinPreviewDistrict: liveOsmData.context.district_name || get().pinPreviewDistrict,
          osmScanning: false,
        });
      });
    }
  },

  cancelAnalysis: () => {
    activeAnalysisRunId += 1;
    set({
      analysisStage: 'configuring',
      analysisStepIndex: 0,
      loading: false,
      osmScanning: false,
    });
  },

  reconfigureCurrentPoint: () => {
    activeAnalysisRunId += 1;
    set({
      analysisStage: 'configuring',
      analysisStepIndex: 0,
      loading: false,
      osmScanning: false,
    });
  },

  clearSelectedPoint: () => {
    activeAnalysisRunId += 1;
    set({
      hasSelectedPoint: false,
      analysisStage: 'idle',
      analysisStepIndex: 0,
      loading: false,
      osmScanning: false,
      highlightedPoiCoords: null,
    });
  },

  goBackLocation: () => {
    const history = get().recentHistory;
    if (history.length === 0) return;
    const [prev, ...rest] = history;
    const preview = calculateLocalSpatialScore(prev, get().category, get().radiusMeters);
    activeAnalysisRunId += 1;
    set({
      selectedCoords: prev,
      hasSelectedPoint: true,
      analysisStage: 'configuring',
      analysisStepIndex: 0,
      pinPreviewLabel: preview.context.location_label || 'Tanlangan nuqta',
      pinPreviewDistrict: preview.context.district_name || 'Toshkent sh.',
      highlightedPoiCoords: null,
      recentHistory: rest,
    });
  },

  setCategory: (cat: BusinessCategory) => {
    const { compareCoords, radiusMeters, analysisStage } = get();
    set({
      category: cat,
      compareInspection: calculateLocalSpatialScore(compareCoords, cat, radiusMeters),
    });
    if (analysisStage === 'ready') {
      get().inspectPoint();
    }
    fetchLiveOsmSpatialIntelligence(compareCoords, cat, radiusMeters).then((liveComp) => {
      if (get().category === cat) {
        set({ compareInspection: liveComp });
      }
    });
  },

  setRadiusMeters: (r: number) => {
    const { compareCoords, category, analysisStage } = get();
    set({
      radiusMeters: r,
      compareInspection: calculateLocalSpatialScore(compareCoords, category, r),
    });
    if (analysisStage === 'ready') {
      get().inspectPoint();
    }
    fetchLiveOsmSpatialIntelligence(compareCoords, category, r).then((liveComp) => {
      if (get().radiusMeters === r) {
        set({ compareInspection: liveComp });
      }
    });
  },

  toggleLayer: (key: keyof LayerVisibility) => {
    set((state) => ({
      activeLayers: {
        ...state.activeLayers,
        [key]: !state.activeLayers[key],
      },
    }));
  },

  setReportModalOpen: (open: boolean) => {
    set({ reportModalOpen: open });
  },

  setCompareCoords: (coords: Coordinates) => {
    const { category, radiusMeters } = get();
    const compResult = calculateLocalSpatialScore(coords, category, radiusMeters);
    set({
      compareCoords: coords,
      compareInspection: compResult,
      isPickingCompareOnMap: false,
      showComparePinOnMap: true,
    });
    fetchLiveOsmSpatialIntelligence(coords, category, radiusMeters).then((liveComp) => {
      const currentComp = get().compareCoords;
      if (
        Math.abs(currentComp.latitude - coords.latitude) < 0.0001 &&
        Math.abs(currentComp.longitude - coords.longitude) < 0.0001
      ) {
        set({ compareInspection: liveComp });
      }
    });
  },

  setIsPickingCompareOnMap: (picking: boolean) => {
    set({
      isPickingCompareOnMap: picking,
      showComparePinOnMap: picking ? true : get().showComparePinOnMap,
    });
  },

  setShowComparePinOnMap: (show: boolean) => {
    set({ showComparePinOnMap: show });
  },

  swapCompareLocations: () => {
    const { selectedCoords, compareCoords, inspection, compareInspection } = get();
    set({
      selectedCoords: compareCoords,
      compareCoords: selectedCoords,
      inspection: compareInspection,
      compareInspection: inspection,
    });
  },

  setActiveSidebarTab: (tab: SidebarTabKey) => {
    set({
      activeSidebarTab: tab,
      showComparePinOnMap: tab === 'compare' ? true : get().showComparePinOnMap,
    });
  },

  syncSavedLocationsFromServer: async () => {
    if (!getStoredAuthToken()) return;
    try {
      const serverLocations = await apiRequest<SavedLocation[]>('/api/v1/locations', {
        method: 'GET',
        timeoutMs: 3500,
      });
      if (Array.isArray(serverLocations) && serverLocations.length > 0) {
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(serverLocations));
          } catch {
            // ignore
          }
        }
        set({ savedLocations: serverLocations });
      }
    } catch {
      // Backend offline or unauthenticated — keep local savedLocations
    }
  },

  saveCurrentLocation: (customName?: string) => {
    const { selectedCoords, category, radiusMeters, inspection, savedLocations } = get();
    const name =
      customName?.trim() ||
      inspection.context.location_label ||
      `Nuqta [${selectedCoords.latitude.toFixed(4)}, ${selectedCoords.longitude.toFixed(4)}]`;
    const district = inspection.context.district_name || 'Toshkent sh.';

    const existsIndex = savedLocations.findIndex(
      (item) =>
        Math.abs(item.coordinates.latitude - selectedCoords.latitude) < 0.0004 &&
        Math.abs(item.coordinates.longitude - selectedCoords.longitude) < 0.0004 &&
        item.category === category
    );

    const tempId = `loc-${Date.now()}`;
    const newEntry: SavedLocation = {
      id: tempId,
      name,
      district,
      coordinates: { ...selectedCoords },
      category,
      radiusMeters,
      score: inspection.makon_score,
      status: inspection.status,
      savedAt: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    };

    let updated: SavedLocation[];
    if (existsIndex >= 0) {
      updated = [...savedLocations];
      updated[existsIndex] = newEntry;
    } else {
      updated = [newEntry, ...savedLocations].slice(0, 25);
    }

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
    }
    set({ savedLocations: updated });

    // Background sync to backend PostgreSQL/SQLite if user is logged in
    if (getStoredAuthToken()) {
      apiRequest<SavedLocation>('/api/v1/locations', {
        method: 'POST',
        body: {
          name,
          district,
          coordinates: selectedCoords,
          category,
          radiusMeters,
          score: inspection.makon_score,
          status: inspection.status,
        },
        timeoutMs: 3500,
      })
        .then((savedFromServer) => {
          const synced = get().savedLocations.map((item) =>
            item.id === tempId ? savedFromServer : item
          );
          if (typeof window !== 'undefined') {
            try {
              window.localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(synced));
            } catch {
              // ignore
            }
          }
          set({ savedLocations: synced });
        })
        .catch(() => {
          // Local cache already updated
        });
    }
  },

  updateSavedLocationMeta: (id, patch) => {
    const updated = get().savedLocations.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
    }
    set({ savedLocations: updated });

    // Background sync Deal CRM fields to backend DB when logged in
    if (getStoredAuthToken() && id.startsWith('loc_')) {
      apiRequest<SavedLocation>(`/api/v1/locations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: patch,
        timeoutMs: 3500,
      }).catch(() => {});
    }
  },

  removeSavedLocation: (id: string) => {
    const updated = get().savedLocations.filter((item) => item.id !== id);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SAVED_LOCATIONS_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
    set({ savedLocations: updated });

    if (getStoredAuthToken() && id.startsWith('loc_')) {
      apiRequest<void>(`/api/v1/locations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        timeoutMs: 3500,
      }).catch(() => {});
    }
  },

  setHighlightedPoiCoords: (poi) => {
    set({ highlightedPoiCoords: poi });
  },

  inspectPoint: async (targetCoords?: Coordinates) => {
    const coords = targetCoords || get().selectedCoords;
    const category = get().category;
    const radius = get().radiusMeters;

    // 1. Instant local spatial calculation (0 ms response, ultra-smooth)
    const localData = calculateLocalSpatialScore(coords, category, radius);
    set({ inspection: localData, loading: false, osmScanning: true });

    // 2. Real-Time OpenStreetMap (Nominatim Reverse Geocoding + Overpass Live Spatial Scan)
    try {
      const liveOsmData = await fetchLiveOsmSpatialIntelligence(coords, category, radius);
      const currentCoords = get().selectedCoords;
      const isStillActive =
        Math.abs(currentCoords.latitude - coords.latitude) < 0.0001 &&
        Math.abs(currentCoords.longitude - coords.longitude) < 0.0001 &&
        get().category === category &&
        get().radiusMeters === radius;

      if (isStillActive) {
        set({ inspection: liveOsmData, loading: false, osmScanning: false });
      }
    } catch {
      set({ osmScanning: false });
    }
  },

  generateAuditReport: async () => {
    if (!useBillingStore.getState().consumeAuditQuota()) {
      return;
    }
    const coords = get().selectedCoords;
    const category = get().category;
    const radius = get().radiusMeters;
    const currentInspection = get().inspection;
    const locLabel = currentInspection.context.location_label || 'Toshkent Markaziy Nuqtasi';

    set({ auditLoading: true, reportModalOpen: true });

    const fin = currentInspection.context.financials;
    const revRange = fin
      ? `$${(fin.monthly_revenue_min_usd / 1000).toFixed(1)}k – $${(fin.monthly_revenue_max_usd / 1000).toFixed(1)}k`
      : '$18k – $26k';
    const huff = calculateHuffMarketShare(currentInspection);
    const fmt = recommendOptimalBusinessFormat(currentInspection, category);
    const unitEcon = simulateUnitEconomics(
      currentInspection,
      category,
      fmt.defaultAreaSqm,
      fin?.avg_check_usd || 5.0,
      fin?.estimated_rent_sqm_usd || 22
    );

    const enrichedSnapshot = {
      business_name: `${locLabel} (${getCategoryLabelUz(category)})`,
      makon_score: currentInspection.makon_score,
      status: currentInspection.status,
      recommendation: `${fmt.formatTitle} (${fmt.recommendedAreaSqm}, ish vaqti: ${fmt.operatingHours}). ${fmt.strategicAdvice}`,
      risk_level:
        currentInspection.makon_score >= 80
          ? 'PAST XAVF / YUQORI RENTABELLIK'
          : currentInspection.makon_score >= 55
          ? "O'RTACHA XAVF / BARQAROR"
          : 'YUQORI XAVF',
      factors: currentInspection.factors,
      context: {
        ...currentInspection.context,
        // Strip heavy raw GeoJSON from persisted audit payload
        live_pois_geojson: undefined,
      },
      executive_summary: `${locLabel} (${currentInspection.context.district_name || 'Toshkent sh.'}) koordinatalari [${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}] bo'yicha ${radius}m radiusda MakonScore indeksi ${currentInspection.makon_score}/100 ('${currentInspection.status}') deb baholandi. Huff gravitatsiya modeli bo'yicha kutilayotgan bozor ulushi ~${huff.marketSharePercent}%, zararsizlik nuqtasi (Break-even) kuniga ${unitEcon.breakEvenDailyCustomers} ta mijoz (${unitEcon.safetyMarginPercent >= 0 ? `+${unitEcon.safetyMarginPercent}% xavfsizlik zaxirasi` : `${unitEcon.safetyMarginPercent}%`}), oylik aylanma prognozi: ${revRange}.`,
      swot_analysis: {
        strengths: [
          `Tranzit qulayligi indeksi: ${currentInspection.factors.transit_score}/100 (Kunlik ~${(fin?.daily_foot_traffic || 12400).toLocaleString()} piyoda oqimi${currentInspection.context.bus_stops_count ? `, +${currentInspection.context.bus_stops_count} ta avtobus bekati` : ''})`,
          currentInspection.context.nearest_metro
            ? `Metro bekatiga yaqinlik: ${currentInspection.context.nearest_metro.distance_meters}m (${currentInspection.context.nearest_metro.name})`
            : "Asosiy avtomobil va piyoda koridorlari tutashuvida joylashgan",
          `Huff modeli bo'yicha kutilayotgan bozor ulushi: ~${huff.marketSharePercent}% (${huff.saturationLabel})`,
          `Hududiy iste'molchilar bazasi: ~${currentInspection.context.estimated_households.toLocaleString()} xonadon`,
        ],
        weaknesses: [
          currentInspection.context.direct_competitors_count > 0
            ? `${radius}m radiusda ${currentInspection.context.direct_competitors_count} ta real raqobatchi mavjud (eng yaqini ${currentInspection.context.nearest_competitor_meters}m, kannibalizatsiya xavfi ${huff.cannibalizationRiskPercent}%)`
            : "Yaqin atrofda shu toifadagi yirik klaster shakllanmagani sababli birlamchi marketing xarajatlari talab etiladi",
          `Zararsizlik nuqtasi (Break-even): kuniga kamida ${unitEcon.breakEvenDailyCustomers} ta xarid (~$${unitEcon.monthlyRentUsd.toLocaleString()}/oy ijara va OPEX qoplash uchun)`,
        ],
        opportunities: [
          `Tavsiya etilgan format: ${fmt.formatTitle} (${fmt.recommendedAreaSqm}) — oylik sof foyda bazaviy ssenariyda ~$${(unitEcon.scenarios.base.monthlyNetProfitUsd / 1000).toFixed(1)}k (qoplash muddati ~${unitEcon.scenarios.base.paybackMonths} oy)`,
          "Zamonaviy turar-joy majmualari va biznes markazlar hisobiga B2C hamda korporativ yetkazib berish (Delivery) ulushini oshirish",
        ],
        threats: [
          "Tijoriy ko'chmas mulk ijara stavkalarining yillik 10–15% indeksatsiyasi",
          "Yirik tarmoqli raqobatchilarning shu mikro-hududga kirib kelish ehtimoli",
        ],
      },
    };

    try {
      const persistedReport = await apiRequest<AuditReport>('/api/v1/reports/audit', {
        method: 'POST',
        body: {
          latitude: coords.latitude,
          longitude: coords.longitude,
          business_category: category,
          business_name: enrichedSnapshot.business_name,
          radius_meters: radius,
          client_snapshot: enrichedSnapshot,
        },
        timeoutMs: 3500,
      });

      set({
        auditReport: persistedReport,
        auditLoading: false,
      });
      return;
    } catch {
      // Offline fallback if backend is unavailable
    }

    const fallbackId = `MKN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    set({
      auditReport: {
        report_id: fallbackId,
        generated_at: new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC',
        target_location: coords,
        business_category: category,
        ...enrichedSnapshot,
        share_path: `/report/${fallbackId}`,
      },
      auditLoading: false,
    });
  },
}));
