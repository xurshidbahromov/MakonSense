import { create } from 'zustand';
import { ApiError, apiRequest } from '../utils/apiClient';

export interface UserProfile {
  id: string;
  name: string;
  emailOrPhone: string;
  businessCategory?: string;
  role: 'owner' | 'analyst' | 'investor' | 'admin';
  plan?: 'free' | 'pro' | 'enterprise';
  isAdmin?: boolean;
  createdAt: string;
}

interface BackendAuthResponse {
  user: UserProfile;
  access_token: string;
  token_type: string;
}

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isOfflineDemo: boolean;
  token: string | null;
  authMode: 'login' | 'register';

  // Actions
  setAuthMode: (mode: 'login' | 'register') => void;
  verifySession: () => Promise<void>;
  login: (emailOrPhone: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (
    name: string,
    emailOrPhone: string,
    password: string,
    businessCategory?: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginWithSocial: (provider: 'google' | 'telegram') => Promise<void>;
  continueAsGuest: () => void;
  logout: () => void;
}

const STORAGE_KEY = 'makonsense_auth_session';

const loadSavedSession = (): {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isOfflineDemo: boolean;
} => {
  if (typeof window === 'undefined') {
    return { user: null, token: null, isAuthenticated: false, isGuest: false, isOfflineDemo: false };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { user: null, token: null, isAuthenticated: false, isGuest: false, isOfflineDemo: false };
    }
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user || null,
      token: parsed.token || null,
      isAuthenticated: !!parsed.user,
      isGuest: !!parsed.isGuest,
      isOfflineDemo: !!parsed.isOfflineDemo,
    };
  } catch {
    return { user: null, token: null, isAuthenticated: false, isGuest: false, isOfflineDemo: false };
  }
};

function persistSession(payload: {
  user: UserProfile;
  token: string | null;
  isGuest: boolean;
  isOfflineDemo?: boolean;
}) {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }
}

const saved = loadSavedSession();

