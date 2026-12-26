# MakonSense — Production Deployment Guide (VPS / Cloud)

## 1. Server Talablari (Minimal)
- Ubuntu 22.04 / 24.04 VPS (2 vCPU, 4 GB RAM, 40 GB SSD — masalan, Hetzner / DigitalOcean / UzCloud)
- Docker + Docker Compose v2 o‘rnatilgan
- Domen (masalan: `makonsense.uz`) server IP manziliga (`A` record) ulangan

## 2. Muhit o‘zgaruvchilarini sozlash (`.env`)
```bash
cp .env.example .env
```

`.env` faylida quyidagi qiymatlarni to‘ldiring:
- `SECRET_KEY`: `openssl rand -hex 32` bilan generatsiya qilingan kuchli kalit
- `POSTGRES_USER` & `POSTGRES_PASSWORD`: kuchli baza paroli
- `CORS_ORIGINS`: `["https://makonsense.uz","https://www.makonsense.uz"]`
- `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`: `@BotFather` orqali yaratilgan bot tokeni (har bir yangi B2B Demo so‘rovi va to‘lov buyurtmasi darhol Telegramingizga tushadi)
- `GEMINI_API_KEY`: Google AI Studio'dan olingan kalit (MakonAI Strategik Konsultant uchun; kiritilmasa o‘rnatilgan spatial engine avtomatik ishlaydi)

## 3. Ishga tushirish (Production Build)
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Holatni tekshirish:
```bash
curl http://localhost/api/v1/health
```

## 4. SSL (HTTPS) Ulash (Caddy yoki Certbot)
Eng tez usul — serverda **Caddy** ni reverse proxy sifatida `makonsense.uz -> localhost:80` ga ulash (avtomatik Let's Encrypt SSL yangilanadi).

## 5. Lokal Tezkor Ishga Tushirish (Docker’siz)
**Backend** (avtomatik SQLite persistence bilan ishlaydi):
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
- API hujjatlari (Swagger): `http://localhost:8000/docs`
