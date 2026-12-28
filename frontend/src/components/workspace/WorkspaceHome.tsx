import React, { useMemo, useState } from 'react';
import {
  Map,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  FileText,
  Trash2,
  Sun,
  Moon,
  LogOut,
  SlidersHorizontal,
  Coffee,
  Pill,
  ShoppingCart,
  GraduationCap,
  ShoppingBag,
  Sparkles,
  StickyNote,
  DollarSign,
  GitCompare,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useBillingStore } from '../../store/useBillingStore';
import { useT } from '../../store/useLanguageStore';
import { scanTopHotspots } from '../../utils/clientSpatialEngine';
import { getCategoryLabelUz } from '../../utils/categoryLabels';
import { initThemeFromStorage, toggleThemeWithoutSmear } from '../../utils/themeUtils';
import { BusinessCategory, Coordinates, DealStatus } from '../../types';

const DEAL_STATUS_OPTIONS: { id: DealStatus; label: string; pillClass: string }[] = [
  {
    id: 'reviewing',
    label: 'Ko‘rilmoqda',
    pillClass: 'bg-black/[0.06] dark:bg-white/[0.08] text-[#525855] dark:text-[#A1A1AA]',
  },
  {
    id: 'negotiating',
    label: 'Muzokara',
    pillClass: 'bg-amber-500/[0.12] text-amber-700 dark:text-amber-400',
  },
  {
    id: 'selected',
    label: 'Tanlandi',
    pillClass: 'bg-[#0E9F6E]/[0.12] text-[#057A55] dark:text-[#34D399]',
  },
  {
    id: 'rejected',
    label: 'Rad etildi',
    pillClass: 'bg-rose-500/[0.12] text-rose-600 dark:text-rose-400',
  },
];

const CATEGORY_CHIPS: { id: BusinessCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'cafe', label: 'Kafe', icon: <Coffee className="w-3.5 h-3.5" /> },
  { id: 'pharmacy', label: 'Dorixona', icon: <Pill className="w-3.5 h-3.5" /> },
  { id: 'supermarket', label: 'Market', icon: <ShoppingCart className="w-3.5 h-3.5" /> },
  { id: 'school', label: 'Ta’lim', icon: <GraduationCap className="w-3.5 h-3.5" /> },
  { id: 'retail', label: 'Chakana', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
];

const SATELLITE_THUMBS = [
  '/images/sat-mirobod.jpg',
  '/images/sat-chilonzor.jpg',
  '/images/sat-yunusobod.jpg',
  '/images/sat-shayxontohur.jpg',
  '/images/sat-ulugbek.jpg',
];

