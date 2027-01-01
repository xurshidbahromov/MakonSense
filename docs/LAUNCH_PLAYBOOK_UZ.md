# MakonSense — Birinchi 10 ta Mijoz va Pilot Sotuv Playbook’i (Toshkent)

Maqsad: keyingi 14 kun ichida **30 ta maqsadli tadbirkor/tarmoq** bilan bog‘lanib, kamida **8–10 ta jonli demo** o‘tkazish va **3–5 ta pullik mijoz yoki POS-kalibrlash pilotini** imzolash.

---

## 1. Kimlarga yozamiz? (Eng tez pul to‘laydigan 3 ta segment)
1. **Qahvaxona / Bakery / Fast-Food tarmoqlari (3–15 ta filial):** yangi filial ochish xatosi ularga `\$25,000–\$60,000` ga tushadi.
2. **Dorixona va tibbiy klinika tarmoqlari:** radiusdagi raqobatchi va aholi zichligi ular uchun hayot-mamot masalasi.
3. **Tijoriy ko‘chmas mulk brokerlari (1-qator ijara agentliklari):** mijozga quruq e’lon o‘rniga **PDF MakonSense Auditi** bilan joy sotsa, bitim tezligi 2x oshadi.

---

## 2. Tayyor Telegram / Instagram Outreach Xabarlari

### A) Tarmoq egalariga (O‘zbekcha)
> Assalomu alaykum, [Ism] aka!  
> [Brend nomi] ning Toshkentdagi rivojlanishini kuzatib boryapman. Biz O‘zbekiston bozori uchun **MakonSense** — yangi filial ochishdan oldin aniq joyni sputnik xarita, real piyoda yo‘l tarmog‘i, raqobatchilar va ijara narxi bo‘yicha hisoblaydigan AI platforma qurdik.  
>
> Siz uchun **1 ta rejalashtirayotgan manzilingizni bepul skaner qilib** (Huff bozor ulushi, zararsizlik nuqtasi va ijarachi bilan savdolashish narxi bilan) 3 daqiqada ko‘rsatib bera olaman. Qaysi tumandan yangi nuqta qidiryapsiz?

### B) Tarmoq egalariga (Ruscha)
> Здравствуйте, [Имя]!  
> Слежу за развитием [Бренд] в Ташкенте. Мы сделали платформу **MakonSense** для оценки локаций перед открытием новых точек (реальные пешеходные изохроны, конкуренты, расчёт точки безубыточности и адекватной ставки аренды за м²).  
>
> Могу бесплатно разобрать **1 локацию, которую вы сейчас рассматриваете**, и за 3 минуты показать расчёт окупаемости + аргументы для торга с арендодателем. Какой район сейчас в приоритете?

### C) Tijoriy broker / rieltorlarga
> Assalomu alaykum! Siz 1-qator tijoriy joylar ijarasi bilan ishlaysiz ekan. Mijozga oddiy rasm o‘rniga **MakonSense PDF Joylashuv Auditi** (kunlik oqim, raqobat va tushum prognozi) bilan taklif bersangiz, ijara egasi bilan ham, mijoz bilan ham tezroq kelishasiz. 1 ta obyektingizga bepul hisobot chiqarib ko‘rsataymi?

---

## 3. 3 Daqiqalik "Wow" Demo Ssenariysi (Zoom yoki uchrashuvda)
1. **0:00 – 0:45 (Muammoni ko‘rsatish):** Mijoz aytgan aniq ko‘chaga pin qo‘ying → **Real piyoda izoxroni + Ball asoslanishi (+/-)** ni ko‘rsating.
2. **0:45 – 1:30 (Pul tejaydigan lahza — Ijara Hukmi):** *"Ijarachi qancha so‘rayapti?"* deb so‘rang va **Ijarachi narxini tekshirish** maydoniga kiriting → bir soniyada *"Bozordan qimmat, maqsad \$X/m²"* hukmini ko‘rsating.
3. **1:30 – 2:15 (Tarmoq uchun killer-feature — Twin-Site):** **Tanlash → O‘xshash joy** da mijozning eng zo‘r ishlayotgan filialini belgilab, shahardagi eng o‘xshash TOP-5 bo‘sh nuqtani chiqarib bering.
4. **2:15 – 3:00 (MakonAI Fasad Vision & Yopish):** Agar binoning telefonda olingan rasmi bo‘lsa **MakonAI → Fasad AI** ga yuklang va 3 soniyada vitrina/parkovka auditini ko‘rsating. Keyin taklifni bering.

---

## 4. Pilot va ML Ma’lumot Yig‘ish Taklifi (Eng strategik bitim)
Agar tarmoq egasi darhol Pro obuna olishga ikkilansa, mana bu **Win-Win Pilot** ni taklif qiling:
- **Siz olasiz:** 3 oy bepul **MakonSense Pro** (cheksiz skan + PDF audit + Twin-Site + MakonAI Vision).
- **Evaziga:** Faqat 3–5 ta mavjud filialingizning **anonim oylik tushumi (yoki indeksi)** va 20 daqiqalik fikr-mulohaza.
- **Admin paneldan (`/admin`)** bir tugma bilan uning akkauntini `pro` ga o‘tkazing!

---

## 5. Overture Maps bilan Toshkent Bazasini Boyitish (VPS da 1 buyruq)
Deploy qilgandan so‘ng PostGIS bazasiga Overture Maps real obyektlarini yuklash:
```bash
pip install duckdb psycopg2-binary
python3 backend/scripts/ingest_overture_uz.py --city tashkent --min-confidence 0.55
```
Boshqa shaharlar uchun `--city samarkand`, `--city bukhara`, `--city fergana` yoki `--city uzbekistan`.
