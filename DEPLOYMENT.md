# MakonSense — Production Deployment Guide (`makonsense.uz`)

To‘liq production stack: **PostGIS 16-3.4 + Martin Tile Server + FastAPI (Python 3.12) + Nginx (gzip + 6MB Vision AI upload) + Caddy 2 (avtomatik Let's Encrypt HTTPS & HTTP/3)**.

---

## 1. Server va DNS Talablari
- **VPS:** Ubuntu 22.04 / 24.04 (tavsiya: 2 vCPU, 4 GB RAM, 40 GB SSD — Hetzner, DigitalOcean yoki UzCloud)
- **Ochiq portlar (UFW):** `22` (SSH), `80` (HTTP), `443` (HTTPS/HTTP3)
- **DNS (`A` yozuvlar):**
  - `makonsense.uz` → `<SERVER_IP>`
  - `www.makonsense.uz` → `<SERVER_IP>`
- **Docker + Docker Compose v2** o‘rnatilgan bo‘lishi kerak.

---

## 2. Muhit o‘zgaruvchilarini sozlash (`.env`)
```bash
git clone https://github.com/xurshidbahromov/MakonSense.git
cd MakonSense
cp .env.example .env
```

`.env` faylida quyidagi majburiy maydonlarni to‘ldiring:

| O‘zgaruvchi | Qayerdan olinadi / Qanday generatsiya qilinadi |
|---|---|
| `SITE_DOMAIN` | `makonsense.uz` |
| `ACME_EMAIL` | Let's Encrypt SSL xabarnomalari uchun email |
| `SECRET_KEY` | `openssl rand -hex 32` |
| `POSTGRES_PASSWORD` | `openssl rand -base64 24` (kuchli baza paroli) |
| `BILLING_WEBHOOK_SECRET` | `openssl rand -hex 24` |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) — **MakonAI konsultant + Fasad Vision AI** ni jonli faollashtiradi |
| `PAYME_MERCHANT_KEY` | Payme Business kabineti (Merchant API kaliti) |
| `CLICK_SECRET_KEY` & `CLICK_SERVICE_ID` | Click Merchant kabineti (Shop API) |
| `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` | `@BotFather` — har bir B2B Demo so‘rovi va to‘lov darhol Telegramga tushadi |

---

## 3. Bir buyruq bilan ishga tushirish
```bash
chmod +x deploy/deploy.sh deploy/backup-db.sh
./deploy/deploy.sh
```

Skript avtomatik:
1. `.env` dagi zaif/standart kalitlarni tekshiradi;
2. `PostGIS + Martin + FastAPI + Nginx + Caddy` konteynerlarini yig‘ib ishga tushiradi;
3. `/api/v1/health` orqali PostGIS, Gemini Vision va Payme/Click holatini chiqaradi.

Jonli tekshirish:
```bash
curl -s https://makonsense.uz/api/v1/health | python3 -m json.tool
```

---

## 4. Payme va Click Webhook URL’lari
Merchant kabinetlarida quyidagi production URL’larni ko‘rsating:
- **Payme JSON-RPC 2.0:** `https://makonsense.uz/api/v1/billing/webhooks/payme`
- **Click Prepare & Complete:** `https://makonsense.uz/api/v1/billing/webhooks/click`

---

## 5. Kunlik Avtomatik Baza Zaxirasi (Cron)
Har kecha soat `03:00` da PostGIS bazasini siqib saqlash (14 kunlik rotatsiya bilan):
```bash
crontab -e
```
Quyidagi qatorni qo‘shing:
```cron
0 3 * * * /path/to/MakonSense/deploy/backup-db.sh >> /var/log/makonsense-backup.log 2>&1
```

---

## 6. Lokal Tezkor Ishga Tushirish (Docker’siz)
**Backend** (PostgreSQL bo‘lmasa avtomatik SQLite persistence bilan ishlaydi):
```bash
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
**Frontend:**
```bash
cd frontend
npm run dev
```
- Ilova: `http://localhost:5173`
- API hujjatlari (faqat `ENV=development` da ochiq): `http://localhost:8000/docs`
