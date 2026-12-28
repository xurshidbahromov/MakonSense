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
    navHome: 'Bosh sahifa',
    navSolutions: 'Yechimlar',
    navRegions: 'Hududlar',
    navCalculator: 'Moliya & ROI',
    navPricing: 'Tariflar',
    navLogin: 'Kirish',
    navStart: 'Boshlash',
    navCabinet: 'Kabinet',
    navMap: 'Xarita',
    navOpenMap: 'Xaritani ochish',
    navPdfAudit: 'PDF Audit',
    navLogout: 'Chiqish',
    // Hero
    heroBadge: 'O‘zbekiston tijoriy joylashuv tahlili platformasi',
    heroTitleLine1: 'Yangi filialingiz uchun eng',
    heroTitleLine2: 'daromadli joyni aniqlang',
    heroSubtitle:
      'Taxmin bilan ijara shartnomasi imzolamang. Real piyoda oqimi, raqobatchilar xaritasi, Huff bozor ulushi va o‘zini oqlash muddatini bir bosishda ko‘ring.',
    heroPrimaryCta: 'Xaritani bepul ochish',
    heroSecondaryCta: 'B2B Demo so‘rash',
    // Pricing
    pricingSubtitle:
      'Bepul sinovdan boshlang: kuniga 10 ta nuqta tahlili va 1 ta to‘liq PDF Audit bepul. To‘lovlar Click, Payme, Uzum Bank yoki B2B hisob-faktura orqali qabul qilinadi.',
    pricingMonthly: 'Oylik to‘lov',
    pricingAnnual: 'Yillik',
    // Workspace
    workspaceSavedTitle: 'Saqlangan manzillar',
    // ScoreCard KPIs
    kpiDailyTraffic: 'Kunlik oqim',
    kpiMonthlyRev: 'Oylik tushum',
    kpiPayback: 'Qoplash',
    statusHigh: 'Yuqori salohiyat',
    statusMid: 'O‘rtacha salohiyat',
    statusLow: 'Past salohiyat',
    // Auth
    authLoginTitle: 'Hisobga kirish',
    authRegisterTitle: 'Hisob yaratish',
    authLoginSub: 'Saqlangan lokatsiya va tahlillaringizni davom ettiring.',
    authRegisterSub: 'Kuniga 10 ta bepul tahlil va PDF audit uchun ro‘yxatdan o‘ting.',
    // Footer / Legal
    legalOffer: 'Ommaviy oferta',
    legalPrivacy: 'Maxfiylik siyosati',
    footerBackTop: 'Yuqoriga',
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
    navHome: 'Главная',
    navSolutions: 'Решения',
    navRegions: 'Регионы',
    navCalculator: 'Финансы & ROI',
    navPricing: 'Тарифы',
    navLogin: 'Войти',
    navStart: 'Начать',
    navCabinet: 'Кабинет',
    navMap: 'Карта',
    navOpenMap: 'Открыть карту',
    navPdfAudit: 'PDF Аудит',
    navLogout: 'Выйти',
    // Hero
    heroBadge: 'Платформа геоаналитики для бизнеса в Узбекистане',
    heroTitleLine1: 'Найдите самую прибыльную',
    heroTitleLine2: 'локацию для нового филиала',
    heroSubtitle:
      'Не подписывайте договор аренды наугад. Проверьте реальный пешеходный трафик, карту конкурентов, долю рынка по Хаффу и срок окупаемости в один клик.',
    heroPrimaryCta: 'Открыть карту бесплатно',
    heroSecondaryCta: 'Запросить B2B Демо',
    // Pricing
    pricingSubtitle:
      'Начните бесплатно: 10 анализов точек в день и 1 полный PDF Аудит. Оплата через Click, Payme, Uzum Bank или B2B счёт-фактуру.',
    pricingMonthly: 'Помесячно',
    pricingAnnual: 'Годовой',
    // Workspace
    workspaceSavedTitle: 'Сохранённые локации',
    // ScoreCard KPIs
    kpiDailyTraffic: 'Трафик / день',
    kpiMonthlyRev: 'Выручка / мес',
    kpiPayback: 'Окупаемость',
    statusHigh: 'Высокий потенциал',
    statusMid: 'Средний потенциал',
    statusLow: 'Низкий потенциал',
    // Auth
    authLoginTitle: 'Вход в аккаунт',
    authRegisterTitle: 'Создать аккаунт',
    authLoginSub: 'Продолжите работу с сохранёнными локациями и отчётами.',
    authRegisterSub: 'Зарегистрируйтесь для 10 бесплатных анализов в день и PDF-аудита.',
    // Footer / Legal
    legalOffer: 'Публичная оферта',
    legalPrivacy: 'Политика конфиденциальности',
    footerBackTop: 'Наверх',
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
