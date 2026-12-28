import React, { useState } from 'react';
import {
  Coffee,
  Pill,
  ShoppingCart,
  GraduationCap,
  ShoppingBag,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useAuthStore } from '../../store/useAuthStore';
import { BusinessCategory, Coordinates } from '../../types';
import { toggleThemeWithoutSmear, useIsDarkTheme } from '../../utils/themeUtils';

const CATEGORY_OPTIONS: {
  id: BusinessCategory;
  title: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'cafe',
    title: 'Kafe va Restoran',
    desc: 'Qahvaxona, fast-food, bakery',
    icon: <Coffee className="w-4 h-4" />,
  },
  {
    id: 'pharmacy',
    title: 'Dorixona va Klinika',
    desc: '24/7 dorixona, tibbiy markaz',
    icon: <Pill className="w-4 h-4" />,
  },
  {
    id: 'supermarket',
    title: 'Supermarket / Do‘kon',
    desc: 'Oziq-ovqat, minimarket',
    icon: <ShoppingCart className="w-4 h-4" />,
  },
  {
    id: 'school',
    title: 'Ta’lim markazi',
    desc: 'Til kursi, IT akademiya, maktab',
    icon: <GraduationCap className="w-4 h-4" />,
  },
  {
    id: 'retail',
    title: 'Chakana savdo',
    desc: 'Kiyim, elektronika, xizmatlar',
    icon: <ShoppingBag className="w-4 h-4" />,
  },
];

const REGION_PRESETS: {
  id: string;
  title: string;
  subtitle: string;
  coords: Coordinates;
}[] = [
  {
    id: 'mirobod',
    title: 'Mirobod · Toshkent',
    subtitle: 'Oybek va Mirabad Ave atrofi',
    coords: { latitude: 41.2975, longitude: 69.2765 },
  },
  {
    id: 'chilonzor',
    title: 'Chilonzor · Toshkent',
    subtitle: 'Novza va Bunyodkor yo‘lagi',
    coords: { latitude: 41.2895, longitude: 69.2220 },
  },
  {
    id: 'yunusobod',
    title: 'Yunusobod · Toshkent',
    subtitle: 'Bodomzor va Minor kvartali',
    coords: { latitude: 41.3315, longitude: 69.2855 },
  },
  {
    id: 'samarkand',
    title: 'Samarqand',
    subtitle: 'Markaziy savdo ko‘chalari',
    coords: { latitude: 39.6542, longitude: 66.9597 },
  },
  {
    id: 'bukhara',
    title: 'Buxoro',
    subtitle: 'Shahar markazi va sayyohlik',
    coords: { latitude: 39.7747, longitude: 64.4286 },
  },
  {
    id: 'fergana',
    title: 'Farg‘ona',
    subtitle: 'Markaziy shohko‘cha va bozor',
    coords: { latitude: 40.3842, longitude: 71.7843 },
  },
];

