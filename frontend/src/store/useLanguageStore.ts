import { create } from 'zustand';

export type AppLanguage = 'uz' | 'ru';

const LANG_STORAGE_KEY = 'makonsense_lang_v1';

function loadInitialLang(): AppLanguage {
  if (typeof window === 'undefined') return 'uz';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ru' || saved === 'uz') {
      document.documentElement.lang = saved;
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'uz';
}

export const DICTIONARY = {
  uz: {
    // Navbar
    navSolutions: 'Yechimlar',
    navRegions: 'Hududlar',
    navPricing: 'Tariflar',
    navLogin: 'Kirish',
    navCabinet: 'Kabinet',
    navOpenMap: 'Xaritani ochish',
    navPdfAudit: 'PDF Audit',
    // Hero
    heroBadge: 'O‘zbekiston uchun Spatial Intelligence',
    heroTitleLine1: 'Biznesingiz uchun eng',
    heroTitleLine2: 'daromadli joyni toping',
    heroSubtitle:
      'Sputnik tahlili, MakonScore™ indeksi, real raqobatchilar radari va moliyaviy ROI prognozi — tavakkal emas, aniq ma’lumotga tayanib qaror qabul qiling.',
    heroPrimaryCta: 'Bepul sinab ko‘rish',
    heroSecondaryCta: 'Jonli demo so‘rash',
    // Map Welcome & Setup
    welcomeReady: 'Sputnik tahlilga tayyor',
    welcomeTitleGuest: 'Joylashuvni tanlang',
    welcomeGreeting: 'Xush kelibsiz,',
    welcomeSubtitle:
      'Sputnik xaritadan aniq bino yoki chorrahani belgilang, biznes parametrlarini sozlang va chuqur hududiy tahlilni ishga tushiring.',
    setupStartBtn: 'Tahlilni boshlash',
    setupDragHint: 'Pinni sudrab aniq bino ustiga qo‘ying',
    setupAnalyzing: 'Joylashuv hisoblanmoqda',
    setupBackParams: 'Parametrlarga qaytish',
    setupCancel: 'Bekor',
    setupStepPoint: '1. Nuqta',
    setupStepParams: '2. Parametrlar',
    setupStepAnalyze: '3. Tahlil',
    setupCategoryLabel: '1. Biznes yo‘nalishi',
    setupRadiusLabel: '2. Tahlil radiusi',
    setupAreaLabel: '3. Mo‘ljallangan maydon',
  },
  ru: {
    // Navbar
    navSolutions: 'Решения',
    navRegions: 'Регионы',
    navPricing: 'Тарифы',
    navLogin: 'Войти',
    navCabinet: 'Кабинет',
    navOpenMap: 'Открыть карту',
    navPdfAudit: 'PDF Аудит',
    // Hero
    heroBadge: 'Spatial Intelligence для Узбекистана',
    heroTitleLine1: 'Найдите самую прибыльную',
    heroTitleLine2: 'локацию для бизнеса',
    heroSubtitle:
      'Спутниковый анализ, индекс MakonScore™, радар реальных конкурентов и прогноз ROI — принимайте решения на основе данных, а не интуиции.',
    heroPrimaryCta: 'Попробовать бесплатно',
    heroSecondaryCta: 'Запросить демо',
    // Map Welcome & Setup
    welcomeReady: 'Спутник готов к анализу',
    welcomeTitleGuest: 'Выберите локацию',
    welcomeGreeting: 'Добро пожаловать,',
    welcomeSubtitle:
      'Отметьте конкретное здание или перекрёсток на спутниковой карте, задайте параметры бизнеса и запустите точный расчёт.',
    setupStartBtn: 'Запустить анализ',
    setupDragHint: 'Перетащите пин точно на здание',
    setupAnalyzing: 'Расчёт потенциала локации',
    setupBackParams: 'Вернуться к параметрам',
    setupCancel: 'Сброс',
    setupStepPoint: '1. Точка',
    setupStepParams: '2. Параметры',
    setupStepAnalyze: '3. Анализ',
    setupCategoryLabel: '1. Тип бизнеса',
    setupRadiusLabel: '2. Радиус охвата',
    setupAreaLabel: '3. Площадь помещения',
  },
} as const;

export type TranslationDict = (typeof DICTIONARY)[AppLanguage];

interface LanguageState {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  lang: loadInitialLang(),
  setLang: (lang) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, lang);
        document.documentElement.lang = lang;
      } catch {
        // ignore
      }
    }
    set({ lang });
  },
  toggleLang: () => {
    const next: AppLanguage = get().lang === 'uz' ? 'ru' : 'uz';
    get().setLang(next);
  },
}));

export function useT(): { lang: AppLanguage; t: TranslationDict; setLang: (l: AppLanguage) => void; toggleLang: () => void } {
  const { lang, setLang, toggleLang } = useLanguageStore();
  return { lang, t: DICTIONARY[lang], setLang, toggleLang };
}
