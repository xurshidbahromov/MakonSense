import React from 'react';
import {
  MapPin,
  MousePointerClick,
  BarChart3,
  Lock,
  PanelRightClose,
  ChevronDown,
  Search,
  Layers,
  ArrowUpRight,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useBillingStore } from '../../store/useBillingStore';
import { BusinessCategory } from '../../types';

const CATEGORY_OPTIONS: { id: BusinessCategory; label: string }[] = [
  { id: 'cafe', label: 'Kafe & HoReCa' },
  { id: 'pharmacy', label: 'Dorixona' },
  { id: 'supermarket', label: 'Supermarket' },
  { id: 'school', label: 'Ta’lim markazi' },
  { id: 'retail', label: 'Chakana savdo' },
];

const RADII = [300, 500, 1000];

const QUICK_TEST_SPOTS = [
  { label: 'Mirobod · Oybek', coords: { latitude: 41.2975, longitude: 69.2765 } },
  { label: 'Chilonzor · Novza', coords: { latitude: 41.2895, longitude: 69.2220 } },
];

interface MapWelcomePanelProps {
  onCollapseDesktop?: () => void;
}

export const MapWelcomePanel: React.FC<MapWelcomePanelProps> = ({ onCollapseDesktop }) => {
  const { category, setCategory, radiusMeters, setRadiusMeters, setSelectedCoords } =
    useAnalyticsStore();
  const { user } = useAuthStore();
  const { isProUser, getRemainingScans, freeDailyScanLimit } = useBillingStore();

  const firstName = user?.name && user.name !== 'Mehmon' ? user.name.split(' ')[0] : null;
  const isPro = isProUser();
  const remainingScans = getRemainingScans();

  return (
    <div className="flex flex-col h-full">
      {/* Top Greeting Header */}
      <div className="p-4 sm:p-5 border-b border-black/[0.07] dark:border-white/[0.08] bg-white/25 dark:bg-white/[0.02] space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10.5px] font-mono text-[#6B726E] dark:text-[#8E9399]">
              <span>Sputnik tahlilga tayyor</span>
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-[-0.025em] text-[#111312] dark:text-[#FAFAFA]">
              {firstName ? `Xush kelibsiz, ${firstName}` : 'Joylashuvni tanlang'}
            </h2>
          </div>

          {onCollapseDesktop && (
            <button
              type="button"
              onClick={onCollapseDesktop}
              aria-label="Panelni yig‘ish va to‘liq xaritani ko‘rish"
              title="Panelni yig‘ish"
              className="hidden md:flex press-scale w-8 h-8 rounded-full border bg-black/[0.03] dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] text-[#6B726E] hover:text-[#111312] dark:hover:text-white items-center justify-center cursor-pointer shrink-0"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <p className="text-xs sm:text-[13px] text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">
          Sputnik xaritadan aniq bino yoki chorrahani belgilang, biznes parametrlarini sozlang va
          chuqur hududiy tahlilni ishga tushiring.
        </p>

        {/* Pre-Scan Category & Radius Row */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="relative flex-1 max-w-[175px]">
            <select
              aria-label="Biznes toifasi"
              value={category}
              onChange={(e) => setCategory(e.target.value as BusinessCategory)}
              className="w-full h-8 pl-2.5 pr-7 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-xs font-semibold text-[#111312] dark:text-[#F4F4F5] appearance-none cursor-pointer focus:outline-none focus:border-black/25 dark:focus:border-white/25"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option
                  key={opt.id}
                  value={opt.id}
                  className="bg-white dark:bg-[#141619] text-[#111312] dark:text-white"
                >
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6B726E] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
          </div>

          <div
            className="flex items-center gap-0.5 bg-black/[0.045] dark:bg-[#141619] border border-black/[0.06] dark:border-white/[0.08] p-0.5 rounded-full"
            role="group"
            aria-label="Tahlil radiusi"
          >
            {RADII.map((r) => {
              const isSelected = radiusMeters === r || (r === 1000 && radiusMeters === 800);
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setRadiusMeters(r)}
                  className={`press-scale px-2.5 py-1 rounded-full text-[10.5px] font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#111312] text-white dark:bg-[#F4F4F5] dark:text-[#0A0B0C] shadow-xs'
                      : 'text-[#6B726E] dark:text-[#8E9399] hover:text-[#111312] dark:hover:text-white'
                  }`}
                >
                  {r === 1000 ? '1km' : `${r}m`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrollable Guide Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5">
        {/* 3 Clear Steps */}
        <div className="space-y-3">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#6B726E] dark:text-[#8E9399] font-semibold">
            Qanday foydalaniladi
          </div>

          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
            <div className="py-3 first:pt-0 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] flex items-center justify-center text-[#111312] dark:text-[#F4F4F5] shrink-0 mt-0.5">
                <MousePointerClick className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#111312] dark:text-[#FAFAFA]">
                  1. Xaritadan nuqtani belgilang
                </div>
                <p className="text-[11.5px] text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed mt-0.5">
                  Sputnik tasvirini yaqinlashtirib, aniq bino yoki ko‘cha ustiga bosing yoxud
                  tepadagi qidiruvdan manzil kiriting.
                </p>
              </div>
            </div>

            <div className="py-3 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] flex items-center justify-center text-[#111312] dark:text-[#F4F4F5] shrink-0 mt-0.5">
                <BarChart3 className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#111312] dark:text-[#FAFAFA]">
                  2. Biznes formati va maydonni sozlang
                </div>
                <p className="text-[11.5px] text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed mt-0.5">
                  Yo‘nalish, qamrov radiusi hamda bino maydonini tanlab,{' '}
                  <span className="font-semibold text-[#111312] dark:text-white">Tahlilni boshlash</span>{' '}
                  tugmasi bilan hisob-kitobni ishga tushiring.
                </p>
              </div>
            </div>

            <div className="py-3 last:pb-0 flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-black/[0.05] dark:bg-white/[0.06] flex items-center justify-center text-[#111312] dark:text-[#F4F4F5] shrink-0 mt-0.5">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#111312] dark:text-[#FAFAFA]">
                  3. Asosiy va PRO tahlil natijalari
                </div>
                <p className="text-[11.5px] text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed mt-0.5">
                  <span className="font-semibold text-[#111312] dark:text-white">MakonScore™</span> va
                  tranzit ko‘rsatkichlarini bepul ko‘ring; moliya, raqobat va MakonAI hisobotini PRO
                  orqali oching.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Optional Quick-Start Example Chips */}
        <div className="spatial-glass-subcard rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#111312] dark:text-[#FAFAFA] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0E9F6E]" />
              <span>Yoki namunadan sinab ko‘ring</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_TEST_SPOTS.map((spot) => (
              <button
                key={spot.label}
                type="button"
                onClick={() => setSelectedCoords(spot.coords)}
                className="px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/[0.08] dark:hover:bg-white/[0.1] border border-black/[0.06] dark:border-white/[0.08] text-left flex items-center justify-between gap-1 text-[11.5px] font-medium text-[#111312] dark:text-[#E4E4E7] transition-colors cursor-pointer"
              >
                <span className="truncate">{spot.label}</span>
                <ArrowUpRight className="w-3 h-3 text-[#6B726E] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Quiet Utility Hints */}
        <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.07] space-y-2 text-[11px] text-[#6B726E] dark:text-[#8E9399]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Search className="w-3 h-3" />
              <span>Tezkor manzil qidirish</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.07] font-mono text-[10px]">
              ⌘K
            </kbd>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3 h-3" />
              <span>Qatlamlar va 3D ko‘rinish</span>
            </span>
            <span className="font-mono text-[10px]">Chap pastda</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Bugungi bepul tahlil limiti</span>
            <span className="font-mono font-semibold text-[#111312] dark:text-[#E4E4E7]">
              {isPro ? 'Cheksiz (PRO)' : `${remainingScans} / ${freeDailyScanLimit}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapWelcomePanel;
