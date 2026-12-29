import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  AlertCircle,
  Check,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useT } from '../../store/useLanguageStore';
import { initThemeFromStorage, toggleThemeWithoutSmear } from '../../utils/themeUtils';
import { MakonWaveLoader } from '../ui/MakonLoader';

const AUTH_SATELLITE_PLATES = [
  {
    src: '/images/sat-mirobod.jpg',
    coords: '41.2975°N, 69.2765°E',
    label: 'MIROBOD',
  },
  {
    src: '/images/sat-yunusobod.jpg',
    coords: '41.3315°N, 69.2855°E',
    label: 'YUNUSOBOD',
  },
  {
    src: '/images/sat-chilonzor.jpg',
    coords: '41.2895°N, 69.2220°E',
    label: 'CHILONZOR',
  },
  {
    src: '/images/sat-ulugbek.jpg',
    coords: '41.3248°N, 69.3280°E',
    label: 'MIRZO ULUG‘BEK',
  },
] as const;

interface FieldErrors {
  name?: string;
  emailOrPhone?: string;
  password?: string;
}

function validateIdentifier(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'Email yoki telefon raqamingizni kiriting.';
  const looksEmail = v.includes('@');
  if (looksEmail) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      return 'Email manzili noto‘g‘ri ko‘rinadi (masalan: ism@domen.uz).';
    }
    return undefined;
  }
  const digits = v.replace(/[\s()+-]/g, '');
  if (!/^\d{9,15}$/.test(digits)) {
    return 'To‘g‘ri email yoki telefon raqami kiriting (masalan: +998 90 123 45 67).';
  }
  return undefined;
}

function formatUzPhoneIfNumeric(raw: string): string {
  // Never alter emails or inputs with letters
  if (/[a-zA-Z@]/.test(raw)) return raw;
  const digits = raw.replace(/\D/g, '');
  if (!digits.startsWith('998') || digits.length < 4) return raw;
  const d = digits.slice(0, 12);
  let out = '+998';
  if (d.length > 3) out += ' ' + d.slice(3, 5);
  if (d.length > 5) out += ' ' + d.slice(5, 8);
  if (d.length > 8) out += ' ' + d.slice(8, 10);
  if (d.length > 10) out += ' ' + d.slice(10, 12);
  return out;
}

