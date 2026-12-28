import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  ArrowLeft,
  Moon,
  Sun,
  User,
  LogOut,
  ChevronDown,
  Bookmark,
  Trash2,
  GitCompare,
  Plus,
  Zap,
  SlidersHorizontal,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useBillingStore } from '../../store/useBillingStore';
import { useT } from '../../store/useLanguageStore';
import { SearchBar } from '../ui/SearchBar';
import { initThemeFromStorage, toggleThemeWithoutSmear } from '../../utils/themeUtils';

export const Header: React.FC = () => {
  const {
    generateAuditReport,
    setCurrentView,
    setWorkspaceMode,
    basemapMode,
    setBasemapMode,
    savedLocations,
    saveCurrentLocation,
    removeSavedLocation,
    setSelectedCoords,
    setCategory,
    setCompareCoords,
    setActiveSidebarTab,
    resetOnboarding,
  } = useAnalyticsStore();
  const { user, isGuest, logout, setAuthMode } = useAuthStore();
  const { isProUser, getRemainingScans, freeDailyScanLimit, openPaywall } = useBillingStore();
  const { lang, t, toggleLang } = useT();

  const isPro = isProUser();
  const remainingScans = getRemainingScans();

  const [isDark, setIsDark] = useState(() => initThemeFromStorage());
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [savedMenuOpen, setSavedMenuOpen] = useState(false);
  const savedRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (savedRef.current && !savedRef.current.contains(e.target as Node)) {
        setSavedMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSavedMenuOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    window.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      window.removeEventListener('keydown', onEscape);
    };
  }, []);

  const toggleTheme = () => {
    const nextDark = toggleThemeWithoutSmear(!isDark);
    setIsDark(nextDark);
    if (basemapMode !== 'satellite') {
      setBasemapMode(nextDark ? 'dark' : 'light');
    }
  };

  return (
    <header className="fixed top-3 sm:top-3.5 left-3 right-3 sm:left-4 sm:right-4 z-30 pointer-events-none">
      <div className="mx-auto flex items-center justify-between gap-2.5 sm:gap-3">
        {/* ISLAND 1 (LEFT): QUIET CABINET BACK + BRAND */}
        <div className="pointer-events-auto h-[46px] sm:h-[48px] pl-1.5 pr-3 sm:px-3 rounded-full spatial-glass-pill flex items-center gap-2 shrink-0 select-none">
          <button
            type="button"
            onClick={() => setWorkspaceMode('home')}
            title="Kabinetga qaytish"
            aria-label="Kabinetga qaytish"
            className="press-scale flex items-center gap-1.5 h-[34px] px-2.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.11] border border-black/[0.06] dark:border-white/[0.08] text-[#111312] dark:text-[#F4F4F5] text-xs font-medium group cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#5C635F] dark:text-[#A1A1AA] group-hover:-translate-x-0.5 transition-transform duration-150" />
            <span className="hidden lg:inline">{t.navCabinet}</span>
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('landing')}
            className="flex items-center gap-1.5 cursor-pointer group"
          >
            <img
              src="/brand/logo_icon.png"
              alt="MakonSense"
              className="h-[20px] sm:h-[22px] w-auto object-contain dark:hidden"
            />
            <img
              src="/brand/logo_icon_white.png"
              alt="MakonSense"
              className="h-[20px] sm:h-[22px] w-auto object-contain hidden dark:block"
            />
            <span className="font-bold text-xs sm:text-[13px] tracking-tight text-[#111312] dark:text-[#F4F4F5]">
              MakonSense
            </span>
          </button>
        </div>

        {/* ISLAND 2 (CENTER): FOCUSED SEARCH BAR ONLY */}
        <div className="pointer-events-auto hidden sm:flex items-center h-[48px] px-2 rounded-full spatial-glass-pill flex-1 min-w-[220px] max-w-lg">
          <div className="flex-1 min-w-0">
            <SearchBar />
          </div>
        </div>

        {/* ISLAND 3 (RIGHT): ESSENTIAL ACTIONS ONLY (Saved, PDF, Theme, Profile) */}
        <div className="pointer-events-auto h-[46px] sm:h-[48px] px-1.5 sm:px-2 rounded-full spatial-glass-pill flex items-center gap-1.5 shrink-0">
          {/* Saved Locations Dropdown */}
          <div ref={savedRef} className="relative select-none">
            <button
              type="button"
              onClick={() => setSavedMenuOpen(!savedMenuOpen)}
              title="Saqlangan manzillar"
              aria-label="Saqlangan manzillar ro'yxati"
              aria-expanded={savedMenuOpen}
              className="press-scale flex items-center gap-1.5 h-[34px] px-2.5 rounded-full bg-black/[0.035] dark:bg-white/[0.05] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] border border-black/[0.06] dark:border-white/[0.08] text-[#111312] dark:text-[#F4F4F5] text-xs font-medium cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#5C635F] dark:text-[#A1A1AA]" />
              <span className="font-mono tabular-nums text-[10.5px] font-bold">
                {savedLocations.length}
              </span>
            </button>

            {savedMenuOpen && (
              <div className="popover-origin-tr apple-glass-dropdown absolute right-0 mt-2.5 w-80 rounded-[22px] overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA]">
                      Saqlangan manzillar
                    </div>
                    <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399]">
                      Tezkor o‘tish va solishtirish
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveCurrentLocation()}
                    className="press-scale flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-[10px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Saqlash</span>
                  </button>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                  {savedLocations.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-[#6B726E]">
                      Hozircha saqlangan manzillar yo‘q.
                    </div>
                  ) : (
                    savedLocations.map((loc) => (
                      <div
                        key={loc.id}
                        onClick={() => {
                          setCategory(loc.category);
                          setSelectedCoords(loc.coordinates, { autoRun: true });
                          setSavedMenuOpen(false);
                        }}
                        className="px-4 py-2.5 hover:bg-black/[0.035] dark:hover:bg-white/[0.05] flex items-center justify-between gap-2 cursor-pointer group transition-colors duration-150"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#111312] dark:text-[#FAFAFA] truncate">
                            {loc.name}
                          </div>
                          <div className="text-[10px] text-[#6B726E] dark:text-[#8E9399] truncate mt-0.5">
                            {loc.district}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-mono tabular-nums font-bold px-1.5 py-0.5 rounded bg-[#0E9F6E]/[0.12] text-[#057A55] dark:text-[#34D399]">
                            {loc.score.toFixed(1)}
                          </span>
                          <button
                            type="button"
                            aria-label={`${loc.name} manzilini solishtirish`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setCompareCoords(loc.coordinates);
                              setActiveSidebarTab('compare');
                              setSavedMenuOpen(false);
                            }}
                            title="B nuqta sifatida solishtirish"
                            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#6B726E] hover:text-[#111312] dark:hover:text-white cursor-pointer"
                          >
                            <GitCompare className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`${loc.name} manzilini o'chirish`}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeSavedLocation(loc.id);
                            }}
                            title="O‘chirish"
                            className="p-1 rounded hover:bg-rose-500/15 text-[#6B726E] hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Language Switcher (UZ / RU — visible on both mobile and desktop) */}
          <button
            type="button"
            onClick={toggleLang}
            title={lang === 'uz' ? 'Русский язык' : 'O‘zbek tili'}
            aria-label={lang === 'uz' ? 'Rus tiliga o‘tish' : 'O‘zbek tiliga o‘tish'}
            className="press-scale flex h-[34px] px-2 sm:px-2.5 rounded-full bg-black/[0.035] dark:bg-white/[0.05] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] border border-black/[0.06] dark:border-white/[0.08] items-center justify-center font-mono text-[10.5px] font-bold uppercase text-[#525855] dark:text-[#D4D4D8] cursor-pointer select-none"
          >
            {lang.toUpperCase()}
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
            aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
            className="press-scale w-[34px] h-[34px] rounded-full bg-black/[0.035] dark:bg-white/[0.05] hover:bg-black/[0.07] dark:hover:bg-white/[0.1] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#525855] dark:text-[#D4D4D8] cursor-pointer select-none"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          {/* Primary PDF Audit Action */}
          <button
            type="button"
            aria-label="PDF Audit hisobotini yaratish"
            title="PDF Audit hisobotini yaratish"
            onClick={() => generateAuditReport()}
            className="press-scale flex items-center justify-center gap-1.5 h-[34px] w-[34px] sm:w-auto sm:px-3.5 rounded-full bg-[#111312] dark:bg-[#F4F4F5] hover:opacity-90 text-white dark:text-[#0A0B0C] font-semibold text-xs cursor-pointer select-none"
          >
            <FileText className="w-3.5 h-3.5 opacity-85" />
            <span className="hidden md:inline">{t.navPdfAudit}</span>
          </button>

          {/* Profile Dropdown (Houses Quota, Pro Plan, Onboarding & Logout cleanly) */}
          {user ? (
            <div ref={userRef} className="relative select-none">
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-expanded={userMenuOpen}
                aria-label="Foydalanuvchi profili menyusi"
                className="press-scale flex items-center gap-1.5 h-[34px] pl-1 pr-2 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.11] border border-black/[0.06] dark:border-white/[0.08] cursor-pointer"
              >
                <div className="w-6 h-6 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] flex items-center justify-center font-bold text-[10px]">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <ChevronDown size={12} className="text-[#6B726E] hidden sm:block" />
              </button>

              {userMenuOpen && (
                <div className="popover-origin-tr apple-glass-dropdown absolute right-0 mt-2.5 w-56 rounded-[20px] p-2 z-50 space-y-1">
                  <div className="px-3 py-2 border-b border-black/[0.06] dark:border-white/[0.07]">
                    <div className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA] truncate">
                      {user.name}
                    </div>
                    <div className="text-[11px] text-[#6B726E] dark:text-[#8E9399] truncate">
                      {user.emailOrPhone}
                    </div>
                  </div>

                  {/* Quota & Plan Row inside Profile Menu */}
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      openPaywall(isPro ? 'pro_annual' : 'pro_monthly');
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.05] rounded-xl cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-[#111312] dark:text-[#E4E4E7]">
                      <Zap className="w-3.5 h-3.5 text-[#0E9F6E]" />
                      <span>{isPro ? 'PRO tarif faol' : 'Bugungi limit'}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#0E9F6E]">
                      {isPro ? 'PRO' : `${remainingScans}/${freeDailyScanLimit}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      resetOnboarding();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#525855] dark:text-[#D4D4D8] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] rounded-xl cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Soha va hududni sozlash</span>
                  </button>

                  {isGuest && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setAuthMode('register');
                        setCurrentView('auth');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#0E9F6E] font-semibold hover:bg-[#0E9F6E]/10 rounded-xl cursor-pointer"
                    >
                      <User size={14} />
                      <span>Ro‘yxatdan o‘tish</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setUserMenuOpen(false);
                      setCurrentView('landing');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 dark:text-rose-400 font-semibold hover:bg-rose-500/10 rounded-xl cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Chiqish</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setCurrentView('auth');
              }}
              className="press-scale flex items-center gap-1.5 h-[34px] px-3 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.11] border border-black/[0.06] dark:border-white/[0.08] text-[#111312] dark:text-[#F4F4F5] text-xs font-semibold cursor-pointer select-none"
            >
              <User size={13} className="text-[#5C635F] dark:text-[#A1A1AA]" />
              <span>Kirish</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="sm:hidden mt-2 pointer-events-auto spatial-glass-pill rounded-full p-1">
        <SearchBar />
      </div>
    </header>
  );
};

export default Header;