export const useAuthStore = create<AuthState>((set, get) => ({
  user: saved.user,
  isAuthenticated: saved.isAuthenticated,
  isGuest: saved.isGuest,
  isOfflineDemo: saved.isOfflineDemo,
  token: saved.token,
  authMode: 'login',

  setAuthMode: (mode) => set({ authMode: mode }),

  verifySession: async () => {
    const { token, isGuest } = get();
    if (!token || isGuest) return;
    try {
      const freshUser = await apiRequest<UserProfile>('/api/v1/auth/me', {
        method: 'GET',
        timeoutMs: 3000,
      });
      persistSession({ user: freshUser, token, isGuest: false, isOfflineDemo: false });
      set({ user: freshUser, isAuthenticated: true, isGuest: false, isOfflineDemo: false });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // Token expired or invalid on server — clear session cleanly
        get().logout();
      }
      // Network/offline error: keep cached local session active
    }
  },

  login: async (emailOrPhone, password) => {
    if (!emailOrPhone.trim()) {
      return { success: false, error: 'Email yoki telefon raqamini kiriting' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'Parol kamida 6 belgidan iborat bo‘lishi kerak' };
    }

    try {
      const res = await apiRequest<BackendAuthResponse>('/api/v1/auth/login', {
        method: 'POST',
        body: {
          email_or_phone: emailOrPhone.trim(),
          password,
        },
        auth: false,
        timeoutMs: 4500,
      });

      persistSession({
        user: res.user,
        token: res.access_token,
        isGuest: false,
        isOfflineDemo: false,
      });

      set({
        user: res.user,
        token: res.access_token,
        isAuthenticated: true,
        isGuest: false,
        isOfflineDemo: false,
      });
      return { success: true };
    } catch (err) {
      // Real backend rejection (wrong password, 401, 422, etc.) -> show exact error
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        return { success: false, error: err.detail };
      }

      // Backend unreachable (static preview / offline dev) -> graceful local fallback
      const fallbackUser: UserProfile = {
        id: 'usr_local_' + Math.random().toString(36).substring(2, 9),
        name: emailOrPhone.includes('@') ? emailOrPhone.split('@')[0] : 'Tadbirkor',
        emailOrPhone: emailOrPhone.trim(),
        businessCategory: 'cafe',
        role: 'owner',
        plan: 'free',
        createdAt: new Date().toISOString(),
      };
      persistSession({ user: fallbackUser, token: null, isGuest: false, isOfflineDemo: true });
      set({
        user: fallbackUser,
        token: null,
        isAuthenticated: true,
        isGuest: false,
        isOfflineDemo: true,
      });
      return { success: true };
    }
  },

  register: async (name, emailOrPhone, password, businessCategory) => {
    if (!name.trim()) {
      return { success: false, error: 'Ismingiz yoki kompaniya nomini kiriting' };
    }
    if (!emailOrPhone.trim()) {
      return { success: false, error: 'Email yoki telefon raqamini kiriting' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'Parol kamida 6 belgidan iborat bo‘lishi kerak' };
    }

    try {
      const res = await apiRequest<BackendAuthResponse>('/api/v1/auth/register', {
        method: 'POST',
        body: {
          name: name.trim(),
          email_or_phone: emailOrPhone.trim(),
          password,
          business_category: businessCategory || 'cafe',
          role: 'owner',
        },
        auth: false,
        timeoutMs: 4500,
      });

      persistSession({
        user: res.user,
        token: res.access_token,
        isGuest: false,
        isOfflineDemo: false,
      });

      set({
        user: res.user,
        token: res.access_token,
        isAuthenticated: true,
        isGuest: false,
        isOfflineDemo: false,
      });
      return { success: true };
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        return { success: false, error: err.detail };
      }

      // Backend unreachable -> graceful local fallback
      const fallbackUser: UserProfile = {
        id: 'usr_local_' + Math.random().toString(36).substring(2, 9),
        name: name.trim(),
        emailOrPhone: emailOrPhone.trim(),
        businessCategory: businessCategory || 'cafe',
        role: 'owner',
        plan: 'free',
        createdAt: new Date().toISOString(),
      };
      persistSession({ user: fallbackUser, token: null, isGuest: false, isOfflineDemo: true });
      set({
        user: fallbackUser,
        token: null,
        isAuthenticated: true,
        isGuest: false,
        isOfflineDemo: true,
      });
      return { success: true };
    }
  },

  loginWithSocial: async (provider) => {
    // OAuth provider integration placeholder (falls back to guest/quick session cleanly)
    const socialUser: UserProfile = {
      id: `usr_${provider}_` + Math.random().toString(36).substring(2, 9),
      name: provider === 'google' ? 'Google Foydalanuvchisi' : 'Telegram Tadbirkor',
      emailOrPhone: provider === 'google' ? 'user@gmail.com' : '+998901234567',
      businessCategory: 'cafe',
      role: 'owner',
      plan: 'free',
      createdAt: new Date().toISOString(),
    };

    persistSession({ user: socialUser, token: null, isGuest: false, isOfflineDemo: true });
    set({
      user: socialUser,
      token: null,
      isAuthenticated: true,
      isGuest: false,
      isOfflineDemo: true,
    });
  },

  continueAsGuest: () => {
    const guestUser: UserProfile = {
      id: 'guest_' + Math.random().toString(36).substring(2, 9),
      name: 'Mehmon',
      emailOrPhone: 'guest@makonsense.uz',
      businessCategory: 'cafe',
      role: 'analyst',
      plan: 'free',
      createdAt: new Date().toISOString(),
    };

    persistSession({ user: guestUser, token: null, isGuest: true, isOfflineDemo: false });
    set({
      user: guestUser,
      token: null,
      isAuthenticated: true,
      isGuest: true,
      isOfflineDemo: false,
    });
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isGuest: false,
      isOfflineDemo: false,
    });
  },
}));