export const AuthPage: React.FC = () => {
  const { setCurrentView, setWorkspaceMode } = useAnalyticsStore();
  const { lang, t } = useT();
  const isRu = lang === 'ru';
  const { authMode, setAuthMode, login, register, loginWithSocial, continueAsGuest } = useAuthStore();

  const [name, setName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authSuccess, setAuthSuccess] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | 'telegram' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<{ name?: boolean; emailOrPhone?: boolean; password?: boolean }>({});
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);

  const [isDark, setIsDark] = useState(() => initThemeFromStorage());

  // Pick a natural random Tashkent district satellite plate on mount
  const plate = useMemo(() => {
    const idx = Math.floor(Math.random() * AUTH_SATELLITE_PLATES.length);
    return AUTH_SATELLITE_PLATES[idx];
  }, []);

  const handleToggleTheme = () => {
    const next = toggleThemeWithoutSmear(!isDark);
    setIsDark(next);
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setAuthMode(nextMode);
    setFormError(null);
    setFieldErrors({});
    setTouched({});
    setRecoveryMode(false);
    setRecoverySent(false);
  };

  const validateField = (field: keyof FieldErrors, value: string): string | undefined => {
    if (field === 'name' && authMode === 'register') {
      if (value.trim().length < 2) return 'Ismingiz kamida 2 ta harfdan iborat bo‘lsin.';
    }
    if (field === 'emailOrPhone') {
      return validateIdentifier(value);
    }
    if (field === 'password') {
      if (value.length < 6) return 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak.';
    }
    return undefined;
  };

  const handleBlur = (field: keyof FieldErrors, value: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFieldErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idError = validateIdentifier(emailOrPhone);
    if (idError) {
      setTouched((prev) => ({ ...prev, emailOrPhone: true }));
      setFieldErrors((prev) => ({ ...prev, emailOrPhone: idError }));
      return;
    }
    setFieldErrors({});
    setRecoverySent(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors: FieldErrors = {
      name: authMode === 'register' ? validateField('name', name) : undefined,
      emailOrPhone: validateField('emailOrPhone', emailOrPhone),
      password: validateField('password', password),
    };

    if (nextErrors.name || nextErrors.emailOrPhone || nextErrors.password) {
      setTouched({ name: true, emailOrPhone: true, password: true });
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res =
        authMode === 'register'
          ? await register(name, emailOrPhone, password)
          : await login(emailOrPhone, password);

      if (!res.success) {
        setFormError(
          res.error ||
            (authMode === 'register'
              ? 'Ro‘yxatdan o‘tishda xatolik yuz berdi.'
              : 'Email/telefon yoki parol noto‘g‘ri.')
        );
        setLoading(false);
        return;
      }

      setAuthSuccess(true);
      await new Promise((resolve) => setTimeout(resolve, 340));
      setWorkspaceMode('home');
      setCurrentView('app');
    } catch {
      setFormError('Kutilmagan xatolik yuz berdi. Qaytadan urinib ko‘ring.');
    } finally {
      setLoading(false);
      setAuthSuccess(false);
    }
  };

  const handleSocialAuth = async (provider: 'google' | 'telegram') => {
    setLoading(true);
    setSocialLoading(provider);
    setFormError(null);
    try {
      await loginWithSocial(provider);
      setAuthSuccess(true);
      await new Promise((resolve) => setTimeout(resolve, 320));
      setWorkspaceMode('home');
      setCurrentView('app');
    } catch {
      setFormError('Ijtimoiy tarmoq orqali kirishda xatolik yuz berdi.');
    } finally {
      setLoading(false);
      setSocialLoading(null);
      setAuthSuccess(false);
    }
  };

  const handleGuest = () => {
    continueAsGuest();
    setWorkspaceMode('home');
    setCurrentView('app');
  };

  const isPasswordValid = password.length >= 6;

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full flex bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] font-sans selection:bg-[#0E9F6E]/20">
      {/* ========================================================= */}
      {/* LEFT PANEL: FIXED VIEWPORT SATELLITE PLATE (DESKTOP ONLY) */}
      {/* ========================================================= */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[48%] lg:h-screen lg:sticky lg:top-0 p-4 select-none shrink-0">
        <div className="relative w-full h-full rounded-[24px] overflow-hidden bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] flex flex-col justify-between p-8">
          {/* Real Nadir Satellite Aerial View of a Natural Tashkent District */}
          <img
            src={plate.src}
            alt={`${plate.label} hududi real sputnik ko‘rinishi`}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none brightness-[0.82] contrast-[1.06] saturate-[0.68] dark:brightness-[0.42] dark:contrast-[1.15] dark:saturate-[0.24]"
          />

          {/* Clean Top & Bottom Readability Scrims */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,11,12,0.52) 0%, rgba(10,11,12,0.12) 38%, rgba(10,11,12,0.28) 62%, rgba(10,11,12,0.82) 100%)',
            }}
          />

          {/* Top Brand Lockup */}
          <div className="relative z-10">
            <button
              type="button"
              onClick={() => setCurrentView('landing')}
              className="inline-flex items-center gap-2.5 cursor-pointer group"
            >
              <img
                src="/brand/logo_icon_white.png"
                alt="MakonSense"
                className="h-7 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
              />
              <span className="text-base font-bold tracking-tight text-white">MakonSense</span>
            </button>
          </div>

          {/* Bottom Quiet Editorial Statement (Single Focal Point, Zero Clutter) */}
          <div className="relative z-10 max-w-sm space-y-2.5">
            <div className="text-[11px] font-mono text-white/75">
              <span>{plate.coords} · {plate.label}</span>
            </div>
            <h2 className="text-2xl xl:text-[28px] font-bold tracking-[-0.03em] leading-[1.15] text-white">
              Aniq raqamlar bilan joylashuv tanlang.
            </h2>
            <p className="text-xs sm:text-[13px] text-white/70 leading-relaxed">
              O‘zbekiston bo‘ylab 524,000+ bino, piyoda oqimi va raqobatchilar tahlili.
            </p>
          </div>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* RIGHT PANEL: FOCUSED SINGLE-COLUMN AUTH FORM              */}
      {/* ========================================================= */}
      <main className="flex-1 min-h-screen lg:min-h-0 lg:h-screen lg:overflow-y-auto flex flex-col justify-between px-6 py-5 sm:px-10 sm:py-6">
        {/* Minimal Top Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setCurrentView('landing')}
            className="flex lg:hidden items-center gap-2 cursor-pointer"
          >
            <img
              src={isDark ? '/brand/logo_icon_white.png' : '/brand/logo_icon.png'}
              alt="MakonSense"
              className="h-6 w-auto object-contain"
            />
            <span className="font-bold text-sm tracking-tight">MakonSense</span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setCurrentView('landing')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium text-[#525855] dark:text-[#A1A1AA] hover:text-[#111312] dark:hover:text-white bg-black/[0.04] hover:bg-black/[0.07] dark:bg-white/[0.05] dark:hover:bg-white/[0.09] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Bosh sahifa</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
              className="w-9 h-9 rounded-full bg-black/[0.04] hover:bg-black/[0.07] dark:bg-white/[0.05] dark:hover:bg-white/[0.09] flex items-center justify-center text-[#525855] dark:text-[#A1A1AA] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Centered Form Container */}
        <div className="w-full max-w-[380px] mx-auto my-auto py-4">
          {recoveryMode ? (
            /* ---- Inline Password Recovery View (Replaces native alert()) ---- */
            <div>
              <button
                type="button"
                onClick={() => {
                  setRecoveryMode(false);
                  setRecoverySent(false);
                  setFieldErrors({});
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white mb-6 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kirishga qaytish</span>
              </button>

              <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.025em] text-[#111312] dark:text-[#FAFAFA]">
                Parolni tiklash
              </h1>
              <p className="mt-2 text-sm text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">
                Ro‘yxatdan o‘tgan email yoki telefon raqamingizni kiriting — tiklash yo‘riqnomasini yuboramiz.
              </p>

              {recoverySent ? (
                <div className="mt-6 p-4 rounded-2xl bg-[#F5F6F5] dark:bg-[#131517] border border-black/[0.08] dark:border-white/[0.08] space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#111312] dark:text-white">
                    <span className="w-5 h-5 rounded-full bg-[#0E9F6E]/15 text-[#0E9F6E] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>So‘rov qabul qilindi</span>
                  </div>
                  <p className="text-xs text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">
                    Agar <span className="font-mono text-[#111312] dark:text-white">{emailOrPhone}</span> tizimda
                    mavjud bo‘lsa, tiklash havolasi bir necha daqiqada yetib boradi.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryMode(false);
                      setRecoverySent(false);
                    }}
                    className="w-full h-10 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold cursor-pointer"
                  >
                    Kirish sahifasiga qaytish
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRecoverySubmit} noValidate className="mt-6 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="recovery-identifier"
                      className="block text-xs font-medium text-[#3F4542] dark:text-[#D4D4D8]"
                    >
                      Email yoki telefon
                    </label>
                    <input
                      id="recovery-identifier"
                      type="text"
                      autoComplete="username"
                      value={emailOrPhone}
                      onChange={(e) => {
                        setEmailOrPhone(e.target.value);
                        if (touched.emailOrPhone) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            emailOrPhone: validateField('emailOrPhone', e.target.value),
                          }));
                        }
                      }}
                      onBlur={(e) => handleBlur('emailOrPhone', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.emailOrPhone)}
                      aria-describedby={fieldErrors.emailOrPhone ? 'recovery-error' : undefined}
                      placeholder="ism@domen.uz yoki +998 90 123 45 67"
                      className={`w-full h-11 px-3.5 rounded-xl bg-[#F5F6F5] dark:bg-[#131517] border text-sm text-[#111312] dark:text-white placeholder:text-[#8E9590] dark:placeholder:text-[#52525B] focus:outline-none transition-colors ${
                        fieldErrors.emailOrPhone
                          ? 'border-rose-500/70 focus:border-rose-500'
                          : 'border-black/[0.1] dark:border-white/[0.1] focus:border-[#111312] dark:focus:border-white/35'
                      }`}
                    />
                    {fieldErrors.emailOrPhone && (
                      <p id="recovery-error" className="text-xs text-rose-600 dark:text-rose-400">
                        {fieldErrors.emailOrPhone}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Tiklash havolasini yuborish
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* ---- Primary Login / Register View ---- */
            <div>
              {/* Single Focused Header */}
              <div className="mb-5">
                <h1 className="text-2xl sm:text-[26px] font-bold tracking-[-0.025em] text-[#111312] dark:text-[#FAFAFA]">
                  {authMode === 'login' ? t.authLoginTitle : t.authRegisterTitle}
                </h1>
                <p className="mt-1 text-sm text-[#5C635F] dark:text-[#9CA3AF]">
                  {authMode === 'login' ? t.authLoginSub : t.authRegisterSub}
                </p>
              </div>

              {/* Clean Social Sign-In Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSocialAuth('google')}
                  className="h-10 px-3.5 rounded-xl bg-[#F5F6F5] dark:bg-[#131517] hover:bg-[#FAFAFA] dark:hover:bg-[#191C1F] border border-black/[0.09] dark:border-white/[0.1] text-xs sm:text-sm font-medium text-[#111312] dark:text-[#E4E4E7] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSocialAuth('telegram')}
                  className="h-10 px-3.5 rounded-xl bg-[#F5F6F5] dark:bg-[#131517] hover:bg-[#FAFAFA] dark:hover:bg-[#191C1F] border border-black/[0.09] dark:border-white/[0.1] text-xs sm:text-sm font-medium text-[#111312] dark:text-[#E4E4E7] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <svg className="w-4 h-4 fill-[#229ED9] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .37z" />
                  </svg>
                  <span>Telegram</span>
                </button>
              </div>

              {/* Quiet Hairline Divider */}
              <div className="relative my-4 flex items-center justify-center">
                <div className="w-full border-t border-black/[0.08] dark:border-white/[0.08]" />
                <span className="absolute bg-[#ECEEEB] dark:bg-[#0A0B0C] px-3 text-[11px] text-[#737A76] dark:text-[#71717A]">
                  yoki
                </span>
              </div>

              {/* Server-level Error Summary */}
              {formError && (
                <div
                  role="alert"
                  className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400 text-xs flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Single-Column Form with Top-Aligned Labels & On-Blur Inline Validation */}
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                {authMode === 'register' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-[#3F4542] dark:text-[#D4D4D8]"
                    >
                      Ismingiz
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (touched.name) {
                          setFieldErrors((prev) => ({ ...prev, name: validateField('name', e.target.value) }));
                        }
                      }}
                      onBlur={(e) => handleBlur('name', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'auth-name-error' : undefined}
                      placeholder="Alisher Karimov"
                      className={`w-full h-10 px-3.5 rounded-xl bg-[#F5F6F5] dark:bg-[#131517] border text-sm text-[#111312] dark:text-white placeholder:text-[#8E9590] dark:placeholder:text-[#52525B] focus:outline-none transition-colors ${
                        fieldErrors.name
                          ? 'border-rose-500/70 focus:border-rose-500'
                          : 'border-black/[0.1] dark:border-white/[0.1] focus:border-[#111312] dark:focus:border-white/35'
                      }`}
                    />
                    {fieldErrors.name && (
                      <p id="auth-name-error" className="text-xs text-rose-600 dark:text-rose-400">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="auth-identifier"
                    className="block text-xs font-medium text-[#3F4542] dark:text-[#D4D4D8]"
                  >
                    Email yoki telefon
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    autoComplete="username"
                    value={emailOrPhone}
                    onChange={(e) => {
                      const formatted = formatUzPhoneIfNumeric(e.target.value);
                      setEmailOrPhone(formatted);
                      if (touched.emailOrPhone) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          emailOrPhone: validateField('emailOrPhone', formatted),
                        }));
                      }
                    }}
                    onBlur={(e) => handleBlur('emailOrPhone', e.target.value)}
                    aria-invalid={Boolean(fieldErrors.emailOrPhone)}
                    aria-describedby={fieldErrors.emailOrPhone ? 'auth-identifier-error' : undefined}
                    placeholder="ism@domen.uz yoki +998 90 123 45 67"
                    className={`w-full h-10 px-3.5 rounded-xl bg-[#F5F6F5] dark:bg-[#131517] border text-sm text-[#111312] dark:text-white placeholder:text-[#8E9590] dark:placeholder:text-[#52525B] focus:outline-none transition-colors ${
                      fieldErrors.emailOrPhone
                        ? 'border-rose-500/70 focus:border-rose-500'
                        : 'border-black/[0.1] dark:border-white/[0.1] focus:border-[#111312] dark:focus:border-white/35'
                    }`}
                  />
                  {fieldErrors.emailOrPhone && (
                    <p id="auth-identifier-error" className="text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.emailOrPhone}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="auth-password"
                      className="text-xs font-medium text-[#3F4542] dark:text-[#D4D4D8]"
                    >
                      Parol
                    </label>
                    {authMode === 'login' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setRecoveryMode(true);
                          setFieldErrors({});
                          setFormError(null);
                        }}
                        className="text-xs text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        Unutdingizmi?
                      </button>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] transition-colors ${
                          isPasswordValid
                            ? 'text-[#0E9F6E] font-medium'
                            : 'text-[#737A76] dark:text-[#71717A]'
                        }`}
                      >
                        {isPasswordValid && <Check className="w-3 h-3" />}
                        <span>Kamida 6 ta belgi</span>
                      </span>
                    )}
                  </div>

                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (touched.password) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            password: validateField('password', e.target.value),
                          }));
                        }
                      }}
                      onBlur={(e) => handleBlur('password', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                      placeholder="••••••••"
                      className={`w-full h-10 pl-3.5 pr-11 rounded-xl bg-[#F5F6F5] dark:bg-[#131517] border text-sm text-[#111312] dark:text-white placeholder:text-[#8E9590] dark:placeholder:text-[#52525B] focus:outline-none transition-colors ${
                        fieldErrors.password
                          ? 'border-rose-500/70 focus:border-rose-500'
                          : 'border-black/[0.1] dark:border-white/[0.1] focus:border-[#111312] dark:focus:border-white/35'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#737A76] dark:text-[#71717A] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p id="auth-password-error" className="text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full h-10 mt-1 rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 active:scale-[0.99] transition-all cursor-pointer disabled:cursor-wait ${
                    authSuccess
                      ? 'bg-[#0E9F6E] text-white'
                      : 'bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] hover:opacity-90 disabled:opacity-85'
                  }`}
                >
                  {authSuccess ? (
                    <>
                      <Check className="w-4 h-4" strokeWidth={2.5} />
                      <span>{isRu ? 'Готово · Входим' : 'Tayyor · Kirilmoqda'}</span>
                    </>
                  ) : loading ? (
                    <>
                      <MakonWaveLoader />
                      <span>
                        {socialLoading === 'google'
                          ? isRu
                            ? 'Вход через Google...'
                            : 'Google orqali kirilmoqda...'
                          : socialLoading === 'telegram'
                          ? isRu
                            ? 'Вход через Telegram...'
                            : 'Telegram orqali kirilmoqda...'
                          : authMode === 'login'
                          ? isRu
                            ? 'Проверка данных...'
                            : 'Kirilmoqda...'
                          : isRu
                          ? 'Создание аккаунта...'
                          : 'Hisob yaratilmoqda...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {authMode === 'login'
                          ? isRu
                            ? 'Войти'
                            : 'Kirish'
                          : isRu
                          ? 'Создать аккаунт'
                          : 'Hisob yaratish'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Quiet Mode Switch + Guest Option */}
              <div className="mt-5 space-y-2.5 text-center">
                <p className="text-xs text-[#5C635F] dark:text-[#9CA3AF]">
                  {authMode === 'login' ? 'Hisobingiz yo‘qmi? ' : 'Allaqachon hisobingiz bormi? '}
                  <button
                    type="button"
                    onClick={() => switchMode(authMode === 'login' ? 'register' : 'login')}
                    className="font-semibold text-[#111312] dark:text-white hover:underline cursor-pointer"
                  >
                    {authMode === 'login' ? 'Ro‘yxatdan o‘tish' : 'Kirish'}
                  </button>
                </p>

                <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={handleGuest}
                    className="text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Ro‘yxatdan o‘tmasdan mehmon sifatida ko‘rish →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Subtle Spacer for Optical Vertical Centering */}
        <div className="h-4" aria-hidden="true" />
      </main>
    </div>
  );
};

export default AuthPage;