export const WorkspaceHome: React.FC = () => {
  const {
    category,
    setCategory,
    savedLocations,
    updateSavedLocationMeta,
    removeSavedLocation,
    setSelectedCoords,
    setCompareCoords,
    setActiveSidebarTab,
    clearSelectedPoint,
    setWorkspaceMode,
    setCurrentView,
    generateAuditReport,
    resetOnboarding,
  } = useAnalyticsStore();
  const { user, isGuest, logout, setAuthMode } = useAuthStore();
  const { isProUser, getRemainingScans, freeDailyScanLimit, openPaywall } = useBillingStore();
  const { lang, t, toggleLang } = useT();

  const [isDark, setIsDark] = useState(() => initThemeFromStorage());
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | DealStatus>('all');

  const filteredSavedLocations = useMemo(() => {
    if (statusFilter === 'all') return savedLocations;
    return savedLocations.filter((loc) => (loc.dealStatus || 'reviewing') === statusFilter);
  }, [savedLocations, statusFilter]);

  const compareAgainstPrimary = (locB: typeof savedLocations[number]) => {
    const primary = savedLocations.find((item) => item.id !== locB.id) || locB;
    if (locB.category !== category) {
      setCategory(locB.category);
    }
    setSelectedCoords(primary.coordinates, { autoRun: true });
    setCompareCoords(locB.coordinates);
    setActiveSidebarTab('compare');
    setWorkspaceMode('map');
  };

  const isPro = isProUser();
  const remainingScans = getRemainingScans();

  const handleToggleTheme = () => {
    const next = toggleThemeWithoutSmear(!isDark);
    setIsDark(next);
  };

  const curatedCards = useMemo(() => {
    const topSpots = scanTopHotspots(category, 500)
      .filter((s) => !s.name.toLowerCase().includes('amir temur'))
      .slice(0, 3);
    return topSpots.map((spot, idx) => ({
      id: spot.id,
      name: spot.name,
      district: spot.district,
      image: SATELLITE_THUMBS[idx % SATELLITE_THUMBS.length],
      coords: spot.coordinates,
      note: spot.highlightReason,
      score: spot.score,
      revRange: `${spot.monthlyRevenueRange}/oy`,
      payback: spot.region,
    }));
  }, [category]);

  const openLocationInMap = (coords: Coordinates, cat?: BusinessCategory) => {
    if (cat && cat !== category) {
      setCategory(cat);
    }
    setSelectedCoords(coords);
    setWorkspaceMode('map');
  };

  const openLocationPdf = (coords: Coordinates, cat?: BusinessCategory) => {
    if (cat && cat !== category) {
      setCategory(cat);
    }
    setSelectedCoords(coords, { autoRun: true });
    setWorkspaceMode('map');
    setTimeout(() => generateAuditReport(), 80);
  };

  const firstName = user?.name && user.name !== 'Mehmon' ? user.name.split(' ')[0] : null;

  return (
    <div className="min-h-screen w-full bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] font-sans">
      {/* Calm Minimal Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-black/[0.07] dark:border-white/[0.07] bg-[#ECEEEB]/90 dark:bg-[#0A0B0C]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand + Mode Switch */}
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setCurrentView('landing')}
              className="flex items-center gap-2 cursor-pointer"
            >
              <img
                src="/brand/logo_icon.png"
                alt="MakonSense"
                className="h-6 w-auto object-contain dark:hidden"
              />
              <img
                src="/brand/logo_icon_white.png"
                alt="MakonSense"
                className="h-6 w-auto object-contain hidden dark:block"
              />
              <span className="font-bold text-sm tracking-tight">MakonSense</span>
            </button>

            <nav
              aria-label="Ish maydoni rejimlari"
              className="hidden sm:flex items-center p-1 rounded-full bg-[#F5F6F5]/90 dark:bg-[#131517] border border-black/[0.08] dark:border-white/[0.09]"
            >
              <button
                type="button"
                className="px-3.5 py-1 rounded-full text-xs font-semibold bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm cursor-default"
              >
                {t.navCabinet}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearSelectedPoint();
                  setWorkspaceMode('map');
                }}
                className="px-3.5 py-1 rounded-full text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
              >
                {t.navMap}
              </button>
            </nav>
          </div>

          {/* Right: Quiet Utility Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              title={lang === 'uz' ? 'Русский язык' : 'O‘zbek tili'}
              className="h-9 px-2.5 rounded-full bg-black/[0.04] hover:bg-black/[0.07] dark:bg-white/[0.04] dark:hover:bg-white/[0.08] font-mono text-[11px] font-bold uppercase text-[#525855] dark:text-[#D4D4D8] transition-colors cursor-pointer"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={resetOnboarding}
              title="Soha va hududni qayta sozlash"
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white bg-black/[0.04] hover:bg-black/[0.07] dark:bg-white/[0.04] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Sozlash</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
              className="w-9 h-9 rounded-full bg-black/[0.04] hover:bg-black/[0.07] dark:bg-white/[0.04] dark:hover:bg-white/[0.08] flex items-center justify-center text-[#525855] dark:text-[#A1A1AA] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user && !isGuest ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setCurrentView('landing');
                }}
                title="Tizimdan chiqish"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-rose-600 dark:hover:text-rose-400 bg-black/[0.04] dark:bg-white/[0.04] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Chiqish</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setCurrentView('auth');
                }}
                className="h-9 px-3.5 rounded-full text-xs font-semibold bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] transition-colors cursor-pointer"
              >
                Kirish
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Executive Workspace Content */}
      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-12">
        {/* 1. Greeting + Primary Map CTA */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-[#6B726E] dark:text-[#8E9399]">
              Ish maydoni · {getCategoryLabelUz(category)}
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#111312] dark:text-[#FAFAFA]">
              {firstName ? `Xush kelibsiz, ${firstName}` : 'Joylashuv tahlili kabineti'}
            </h1>
            <p className="mt-1.5 text-sm text-[#5C635F] dark:text-[#9CA3AF] max-w-xl">
              Saqlangan nuqtalaringizni solishtiring yoki interaktiv xaritada yangi manzilni tekshiring.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              clearSelectedPoint();
              setWorkspaceMode('map');
            }}
            className="h-11 px-6 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer shrink-0 self-start md:self-auto"
          >
            <Map className="w-4 h-4" />
            <span>Xaritani ochish</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* 2. Quiet Hairline Summary Strip + Category Switcher */}
        <section className="py-5 border-y border-black/[0.08] dark:border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="grid grid-cols-3 divide-x divide-black/[0.08] dark:divide-white/[0.08] max-w-lg w-full">
            <div className="pr-5">
              <div className="text-[11px] text-[#6B726E] dark:text-[#8E9399]">Saqlangan joylar</div>
              <div className="text-lg font-bold font-mono tabular-nums mt-0.5">
                {savedLocations.length}
              </div>
            </div>
            <div className="px-5">
              <div className="text-[11px] text-[#6B726E] dark:text-[#8E9399]">Bugungi limit</div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-lg font-bold font-mono tabular-nums">
                  {isPro ? 'PRO' : `${remainingScans}/${freeDailyScanLimit}`}
                </span>
                {!isPro && (
                  <button
                    type="button"
                    onClick={() => openPaywall('pro_monthly')}
                    className="text-[10.5px] font-semibold text-[#0E9F6E] hover:underline cursor-pointer"
                  >
                    Oshirish
                  </button>
                )}
              </div>
            </div>
            <div className="pl-5">
              <div className="text-[11px] text-[#6B726E] dark:text-[#8E9399]">Faol soha</div>
              <div className="text-sm font-semibold mt-1 truncate">
                {getCategoryLabelUz(category)}
              </div>
            </div>
          </div>

          {/* Clean Inline Business Category Switcher */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Biznes toifasi">
            {CATEGORY_CHIPS.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C]'
                      : 'bg-[#F5F6F5] dark:bg-[#131517] text-[#5C635F] dark:text-[#9CA3AF] border border-black/[0.08] dark:border-white/[0.08] hover:text-[#111312] dark:hover:text-white'
                  }`}
                >
                  {c.icon}
                  <span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Curated Satellite Recommendations for Active Category */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#111312] dark:text-[#FAFAFA]">
                {getCategoryLabelUz(category)} uchun tavsiya etilgan hududlar
              </h2>
              <p className="text-xs text-[#6B726E] dark:text-[#8E9399] mt-0.5">
                Istalgan kartani bosing — xarita aynan shu nuqta tahlilini ochadi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {curatedCards.map((spot) => (
              <div
                key={spot.id}
                onClick={() => openLocationInMap(spot.coords)}
                className="group rounded-[20px] overflow-hidden bg-[#F5F6F5] dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/25 dark:hover:border-white/25 transition-all cursor-pointer flex flex-col"
              >
                {/* Real Satellite Aerial Thumbnail */}
                <div className="relative h-36 bg-[#141618] overflow-hidden">
                  <img
                    src={spot.image}
                    alt={`${spot.name} sputnik ko‘rinishi`}
                    className="w-full h-full object-cover brightness-[0.84] contrast-[1.06] saturate-[0.68] dark:brightness-[0.5] dark:contrast-[1.15] dark:saturate-[0.28] transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />

                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#111312]/80 backdrop-blur-md border border-white/15 text-white font-mono text-xs font-bold">
                    {spot.score.toFixed(1)}
                  </div>

                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                    <div className="min-w-0">
                      <div className="text-[11px] text-white/75 truncate">{spot.district}</div>
                      <div className="text-sm font-bold truncate">{spot.name}</div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-white/80 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>

                {/* Concise Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <p className="text-xs text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">
                    {spot.note}
                  </p>
                  <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="font-semibold text-[#111312] dark:text-[#FAFAFA]">
                      {spot.revRange}
                    </span>
                    <span className="text-[#6B726E] dark:text-[#8E9399] truncate">{spot.payback}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. User's Saved Locations Shortlist */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold tracking-tight text-[#111312] dark:text-[#FAFAFA]">
                {t.workspaceSavedTitle}
              </h2>
              {savedLocations.length > 0 && (
                <span className="text-xs font-mono text-[#6B726E] dark:text-[#8E9399]">
                  ({filteredSavedLocations.length}/{savedLocations.length})
                </span>
              )}
            </div>

            {savedLocations.length > 0 && (
              <div className="flex items-center gap-1 bg-[#F5F6F5]/90 dark:bg-[#131517] border border-black/[0.08] dark:border-white/[0.09] p-1 rounded-full overflow-x-auto no-scrollbar">
                {[
                  { id: 'all' as const, label: 'Barchasi' },
                  { id: 'reviewing' as const, label: 'Ko‘rilmoqda' },
                  { id: 'negotiating' as const, label: 'Muzokara' },
                  { id: 'selected' as const, label: 'Tanlandi' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      statusFilter === f.id
                        ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-sm'
                        : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {savedLocations.length === 0 ? (
            <div className="rounded-[20px] bg-[#F5F6F5] dark:bg-[#111315] border border-dashed border-black/[0.14] dark:border-white/[0.12] p-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-black/[0.05] dark:bg-white/[0.06] mx-auto flex items-center justify-center text-[#5C635F] dark:text-[#9CA3AF]">
                <Bookmark className="w-4 h-4" />
              </div>
              <div className="text-sm font-semibold">Hozircha saqlangan manzillar yo‘q</div>
              <p className="text-xs text-[#5C635F] dark:text-[#9CA3AF] max-w-sm mx-auto">
                Xaritada o‘zingizga ma’qul nuqtani bosing va keyinroq taqqoslash uchun saqlab qo‘ying.
              </p>
              <button
                type="button"
                onClick={() => setWorkspaceMode('map')}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Birinchi nuqtani tanlash</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSavedLocations.map((loc) => {
                const currentStatus: DealStatus = loc.dealStatus || 'reviewing';
                const statusMeta =
                  DEAL_STATUS_OPTIONS.find((o) => o.id === currentStatus) || DEAL_STATUS_OPTIONS[0];
                const isEditing = editingNoteId === loc.id;

                return (
                  <div
                    key={loc.id}
                    className="rounded-[20px] bg-[#F5F6F5] dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#6B726E] dark:text-[#8E9399] truncate">
                            {loc.district} · {getCategoryLabelUz(loc.category)}
                          </div>
                          <h3 className="text-sm font-bold text-[#111312] dark:text-[#FAFAFA] truncate mt-0.5">
                            {loc.name}
                          </h3>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#0E9F6E]/10 text-[#057A55] dark:text-[#34D399] font-mono text-xs font-bold shrink-0">
                          {loc.score.toFixed(1)}
                        </span>
                      </div>

                      {/* Deal Pipeline Status + Asking Rent Chip */}
                      <div className="flex items-center justify-between gap-2">
                        <select
                          aria-label={`${loc.name} holati`}
                          value={currentStatus}
                          onChange={(e) =>
                            updateSavedLocationMeta(loc.id, {
                              dealStatus: e.target.value as DealStatus,
                            })
                          }
                          className={`h-6 px-2 rounded-full text-[10.5px] font-semibold cursor-pointer focus:outline-none border border-transparent ${statusMeta.pillClass}`}
                        >
                          {DEAL_STATUS_OPTIONS.map((opt) => (
                            <option
                              key={opt.id}
                              value={opt.id}
                              className="bg-white dark:bg-[#141619] text-[#111312] dark:text-white"
                            >
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setEditingNoteId(isEditing ? null : loc.id)}
                          className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#5C635F] dark:text-[#8E9399] hover:text-[#111312] dark:hover:text-white cursor-pointer"
                        >
                          {loc.askingRentSqmUsd ? (
                            <span className="font-mono font-semibold text-[#111312] dark:text-[#E4E4E7]">
                              ${loc.askingRentSqmUsd}/m²
                            </span>
                          ) : (
                            <>
                              <StickyNote className="w-3 h-3" />
                              <span>{loc.note ? 'Izoh' : '+ Ijara / izoh'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {loc.note && !isEditing && (
                        <p
                          onClick={() => setEditingNoteId(loc.id)}
                          className="text-[11px] text-[#5C635F] dark:text-[#9CA3AF] bg-black/[0.03] dark:bg-white/[0.04] rounded-xl px-2.5 py-1.5 line-clamp-2 cursor-pointer"
                        >
                          {loc.note}
                        </p>
                      )}

                      {isEditing && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center gap-1.5">
                            <div className="relative flex-1">
                              <DollarSign className="w-3 h-3 text-[#6B726E] absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="number"
                                min={1}
                                max={500}
                                value={loc.askingRentSqmUsd ?? ''}
                                onChange={(e) =>
                                  updateSavedLocationMeta(loc.id, {
                                    askingRentSqmUsd: e.target.value ? Number(e.target.value) : null,
                                  })
                                }
                                placeholder="Ijara ($/m²)"
                                className="w-full h-8 pl-7 pr-2.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-xs font-mono focus:outline-none focus:border-black/30 dark:focus:border-white/30"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setEditingNoteId(null)}
                              className="h-8 px-2.5 rounded-lg bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-[11px] font-semibold cursor-pointer"
                            >
                              Saqlash
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={loc.note || ''}
                            onChange={(e) =>
                              updateSavedLocationMeta(loc.id, { note: e.target.value })
                            }
                            placeholder="Masalan: 1-qavat burchak, 40 kW elektr, egasi bilan 15-kunda uchrashuv..."
                            className="w-full p-2 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.08] dark:border-white/[0.1] text-[11px] resize-none focus:outline-none focus:border-black/30 dark:focus:border-white/30"
                          />
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openLocationInMap(loc.coordinates, loc.category)}
                          className="h-8 px-3 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                        >
                          <span>Xaritada</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openLocationPdf(loc.coordinates, loc.category)}
                          className="h-8 px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.06] hover:bg-black/[0.09] dark:hover:bg-white/[0.12] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3 h-3" />
                          <span>PDF</span>
                        </button>
                        {savedLocations.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => compareAgainstPrimary(loc)}
                            title="A/B taqqoslashda ochish"
                            className="h-8 px-2.5 rounded-full bg-black/[0.05] dark:bg-white/[0.06] hover:bg-black/[0.09] dark:hover:bg-white/[0.12] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <GitCompare className="w-3 h-3" />
                            <span>A/B</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeSavedLocation(loc.id)}
                        aria-label={`${loc.name} manzilini o‘chirish`}
                        className="p-1.5 rounded-lg text-[#737A76] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default WorkspaceHome;
