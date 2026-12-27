import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ArrowRight,
  FileText,
  Building2,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useBillingStore } from '../../store/useBillingStore';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';

export const PricingSection: React.FC = () => {
  const [annualBilling, setAnnualBilling] = useState(true);
  const { openPaywall, openDemoModal } = useBillingStore();
  const { setCurrentView } = useAnalyticsStore();

  const proMonthlyDisplay = annualBilling ? 232 : 290;
  const proPlanId = annualBilling ? 'pro_annual' : 'pro_monthly';

  return (
    <section
      id="pricing"
      className="py-24 sm:py-36 border-t border-black/[0.05] dark:border-white/[0.05] select-none scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Header & Billing Cycle Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs tracking-[0.18em] uppercase text-[#0E9F6E] font-semibold">
              Tariflar va Monetizatsiya
            </span>
            <h2 className="mt-4 text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-[-0.03em] leading-[1.12] text-[#111111] dark:text-[#FDFDFD]">
              Xato lokatsiyadan arzonroq.{' '}
              <span className="text-neutral-400 dark:text-neutral-500 font-normal">
                Shaffof narxlar.
              </span>
            </h2>
            <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Bepul sinovdan boshlang: kuniga 10 ta nuqta tahlili va 1 ta to‘liq PDF Audit bepul.
              To‘lovlar Click, Payme, Uzum Bank yoki B2B hisob-faktura orqali qabul qilinadi.
            </p>
          </div>

          {/* Monthly / Annual Toggle (Identical height, optical alignment, smooth solid pill) */}
          <div
            role="tablist"
            aria-label="To‘lov davri"
            className="relative inline-flex items-center p-1 rounded-full bg-[#F5F6F5]/90 dark:bg-[#131517] border border-black/[0.08] dark:border-white/[0.09] self-start lg:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!annualBilling}
              onClick={() => setAnnualBilling(false)}
              className={`relative z-10 h-9 px-4 rounded-full text-xs font-semibold leading-none inline-flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                !annualBilling
                  ? 'text-white dark:text-[#0A0B0C]'
                  : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
              }`}
            >
              {!annualBilling && (
                <motion.div
                  layoutId="pricing-billing-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }}
                  className="absolute inset-0 rounded-full bg-[#111312] dark:bg-[#F4F4F5] shadow-xs"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">Oylik to‘lov</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={annualBilling}
              onClick={() => setAnnualBilling(true)}
              className={`relative z-10 h-9 pl-4 pr-2.5 rounded-full text-xs font-semibold leading-none inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer ${
                annualBilling
                  ? 'text-white dark:text-[#0A0B0C]'
                  : 'text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#111312] dark:hover:text-white'
              }`}
            >
              {annualBilling && (
                <motion.div
                  layoutId="pricing-billing-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.8 }}
                  className="absolute inset-0 rounded-full bg-[#111312] dark:bg-[#F4F4F5] shadow-xs"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">Yillik</span>
              <span
                className={`relative z-10 h-5 px-2 rounded-full inline-flex items-center justify-center font-mono text-[10px] leading-none font-bold transition-colors ${
                  annualBilling
                    ? 'bg-[#0E9F6E] text-white'
                    : 'bg-[#0E9F6E]/15 text-[#057A55] dark:text-[#34D399]'
                }`}
              >
                -20%
              </span>
            </button>
          </div>
        </div>

        {/* 3-Card Classic High-Conversion Pricing Grid */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* TIER 1: Pay-per-Report (Single Audit) */}
          <div className="p-7 sm:p-8 rounded-3xl bg-[#F5F6F5]/95 dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.06] text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                  <FileText className="w-3 h-3 text-neutral-500 dark:text-neutral-400" />
                  Pay-per-Report
                </span>
                <span className="text-[11px] font-mono text-neutral-500">Bir martalik</span>
              </div>

              <h3 className="mt-5 text-xl font-bold text-[#111111] dark:text-[#FDFDFD]">
                1 ta To‘liq Audit
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Yangi kafe, dorixona yoki do‘kon uchun bitta aniq manzilni investor darajasida tekshirish.
              </p>

              <div className="mt-6 pb-6 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight text-[#111111] dark:text-[#FDFDFD]">
                    390,000
                  </span>
                  <span className="text-xs font-mono font-semibold text-neutral-500">UZS</span>
                </div>
                <p className="mt-1 text-[11px] font-mono text-neutral-500">
                  ~$30 / 1 ta hisobot · obunasiz
                </p>
              </div>

              <ul className="mt-6 space-y-3 text-xs sm:text-[13px] text-neutral-700 dark:text-neutral-300">
                {[
                  '1 ta manzil bo‘yicha 5-bo‘limli B2B PDF Audit',
                  'Real OpenStreetMap raqobatchilar + Huff bozor ulushi',
                  'Break-Even va 3-ssenariyli ROI moliyaviy prognozi',
                  'Investor/sherikka yuborish uchun doimiy /report havolasi',
                  'Click, Payme va Uzum Bank orqali darhol ochiladi',
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#0E9F6E] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => openPaywall('audit_single')}
              className="mt-8 w-full h-12 rounded-full bg-black/[0.06] dark:bg-white/[0.08] hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#111111] text-[#111111] dark:text-[#FDFDFD] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer press-scale"
            >
              <span>Audit buyurtma qilish</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* TIER 2: Pro B2B SaaS (Recommended) */}
          <div className="relative p-7 sm:p-8 rounded-3xl bg-[#111315] dark:bg-[#14171A] text-white border border-black/20 dark:border-white/15 shadow-2xl shadow-black/15 dark:shadow-black/50 flex flex-col justify-between">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] border border-white/15 dark:border-black/10 text-[10px] font-mono font-bold uppercase tracking-wider shadow-lg">
              <span>Eng Ommabop · Tavsiya</span>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.08] text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-200">
                  <Zap className="w-3 h-3 text-[#10B981]" />
                  B2B SaaS
                </span>
                <span className="text-[11px] font-mono text-neutral-400">
                  {annualBilling ? 'Yillik (-20%)' : 'Oylik obuna'}
                </span>
              </div>

              <h3 className="mt-5 text-xl font-bold text-white">Pro Biznes</h3>
              <p className="mt-2 text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Kengayayotgan kafe/dorixona tarmoqlari, franshizalar va tijoriy rieltorlar uchun cheksiz tahlil.
              </p>

              <div className="mt-6 pb-6 border-b border-white/10">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums tracking-tight text-white">
                    ${proMonthlyDisplay}
                  </span>
                  <span className="text-xs font-mono text-neutral-400">/ oyiga</span>
                </div>
                <p className="mt-1 text-[11px] font-mono text-[#10B981]">
                  {annualBilling
                    ? 'Yillik to‘lovda $696 tejaladi · B2B shartnoma mavjud'
                    : 'Istalgan vaqtda bekor qilish mumkin'}
                </p>
              </div>

              <ul className="mt-6 space-y-3 text-xs sm:text-[13px] text-neutral-200">
                {[
                  'Cheksiz nuqta skanerlash (butun O‘zbekiston bo‘ylab)',
                  'Cheksiz PDF Audit eksport va ulashiladigan havolalar',
                  '16-vektorli "Bo‘sh Bozor" (White-Space) optimal nuqta radari',
                  'Bulutda saqlanadigan A/B taqqoslash va portfel nazorati',
                  '5 nafargacha jamoa a‘zosi + tezkor Telegram ekspert yordami',
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 space-y-2.5">
              <button
                type="button"
                onClick={() => openPaywall(proPlanId)}
                className="w-full h-12 rounded-full bg-[#0E9F6E] hover:bg-[#0B875D] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#0E9F6E]/25 cursor-pointer press-scale"
              >
                <span>Pro tarifni faollashtirish</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openDemoModal(proPlanId)}
                className="w-full h-10 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                15 daqiqalik jonli Demo so‘rash
              </button>
            </div>
          </div>

          {/* TIER 3: Enterprise & B2G */}
          <div className="p-7 sm:p-8 rounded-3xl bg-[#F5F6F5]/95 dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <Building2 className="w-3 h-3" />
                  Enterprise & B2G
                </span>
                <span className="text-[11px] font-mono text-neutral-500">Maxsus</span>
              </div>

              <h3 className="mt-5 text-xl font-bold text-[#111111] dark:text-[#FDFDFD]">
                Korporativ Yechim
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Yirik retail tarmoqlari, qurilish developerlari, banklar va shaharsozlik loyihalari uchun.
              </p>

              <div className="mt-6 pb-6 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl sm:text-4xl font-extrabold font-mono tracking-tight text-[#111111] dark:text-[#FDFDFD]">
                    Shartnoma
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-mono text-neutral-500">
                  $1,200/oy dan · Yopiq server & SLA 99.9%
                </p>
              </div>

              <ul className="mt-6 space-y-3 text-xs sm:text-[13px] text-neutral-700 dark:text-neutral-300">
                {[
                  'Shaxsiy PostGIS server va ichki CRM/BI API integratsiya',
                  'Filial tarmog‘i kannibalizatsiya va master-plan modellashtirish',
                  '14 viloyat bo‘yicha maxsus tijoriy ijara va demografiya qatlamlari',
                  'Shaxsiy geofazoviy tahlilchi va Didox/Faktura B2B hujjatlar',
                  'On-premise (yopiq kontur) o‘rnatish imkoniyati',
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => openDemoModal('enterprise')}
              className="mt-8 w-full h-12 rounded-full bg-black/[0.06] dark:bg-white/[0.08] hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#111111] text-[#111111] dark:text-[#FDFDFD] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer press-scale"
            >
              <span>Savdo bo‘limi bilan bog‘lanish</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Risk-Reversal & Trust Strip */}
        <div className="mt-10 p-5 sm:p-6 rounded-2xl bg-[#F5F6F5]/90 dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/[0.05] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.08] flex items-center justify-center text-[#111312] dark:text-[#F4F4F5] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111111] dark:text-[#FDFDFD]">
                Karta kiritmasdan hoziroq bepul sinab ko‘ring
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Kuniga 10 ta real nuqta skanerlash + 1 ta to‘liq PDF Audit hisoboti mutlaqo bepul.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCurrentView('app')}
            className="px-5 py-2.5 rounded-full bg-[#111111] dark:bg-[#FDFDFD] text-white dark:text-[#111111] text-xs font-bold whitespace-nowrap cursor-pointer press-scale"
          >
            Xaritani bepul ochish →
          </button>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
