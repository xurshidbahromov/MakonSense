import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { apiRequest, getStoredAuthToken } from '../utils/apiClient';

export type CheckoutPlanId = 'audit_single' | 'pro_monthly' | 'pro_annual';

const USAGE_STORAGE_KEY = 'makonsense_usage_v1';
const FREE_DAILY_SCAN_LIMIT = 10;

interface StoredUsage {
  date: string;
  scansToday: number;
  auditsUsed: number;
  paidAuditCredits: number;
  localProUnlocked: boolean;
  unlockedLocationKeys?: string[];
}

function coordsToUnlockKey(lat: number, lon: number): string {
  return `${lat.toFixed(3)},${lon.toFixed(3)}`;
}

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadUsage(): StoredUsage {
  const today = getTodayStr();
  const defaults: StoredUsage = {
    date: today,
    scansToday: 0,
    auditsUsed: 0,
    paidAuditCredits: 0,
    localProUnlocked: false,
    unlockedLocationKeys: [],
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(USAGE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredUsage>;
    const sameDay = parsed.date === today;
    return {
      date: today,
      scansToday: sameDay ? Number(parsed.scansToday || 0) : 0,
      auditsUsed: Number(parsed.auditsUsed || 0),
      paidAuditCredits: Number(parsed.paidAuditCredits || 0),
      localProUnlocked: Boolean(parsed.localProUnlocked),
      unlockedLocationKeys: Array.isArray(parsed.unlockedLocationKeys)
        ? parsed.unlockedLocationKeys
        : [],
    };
  } catch {
    return defaults;
  }
}

function saveUsage(usage: StoredUsage) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(usage));
  } catch {
    // ignore storage errors
  }
}

interface BillingState {
  // Modals
  demoModalOpen: boolean;
  demoPlanInterest: string;
  paywallOpen: boolean;
  paywallPlanId: CheckoutPlanId;
  paywallReason: string | null;

  // Freemium usage tracking
  freeDailyScanLimit: number;
  scansToday: number;
  auditsUsed: number;
  paidAuditCredits: number;
  localProUnlocked: boolean;
  unlockedLocationKeys: string[];

  // Actions
  openDemoModal: (planInterest?: string) => void;
  closeDemoModal: () => void;
  openPaywall: (planId?: CheckoutPlanId, reason?: string) => void;
  closePaywall: () => void;

  isProUser: () => boolean;
  isLocationUnlocked: (lat: number, lon: number) => boolean;
  unlockLocation: (lat: number, lon: number) => void;
  getRemainingScans: () => number;
  getRemainingAudits: () => number;
  recordScan: () => boolean; // returns true if allowed, false if quota hit
  consumeAuditQuota: () => boolean; // returns true if allowed, false if paywall should trigger
  grantProAccess: () => void;
  grantAuditCredit: (count?: number) => void;
  syncEntitlementsFromServer: () => Promise<void>;
}

const initialUsage = loadUsage();

