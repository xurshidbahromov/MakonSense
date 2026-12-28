import React, { useEffect } from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';
import { useT } from '../../store/useLanguageStore';

export type LegalDocType = 'offer' | 'privacy' | null;

interface LegalModalProps {
  doc: LegalDocType;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ doc, onClose }) => {
  const { lang } = useT();

  useEffect(() => {
    if (!doc) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [doc, onClose]);

  if (!doc) return null;

  const isOffer = doc === 'offer';
  const isRu = lang === 'ru';

  const title = isOffer
    ? isRu
      ? 'Публичная оферта (B2B SaaS)'
      : 'Ommaviy oferta (B2B SaaS)'
    : isRu
    ? 'Политика конфиденциальности'
    : 'Maxfiylik siyosati';

  const sections = isOffer
    ? isRu
      ? [
          {
            h: '1. Предмет соглашения',
            p: 'Платформа MakonSense предоставляет доступ к инструментам пространственного анализа (MakonScore™, геоаналитика, расчёт ROI и PDF-аудиты) на территории Республики Узбекистан в формате SaaS и разовых отчётов.',
          },
          {
            h: '2. Тарифы и порядок оплаты',
            p: 'Оплата принимается в узбекских сумах (UZS) через платёжные системы Click, Payme, Uzum Bank, а для юридических лиц — по безналичному расчёту и электронной счёт-фактуре (Didox). Активация доступа происходит автоматически после подтверждения платежа.',
          },
          {
            h: '3. Аналитический характер прогнозов',
            p: 'Показатели выручки, трафика и сроков окупаемости формируются на основе математических моделей (Huff Gravity, OpenStreetMap, локальные бенчмарки) и носят рекомендательный характер. Окончательное инвестиционное решение принимает клиент.',
          },
          {
            h: '4. Контакты и реквизиты',
            p: 'Поддержка B2B-клиентов и корпоративных договоров: support@makonsense.uz · г. Ташкент, Республика Узбекистан.',
          },
        ]
      : [
          {
            h: '1. Shartnoma predmeti',
            p: 'MakonSense platformasi O‘zbekiston Respublikasi hududida tijoriy joylashuv tahlili (MakonScore™, raqobat radari, ROI prognozi va PDF auditlar) xizmatlarini SaaS obunasi hamda bir martalik hisobot shaklida taqdim etadi.',
          },
          {
            h: '2. Tariflar va to‘lov tartibi',
            p: 'To‘lovlar O‘zbekiston so‘mida (UZS) Click, Payme, Uzum Bank tizimlari orqali, yuridik shaxslar uchun esa B2B shartnoma va Didox elektron hisob-faktura orqali qabul qilinadi. To‘lov tasdiqlangach kirish huquqi avtomatik ochiladi.',
          },
          {
            h: '3. Tahlil natijalarining tavsiyaviy xususiyati',
            p: 'Oylik tushum, piyoda oqimi va qoplash muddati prognozlari matematik fazoviy modellar (Huff modeli, OpenStreetMap, mahalliy bozor benchmarklari) asosida hisoblanadi. Yakuniy ijara va investitsiya qarorini mijoz mustaqil qabul qiladi.',
          },
          {
            h: '4. Bog‘lanish va B2B murojaatlar',
            p: 'B2B shartnomalar va texnik yordam uchun: support@makonsense.uz · Toshkent shahri, O‘zbekiston Respublikasi.',
          },
        ]
    : isRu
    ? [
        {
          h: '1. Какие данные мы собираем',
          p: 'Мы обрабатываем только минимальные данные, необходимые для работы аккаунта: имя, email или номер телефона, выбранную категорию бизнеса, сохранённые точки на карте и историю сгенерированных PDF-отчётов.',
        },
        {
          h: '2. Конфиденциальность локаций клиента',
          p: 'Выбранные вами локации, заметки по аренде и результаты A/B-сравнений доступны исключительно вашему аккаунту и не передаются конкурентам или третьим лицам.',
        },
        {
          h: '3. Защита платежей и паролей',
          p: 'Пароли хранятся в зашифрованном виде (scrypt + уникальная соль). Платёжные реквизиты банковских карт обрабатываются исключительно на защищённой стороне Click, Payme и Uzum Bank.',
        },
        {
          h: '4. Удаление данных',
          p: 'Вы можете в любой момент удалить сохранённые точки или запросить полное удаление аккаунта через support@makonsense.uz.',
        },
      ]
    : [
        {
          h: '1. Qaysi ma’lumotlar yig‘iladi',
          p: 'Biz faqat tizim ishlashi uchun zarur ma’lumotlarni saqlaymiz: ism, email yoki telefon raqami, biznes yo‘nalishi, xaritada saqlangan nuqtalar, shaxsiy izohlar va yaratilgan PDF auditlar tarixi.',
        },
        {
          h: '2. Mijoz lokatsiyalari maxfiyligi',
          p: 'Siz tanlagan joylar, ijara bo‘yicha yozgan izohlaringiz va A/B taqqoslashlar faqat o‘z akkauntingizga ko‘rinadi hamda raqobatchilar yoki uchinchi shaxslarga berilmaydi.',
        },
        {
          h: '3. Parol va to‘lov xavfsizligi',
          p: 'Parollar kriptografik shifrlangan holda (`scrypt` + unikal tuz) saqlanadi. Bank kartasi ma’lumotlari bizda saqlanmaydi — ular to‘liq Click, Payme va Uzum Bank himoyalangan serverlarida qayta ishlanadi.',
        },
        {
          h: '4. Ma’lumotlarni o‘chirish huquqi',
          p: 'Foydalanuvchi istalgan vaqtda saqlangan nuqtalarini o‘chirishi yoki support@makonsense.uz orqali akkauntini to‘liq o‘chirishni so‘rashi mumkin.',
        },
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="popover-origin-tc w-full max-w-xl max-h-[85vh] flex flex-col rounded-3xl bg-[#F6F7F6] dark:bg-[#111315] border border-black/[0.09] dark:border-white/[0.1] shadow-2xl overflow-hidden text-[#111312] dark:text-[#F4F4F5]"
      >
        <div className="px-6 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between bg-[#ECEEEB] dark:bg-[#15171A]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0E9F6E]/15 border border-[#0E9F6E]/30 flex items-center justify-center text-[#0E9F6E]">
              {isOffer ? <FileText className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            </div>
            <div>
              <h2 id="legal-modal-title" className="text-sm font-bold">
                {title}
              </h2>
              <p className="text-[11px] text-[#6B726E] dark:text-[#8E9399]">
                MakonSense · 2026
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="p-1.5 rounded-full hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[#6B726E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto overscroll-contain space-y-4">
          {sections.map((s) => (
            <div key={s.h} className="space-y-1">
              <h3 className="text-xs font-bold text-[#111312] dark:text-[#FAFAFA]">{s.h}</h3>
              <p className="text-xs text-[#5C635F] dark:text-[#9CA3AF] leading-relaxed">{s.p}</p>
            </div>
          ))}
        </div>

        <div className="px-6 py-3.5 border-t border-black/[0.07] dark:border-white/[0.08] bg-[#ECEEEB]/60 dark:bg-[#15171A] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-full bg-[#111312] dark:bg-[#F4F4F5] text-white dark:text-[#0A0B0C] text-xs font-semibold cursor-pointer"
          >
            {isRu ? 'Понятно' : 'Tushunarli'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalModal;