export const OnboardingFlow: React.FC = () => {
  const {
    category,
    setCategory,
    setSelectedCoords,
    completeOnboarding,
    setWorkspaceMode,
  } = useAnalyticsStore();
  const { user } = useAuthStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [chosenCategory, setChosenCategory] = useState<BusinessCategory>(category);
  const [chosenRegionId, setChosenRegionId] = useState<string>('mirobod');
  const isDark = useIsDarkTheme();

  const handleFinish = (openMapDirectly: boolean) => {
    const region = REGION_PRESETS.find((r) => r.id === chosenRegionId) || REGION_PRESETS[0];
    setCategory(chosenCategory);
    setSelectedCoords(region.coords);
    completeOnboarding();
    setWorkspaceMode(openMapDirectly ? 'map' : 'home');
  };

  const handleSkip = () => {
    completeOnboarding();
    setWorkspaceMode('home');
  };

  return (
    <div className="min-h-screen w-full bg-[#ECEEEB] dark:bg-[#0A0B0C] text-[#111312] dark:text-[#F4F4F5] font-sans flex flex-col justify-between px-6 py-6 sm:px-10">
      {/* Minimal Top Bar */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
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
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleThemeWithoutSmear(!isDark)}
            aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
            title={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
            className="press-scale w-8 h-8 rounded-full border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.03] dark:bg-white/[0.05] text-[#5C635F] dark:text-[#A1A1AA] hover:text-[#111312] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white transition-colors cursor-pointer"
          >
            O‘tkazib yuborish
          </button>
        </div>
      </header>

      {/* Centered Focused Setup Card */}
      <main className="max-w-xl w-full mx-auto my-auto py-8">
        {/* Clean Step Progress Bar */}
        <div className="flex items-center justify-between mb-3 text-[11px] font-mono text-[#6B726E] dark:text-[#8E9399]">
          <span>Tezkor sozlash</span>
          <span>{step} / 2</span>
        </div>
        <div className="w-full h-1 rounded-full bg-black/[0.08] dark:bg-white/[0.08] overflow-hidden mb-7">
          <div
            className="h-full bg-[#111312] dark:bg-[#F4F4F5] rounded-full transition-all duration-300"
            style={{ width: step === 1 ? '50%' : '100%' }}
          />
        </div>

        <div className="rounded-[24px] bg-[#F5F6F5] dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] p-6 sm:p-8">
          {step === 1 ? (
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[#111312] dark:text-[#FAFAFA]">
                {user?.name && user.name !== 'Mehmon'
                  ? `${user.name.split(' ')[0]}, qaysi soha uchun joy izlayapsiz?`
                  : 'Qaysi soha uchun joy izlayapsiz?'}
              </h1>
              <p className="mt-1.5 text-sm text-[#5C635F] dark:text-[#9CA3AF]">
                Tahlil algoritmi va tavsiya qilinadigan nuqtalar shu yo‘nalishga moslanadi.
              </p>

              <div className="mt-6 space-y-2">
                {CATEGORY_OPTIONS.map((item) => {
                  const selected = chosenCategory === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setChosenCategory(item.id)}
                      className={`w-full px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#111312] text-white border-[#111312] dark:bg-[#F4F4F5] dark:text-[#0A0B0C] dark:border-[#F4F4F5]'
                          : 'bg-white/60 dark:bg-white/[0.02] border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-white/15 dark:bg-black/10'
                              : 'bg-black/[0.045] dark:bg-white/[0.06] text-[#525855] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{item.title}</div>
                          <div
                            className={`text-xs truncate ${
                              selected
                                ? 'text-white/75 dark:text-black/65'
                                : 'text-[#666D69] dark:text-[#8E9399]'
                            }`}
                          >
                            {item.desc}
                          </div>
                        </div>
                      </div>

                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#0E9F6E] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-10 px-5 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>Davom etish</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ortga</span>
              </button>

              <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[#111312] dark:text-[#FAFAFA]">
                Qaysi hududdan boshlaymiz?
              </h1>
              <p className="mt-1.5 text-sm text-[#5C635F] dark:text-[#9CA3AF]">
                Keyinroq istalgan shahar yoki ko‘chaga o‘tishingiz mumkin.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {REGION_PRESETS.map((r) => {
                  const selected = chosenRegionId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setChosenRegionId(r.id)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#111312] text-white border-[#111312] dark:bg-[#F4F4F5] dark:text-[#0A0B0C] dark:border-[#F4F4F5]'
                          : 'bg-white/60 dark:bg-white/[0.02] border-black/[0.08] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{r.title}</span>
                        <MapPin
                          className={`w-3.5 h-3.5 shrink-0 ${
                            selected ? 'text-[#10B981]' : 'text-[#737A76] dark:text-[#71717A]'
                          }`}
                        />
                      </div>
                      <p
                        className={`text-xs mt-1 truncate ${
                          selected
                            ? 'text-white/75 dark:text-black/65'
                            : 'text-[#666D69] dark:text-[#8E9399]'
                        }`}
                      >
                        {r.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleFinish(true)}
                  className="text-xs font-medium text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white cursor-pointer"
                >
                  To‘g‘ridan-to‘g‘ri xaritaga o‘tish →
                </button>
                <button
                  type="button"
                  onClick={() => handleFinish(false)}
                  className="h-10 px-5 rounded-xl bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>Kabinetni ochish</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <div className="h-4" aria-hidden="true" />
    </div>
  );
};

export default OnboardingFlow;