export const useBillingStore = create<BillingState>((set, get) => ({
  demoModalOpen: false,
  demoPlanInterest: 'pro_monthly',
  paywallOpen: false,
  paywallPlanId: 'audit_single',
  paywallReason: null,

  freeDailyScanLimit: FREE_DAILY_SCAN_LIMIT,
  scansToday: initialUsage.scansToday,
  auditsUsed: initialUsage.auditsUsed,
  paidAuditCredits: initialUsage.paidAuditCredits,
  localProUnlocked: initialUsage.localProUnlocked,
  unlockedLocationKeys: initialUsage.unlockedLocationKeys || [],

  openDemoModal: (planInterest = 'pro_monthly') =>
    set({ demoModalOpen: true, demoPlanInterest: planInterest }),

  closeDemoModal: () => set({ demoModalOpen: false }),

  openPaywall: (planId = 'audit_single', reason) =>
    set({
      paywallOpen: true,
      paywallPlanId: planId,
      paywallReason: reason || null,
    }),

  closePaywall: () => set({ paywallOpen: false, paywallReason: null }),

  isProUser: () => {
    const userPlan = useAuthStore.getState().user?.plan;
    return userPlan === 'pro' || userPlan === 'enterprise' || get().localProUnlocked;
  },

  getRemainingScans: () => {
    if (get().isProUser()) return 9999;
    return Math.max(0, get().freeDailyScanLimit - get().scansToday);
  },

  getRemainingAudits: () => {
    if (get().isProUser()) return 9999;
    const freeLeft = Math.max(0, 1 - get().auditsUsed);
    return freeLeft + get().paidAuditCredits;
  },

  recordScan: () => {
    if (get().isProUser()) return true;
    const current = get().scansToday;
    if (current >= get().freeDailyScanLimit) {
      set({
        paywallOpen: true,
        paywallPlanId: 'pro_monthly',
        paywallReason: `Kunlik ${get().freeDailyScanLimit} ta bepul nuqta skanerlash limiti tugadi. Cheksiz tahlil uchun Pro tarifga o‘ting.`,
      });
      return false;
    }
    const nextScans = current + 1;
    saveUsage({
      date: getTodayStr(),
      scansToday: nextScans,
      auditsUsed: get().auditsUsed,
      paidAuditCredits: get().paidAuditCredits,
      localProUnlocked: get().localProUnlocked,
      unlockedLocationKeys: get().unlockedLocationKeys,
    });
    set({ scansToday: nextScans });
    return true;
  },

  consumeAuditQuota: () => {
    if (get().isProUser()) return true;
    const { auditsUsed, paidAuditCredits, unlockedLocationKeys } = get();
    if (auditsUsed < 1) {
      const nextAuditsUsed = auditsUsed + 1;
      saveUsage({
        date: getTodayStr(),
        scansToday: get().scansToday,
        auditsUsed: nextAuditsUsed,
        paidAuditCredits,
        localProUnlocked: get().localProUnlocked,
        unlockedLocationKeys,
      });
      set({ auditsUsed: nextAuditsUsed });
      return true;
    }
    if (paidAuditCredits > 0) {
      const nextCredits = paidAuditCredits - 1;
      saveUsage({
        date: getTodayStr(),
        scansToday: get().scansToday,
        auditsUsed,
        paidAuditCredits: nextCredits,
        localProUnlocked: get().localProUnlocked,
        unlockedLocationKeys,
      });
      set({ paidAuditCredits: nextCredits });
      return true;
    }

    set({
      paywallOpen: true,
      paywallPlanId: 'audit_single',
      paywallReason:
        'Bepul 1 ta sinov PDF Auditingiz ishlatildi. Yangi lokatsiya bo‘yicha to‘liq B2B Audit olish uchun Pay-per-Report yoki Pro tarifni faollashtiring.',
    });
    return false;
  },

  grantProAccess: () => {
    const authState = useAuthStore.getState();
    if (authState.user) {
      useAuthStore.setState({
        user: { ...authState.user, plan: 'pro' },
      });
    }
    saveUsage({
      date: getTodayStr(),
      scansToday: get().scansToday,
      auditsUsed: get().auditsUsed,
      paidAuditCredits: get().paidAuditCredits,
      localProUnlocked: true,
      unlockedLocationKeys: get().unlockedLocationKeys,
    });
    set({ localProUnlocked: true });
  },

  grantAuditCredit: (count = 1) => {
    const nextCredits = get().paidAuditCredits + count;
    saveUsage({
      date: getTodayStr(),
      scansToday: get().scansToday,
      auditsUsed: get().auditsUsed,
      paidAuditCredits: nextCredits,
      localProUnlocked: get().localProUnlocked,
      unlockedLocationKeys: get().unlockedLocationKeys,
    });
    set({ paidAuditCredits: nextCredits });
  },

  isLocationUnlocked: (lat, lon) => {
    if (get().isProUser()) return true;
    const key = coordsToUnlockKey(lat, lon);
    return get().unlockedLocationKeys.includes(key);
  },

  unlockLocation: (lat, lon) => {
    const key = coordsToUnlockKey(lat, lon);
    const current = get().unlockedLocationKeys;
    if (current.includes(key)) return;
    const nextKeys = [...current, key].slice(-50);
    saveUsage({
      date: getTodayStr(),
      scansToday: get().scansToday,
      auditsUsed: get().auditsUsed,
      paidAuditCredits: get().paidAuditCredits,
      localProUnlocked: get().localProUnlocked,
      unlockedLocationKeys: nextKeys,
    });
    set({ unlockedLocationKeys: nextKeys });
  },

  syncEntitlementsFromServer: async () => {
    if (!getStoredAuthToken()) return;
    try {
      const data = await apiRequest<{
        authenticated: boolean;
        plan: 'free' | 'pro' | 'enterprise';
        is_pro: boolean;
        paid_audit_credits: number;
      }>('/api/v1/billing/entitlements', {
        method: 'GET',
        timeoutMs: 3500,
      });

      if (!data?.authenticated) return;
      const authState = useAuthStore.getState();
      if (authState.user && authState.user.plan !== data.plan) {
        useAuthStore.setState({
          user: { ...authState.user, plan: data.plan },
        });
      }
      const nextCredits = Math.max(get().paidAuditCredits, Number(data.paid_audit_credits || 0));
      const nextPro = Boolean(data.is_pro);
      saveUsage({
        date: getTodayStr(),
        scansToday: get().scansToday,
        auditsUsed: get().auditsUsed,
        paidAuditCredits: nextCredits,
        localProUnlocked: nextPro || get().localProUnlocked,
        unlockedLocationKeys: get().unlockedLocationKeys,
      });
      set({
        paidAuditCredits: nextCredits,
        localProUnlocked: nextPro || get().localProUnlocked,
      });
    } catch {
      // Backend offline — keep cached usage seamlessly
    }
  },
}));
