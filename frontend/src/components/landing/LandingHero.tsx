import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useBillingStore } from '../../store/useBillingStore';
import { InteractiveProductShowcase } from './InteractiveProductShowcase';

const DEFAULT_COORDS = { lat: 41.3120, lng: 69.2800 };

const STATS = [
  { value: '524,000+', label: 'Indekslangan bino' },
  { value: '14 hudud', label: 'O‘zbekiston qamrovi' },
  { value: '94.2%', label: 'Bashorat aniqligi' },
  { value: '< 1 soniya', label: 'MakonScore hisoblash' },
];

export const LandingHero: React.FC = () => {
  const { setCurrentView, setSelectedCoords } = useAnalyticsStore();
  const { openDemoModal } = useBillingStore();

  const handleLaunch = () => {
    setSelectedCoords({
      latitude: DEFAULT_COORDS.lat,
      longitude: DEFAULT_COORDS.lng,
    });
    setCurrentView('app');
  };

  return (
    <section
      id="hero"
      className="pt-32 sm:pt-36 pb-20 sm:pb-24 select-none overflow-x-clip scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 w-full flex flex-col items-center">
        {/* Clean Status Pill */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mb-6"
        >
          <span className="inline-flex items-center gap-2 text-xs font-medium text-[#525855] dark:text-[#A1A1AA] bg-[#F5F6F5]/90 dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/[0.09] rounded-full px-3.5 py-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0E9F6E]" />
            <span>O‘zbekiston tijoriy joylashuv tahlili platformasi</span>
          </span>
        </motion.div>

        {/* Crisp Swiss Display Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="text-[clamp(2.4rem,5.4vw,4.5rem)] font-bold tracking-[-0.035em] leading-[1.06] text-center max-w-4xl mx-auto text-[#111312] dark:text-[#F5F7F6]"
        >
          Yangi filialingiz uchun eng daromadli joyni aniqlang.
        </motion.h1>

        {/* Clear, Specific Value Proposition */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mt-5 text-base sm:text-lg text-[#5C635F] dark:text-[#9CA3AF] max-w-2xl mx-auto text-center leading-relaxed"
        >
          Taxmin bilan ijara shartnomasi imzolamang. Real piyoda oqimi, raqobatchilar xaritasi,
          Huff bozor ulushi va o‘zini oqlash muddatini bir bosishda ko‘ring.
        </motion.p>

        {/* Focused Action Pair */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.16 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            onClick={handleLaunch}
            className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#111312] dark:bg-[#F5F7F6] text-white dark:text-[#111312] text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all shadow-sm cursor-pointer"
          >
            <span>Xaritani bepul ochish</span>
            <ArrowRight
              size={15}
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </button>

          <button
            type="button"
            onClick={() => openDemoModal('pro_monthly')}
            className="inline-flex items-center gap-1.5 px-6 py-3.5 rounded-full text-sm font-medium bg-[#F5F6F5]/90 dark:bg-white/[0.04] border border-black/[0.09] dark:border-white/[0.11] text-[#111312] dark:text-[#E4E4E7] hover:bg-[#FAFAFA] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            B2B Demo so‘rash
          </button>
        </motion.div>

        {/* Real Interactive Spatial Studio Product Showcase (replaces floating dotted map) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.22 }}
          className="w-full"
        >
          <InteractiveProductShowcase />
        </motion.div>

        {/* Calm Architectural Metric Strip */}
        <div className="mt-12 pt-8 border-t border-black/[0.07] dark:border-white/[0.07] w-full max-w-5xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS.map((s) => (
              <div key={s.label}>
                <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-[#111312] dark:text-[#F5F7F6]">
                  {s.value}
                </div>
                <div className="mt-1 text-xs text-[#6B726E] dark:text-[#8E9692]">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LandingHero;
