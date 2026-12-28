import React, { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { useT } from '../../store/useLanguageStore';
import { MorphAnchor } from './MorphObject';

const STEPS = [
  {
    step: '01',
    tag: 'Tanlash',
    title: "Xaritadan nuqta belgilang",
    description:
      "Toshkentning istalgan ko'chasi, metro bekati yoki bo'sh turgan binoni xaritadan bosing yoki qidiruv orqali toping.",
  },
  {
    step: '02',
    tag: 'Parametrlar',
    title: "Toifa va radiusni tanlang",
    description:
      "Ochmoqchi bo'lgan sohangiz (Kafe, Dorixona, Supermarket, Ta'lim, Retail) va tahlil radiusini (300m → 1km) belgilang.",
  },
  {
    step: '03',
    tag: 'Natija',
    title: "MakonScore va PDF Audit",
    description:
      "Bir necha soniyada 0–100 gacha integrallashgan MakonScore, raqobatchilar masofasi, 24 soatlik piyodalar trafigi va professional audit oling.",
  },
];

export const HowItWorks: React.FC = () => {
  const { setCurrentView } = useAnalyticsStore();
  const { lang } = useT();
  const isRu = lang === 'ru';
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  const steps = isRu
    ? [
        {
          step: '01',
          tag: 'Выбор',
          title: 'Отметьте точку на карте',
          description:
            'Нажмите на любое здание, улицу или станцию метро в Ташкенте и регионах — или найдите адрес через поиск.',
        },
        {
          step: '02',
          tag: 'Параметры',
          title: 'Задайте тип бизнеса и площадь',
          description:
            'Выберите направление (Кафе, Аптека, Маркет, Образование, Ритейл), радиус охвата (300м–1км) и площадь помещения.',
        },
        {
          step: '03',
          tag: 'Результат',
          title: 'MakonScore и PDF Аудит',
          description:
            'Получите индекс MakonScore (0–100), прозрачное объяснение баллов, карту конкурентов и готовый инвестиционный PDF.',
        },
      ]
    : STEPS;

  return (
    <section
      id="how-it-works"
      ref={ref}
      className="py-24 sm:py-36 border-t border-black/[0.05] dark:border-white/[0.05] select-none scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8">

        {/* Label + Headline */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="max-w-3xl"
        >
          <span className="font-mono text-xs tracking-[0.18em] uppercase text-neutral-500 dark:text-neutral-400 font-semibold">
            {isRu ? 'Процесс' : 'Jarayon'}
          </span>
          <h2 className="mt-4 text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-[-0.03em] leading-[1.12] text-[#111111] dark:text-[#FDFDFD]">
            {isRu ? '3 шага. ' : '3 qadam. '}
            <span className="text-neutral-400 dark:text-neutral-500 font-normal">
              {isRu ? 'Полная экспертиза.' : "To'liq ekspertiza."}
            </span>
          </h2>
          <p className="mt-5 text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-xl leading-relaxed">
            {isRu
              ? 'Сложные ГИС-системы и месячные исследования больше не нужны.'
              : 'Murakkab GIS dasturlar va oylik tadqiqotlar shart emas.'}
          </p>
        </motion.div>

        {/* Steps Grid with Grand 3D Steps Hologram Backdrop */}
        <div className="relative mt-16">
          {/* Right Quadrant 3D Backdrop Anchor (Ascending 3-Step Spiral Staircase) */}
          <div className="absolute top-1/2 -translate-y-1/2 -right-16 lg:-right-6 xl:right-0 pointer-events-none hidden lg:flex items-center justify-center">
            <MorphAnchor shape="steps" className="w-[520px] h-[520px] lg:w-[580px] lg:h-[580px] xl:w-[640px] xl:h-[640px]" />
          </div>

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.12 + idx * 0.1 }}
              className="p-8 rounded-3xl bg-[#F5F6F5]/95 dark:bg-[#111315] border border-black/[0.08] dark:border-white/[0.08] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-4xl lg:text-5xl font-bold text-[#111111]/[0.12] dark:text-white/[0.12] leading-none tracking-tight select-none font-mono">
                    {item.step}
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#525855] dark:text-[#A1A1AA] bg-black/[0.045] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] px-2 py-0.5 rounded-sm">
                    {item.tag}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#111111] dark:text-[#FDFDFD] leading-snug mb-3">
                  {item.title}
                </h3>
                <p className="text-[14.5px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-8 pt-4 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between">
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">Bosqich</span>
                <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400 font-medium">
                  {idx + 1} / {STEPS.length}
                </span>
              </div>
            </motion.div>
          ))}
          </div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.45, delay: 0.5 }}
          className="mt-14"
        >
          <button
            onClick={() => setCurrentView('app')}
            className="group inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-white dark:bg-[#FDFDFD] dark:hover:bg-neutral-200 dark:text-[#111111] text-sm font-semibold cursor-pointer transition-all duration-200 shadow-sm active:scale-[0.98]"
          >
            <span>Hozir boshlang</span>
            <ArrowRight className="w-4 h-4 text-white/80 group-hover:text-white dark:text-[#111111]/80 dark:group-hover:text-[#111111] transition-transform duration-200 ease-out group-hover:translate-x-1" />
          </button>
        </motion.div>

      </div>
    </section>
  );
};

export default HowItWorks;
