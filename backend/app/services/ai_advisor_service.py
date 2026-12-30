import json
import logging
import re
from typing import Any, Dict, List, Optional, Tuple
import httpx

from app.core.config import settings

logger = logging.getLogger("makonsense.ai_advisor")


def _build_spatial_context_brief(ctx: Dict[str, Any]) -> str:
    competitors = ctx.get("competitors") or []
    comp_list = (
        ", ".join(f"{c.get('name')} ({c.get('distance_meters')}m)" for c in competitors[:6])
        if competitors
        else "yaqin radiusda to'g'ridan-to'g'ri raqobatchi aniqlanmadi"
    )
    anchors = ctx.get("anchors") or []
    anchor_list = (
        ", ".join(f"{a.get('name')} ({a.get('distance_meters')}m)" for a in anchors[:5])
        if anchors
        else "yirik magnit obyektlar kam"
    )

    return (
        f"Manzil: {ctx.get('location_label', 'Toshkent')} ({ctx.get('district_name', 'Toshkent sh.')})\n"
        f"Biznes sohasi: {ctx.get('business_category', 'cafe')}\n"
        f"MakonScore: {ctx.get('makon_score', 0)}/100 ({ctx.get('status', '')})\n"
        f"Omillar: Tranzit={ctx.get('transit_score', 0)}, Magnitlar={ctx.get('anchor_score', 0)}, "
        f"Raqobat={ctx.get('competition_score', 0)}, Turar-joy={ctx.get('residential_score', 0)}\n"
        f"Huff bozor ulushi: ~{ctx.get('huff_market_share_percent', 50)}% | "
        f"Kunlik piyoda oqimi: ~{ctx.get('daily_foot_traffic', 10000)}\n"
        f"Oylik aylanma prognozi: ${ctx.get('monthly_revenue_min_usd', 15000)}–${ctx.get('monthly_revenue_max_usd', 22000)}\n"
        f"Ijara stavkasi: ~${ctx.get('estimated_rent_sqm_usd', 22)}/m² | "
        f"Zararsizlik (Break-even): kuniga {ctx.get('break_even_daily_customers', 45)} ta xarid\n"
        f"Yaqin raqobatchilar: {comp_list}\n"
        f"Asosiy tortish markazlari: {anchor_list}"
    )


def _deterministic_uzbek_advisor(question: str, ctx: Dict[str, Any]) -> Tuple[str, List[str]]:
    """
    Context-aware Uzbek B2B retail & real estate strategist engine.
    Runs with 0ms latency whenever GEMINI_API_KEY is not configured or upstream is unreachable.
    """
    q = question.lower()
    loc = ctx.get("location_label", "tanlangan nuqta")
    district = ctx.get("district_name", "Toshkent sh.")
    cat = (ctx.get("business_category") or "cafe").lower()
    score = float(ctx.get("makon_score") or 72.0)
    transit = float(ctx.get("transit_score") or 70.0)
    comp_score = float(ctx.get("competition_score") or 40.0)
    res_score = float(ctx.get("residential_score") or 65.0)
    rent_sqm = int(ctx.get("estimated_rent_sqm_usd") or 22)
    target_rent = max(10, round(rent_sqm * 0.88))
    huff_share = int(ctx.get("huff_market_share_percent") or 54)
    break_even = int(ctx.get("break_even_daily_customers") or 48)
    daily_flow = int(ctx.get("daily_foot_traffic") or 11500)
    rev_min = int(ctx.get("monthly_revenue_min_usd") or 16000)
    rev_max = int(ctx.get("monthly_revenue_max_usd") or 24000)
    competitors = ctx.get("competitors") or []
    nearest_comp = competitors[0] if competitors else None

    cat_names = {
        "cafe": "kafe / qahvaxona",
        "pharmacy": "dorixona",
        "supermarket": "supermarket / minimarket",
        "retail": "chakana savdo do‘koni",
        "school": "o‘quv markazi",
    }
    cat_uz = cat_names.get(cat, "savdo nuqtasi")

    # 1. Rent & Landlord Negotiation Question
    if any(k in q for k in ("ijara", "narx", "savdo", "arenda", "rent", "shartnoma")):
        answer = (
            f"**{loc} ({district}) uchun ijara muzokara strategiyasi:**\n\n"
            f"• **Bozor medianasi:** Bu mikro-hududda 1-qator tijoriy ijara o‘rtacha **~${rent_sqm}/m²** atrofida. "
            f"Muzokarani **${target_rent}/m²** dan boshlang va shartnomada kamida **30–45 kunlik ta’mir kanikuli (rent-free)** so‘rang.\n"
            f"• **Xavfsiz chegara:** Kutilayotgan oylik aylanmangiz (${rev_min:,}–${rev_max:,}) hisobga olinsa, jami oylik ijara tushumning **12–15% dan oshmasligi** shart.\n"
            f"• **Dalil sifatida ishlating:** Zararsizlik nuqtangiz kuniga **{break_even} ta xarid**. "
            + (
                f"Yaqinda {len(competitors)} ta raqobatchi (eng yaqini {nearest_comp.get('name')} — {nearest_comp.get('distance_meters')}m) borligi sababli dastlabki 6 oy uchun bosqichma-bosqich ijara (step-up rent) talab qilish to‘g‘ri bo‘ladi."
                if nearest_comp
                else "Hududda hali kuchli klaster shakllanmagani uchun marketing xarajatini asos qilib 10–15% chegirma so‘rang."
            )
        )
        followups = [
            "Yaqin raqobatchilarni qanday yengish mumkin?",
            "Birinchi 90 kunlik ochilish va marketing rejasi",
        ]
        return answer, followups

    # 2. Competition & Differentiation Question
    if any(k in q for k in ("raqob", "yengish", "utp", "farq", "compet", "bozor")):
        comp_detail = (
            f"Eng yaqin raqobatchingiz — **{nearest_comp.get('name')}** ({nearest_comp.get('distance_meters')}m), jami radiusda **{len(competitors)} ta** toifadosh bor."
            if nearest_comp
            else "Tanlangan radiusda bevosita kuchli raqobatchi topilmadi — sizda **birinchi o‘yinchi (First-mover)** ustunligi bor."
        )
        tactic = {
            "cafe": "Ertalabki 07:30–10:30 tezkor 'Coffee + Croissant' takeaway oynasi, korporativ tushlik kombo-setlari va Yandex Eats / Uzum Tezkor yetkazib berish orqali ulushni oshiring.",
            "pharmacy": "24/7 navbatchi darcha, Telegram-bot orqali 25 daqiqada uyga yetkazish va ona-bola/dermokosmetika bo‘limini kuchaytiring.",
            "supermarket": "Issiq nonvoyxona (bakery), tayyor uy taomlari vitrinasi va 18:00–20:30 da navbatsiz ekspress kassa orqali o‘rtacha chekni 20%+ ko‘taring.",
            "retail": "Yorqin vitrina, Uzum Nasiya / muddatli to‘lov va Instagram/Telegram orqali 'Click & Collect' tizimini ishga tushiring.",
            "school": "Bepul diagnostika darsi, metro/bekatdan xavfsiz yo‘nalish va ota-onalar uchun shaffof Telegram natija-botini joriy qiling.",
        }.get(cat, "Xizmat tezligi, qulay joylashuv va sodiqlik dasturi orqali mijozlarni ushlab qoling.")

        answer = (
            f"**{loc} raqobat tahlili (Huff ulushi: ~{huff_share}%):**\n\n"
            f"• **Hozirgi holat:** {comp_detail}\n"
            f"• **Yutish taktikasi ({cat_uz}):** {tactic}\n"
            f"• **Raqamli maqsad:** Kunlik ~{daily_flow:,} piyoda oqimidan atigi **{(break_even / max(1, daily_flow) * 100):.2f}%** konversiya olsangiz, zararsizlikka chiqasiz."
        )
        followups = [
            "Ijara egasi bilan qancha narxga savdolashishim kerak?",
            "Shu joyda qanday format va menyu eng ko'p foyda beradi?",
        ]
        return answer, followups

    # 3. 90-Day Launch & Marketing Plan
    if any(k in q for k in ("90", "reja", "marketing", "ochilish", "launch", "mijoz")):
        answer = (
            f"**{loc} uchun 90 kunlik ochilish yo‘l xaritasi ({cat_uz}):**\n\n"
            f"• **1–30 kun (Soft Launch):** Tashqi yorqin peshtaxta (1-qator ko‘rinuvchanlik), 2GIS / Yandex Maps / Google Maps kartochkalarini 100% to‘ldirish va ilk 2 haftada qo‘shni ofis/mahalla uchun -20% tanishuv kuponi.\n"
            f"• **31–60 kun (Break-Even barqarorlashuvi):** Maqsad — kuniga kamida **{break_even} ta** barqaror chek va takroriy mijozlar uchun Telegram sodiqlik (cashback 5–7%) tizimi.\n"
            f"• **61–90 kun (Masshtablash):** Yetkazib berish (Uzum Tezkor / Yandex Eats) va kechki pik soatlar uchun maxsus setlar bilan oylik aylanmani **${rev_min:,}–${rev_max:,}** darajasiga olib chiqish."
        )
        followups = [
            "Ijara egasi bilan qancha narxga savdolashishim kerak?",
            "Asosiy xavflar nimada va ularni qanday kamaytiraman?",
        ]
        return answer, followups

    # 4. General Format / Verdict / Risk Question
    verdict = (
        "Juda kuchli nuqta — investitsiya uchun tavsiya etiladi."
        if score >= 80
        else "Barqaror salohiyat — to‘g‘ri format va ijara intizomi bilan foydali bo‘ladi."
        if score >= 55
        else "Xavf yuqori — ochishdan oldin 'Bo‘sh Bozor' radarida 240–440m atrofdagi kuchliroq nuqtalarni solishtiring."
    )
    dominant_driver = (
        "yuqori metro/tranzit oqimi (tezkor xizmat va takeaway hal qiluvchi)"
        if transit >= res_score
        else "zich turar-joy massivi (doimiy qo‘shni mijozlar va yetkazib berish hal qiluvchi)"
    )

    answer = (
        f"**{loc} ({district}) bo‘yicha MakonAI xulosasi (MakonScore: {score}/100):**\n\n"
        f"• **Hukm:** {verdict}\n"
        f"• **Asosiy drayver:** Bu yerda {dominant_driver}. Kunlik oqim ~**{daily_flow:,}**, Huff bozor ulushingiz ~**{huff_share}%**.\n"
        f"• **Moliyaviy chegara:** Oylik aylanma prognozi **${rev_min:,}–${rev_max:,}**, zararsizlik uchun kuniga **{break_even} ta** xarid kerak. "
        f"Ijara muzokarasida **${target_rent}/m²** atrofida ushlab turing."
    )
    followups = [
        "Ijara egasi bilan qancha narxga savdolashishim kerak?",
        "Yaqin raqobatchilarni qanday yengish mumkin?",
        "Birinchi 90 kunlik ochilish va marketing rejasi",
    ]
    return answer, followups


def _gemini_model_candidates() -> List[str]:
    ordered = [
        (settings.GEMINI_MODEL or "").strip() or "gemini-flash-lite-latest",
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
        "gemini-3.1-flash-lite",
    ]
    seen = set()
    return [m for m in ordered if m and not (m in seen or seen.add(m))]


_RETRYABLE_STATUS_CODES = (400, 404, 429, 500, 502, 503, 504)


async def consult_makon_ai(
    question: str,
    location_context: Dict[str, Any],
    history: List[Dict[str, str]],
) -> Dict[str, Any]:
    """
    Answers founder strategy questions grounded in real spatial & financial metrics.
    Uses Gemini API when GEMINI_API_KEY is configured, with automatic per-model fallback
    on 404/429/503/timeout and deterministic Uzbek strategist fallback.
    """
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if api_key:
        brief = _build_spatial_context_brief(location_context)
        system_instruction = (
            "Sen MakonSense AI — O‘zbekiston (Toshkent va viloyatlar) tijoriy ko‘chmas mulk, "
            "retail va HoReCa joylashuv strategiyasi bo‘yicha tajribali B2B maslahatchisan. "
            "Faqat o‘zbek tilida (lotin alifbosida), aniq raqamlarga tayangan, lo‘nda va amaliy javob ber "
            "(ko‘pi bilan 4-5 ta qisqa band). Faqat quyidagi real fazoviy ma’lumotlarga tayan, uydirma raqam qo‘shma:\n\n"
            f"{brief}"
        )

        contents = []
        for turn in history[-6:]:
            role = "model" if turn.get("role") == "assistant" else "user"
            text = (turn.get("content") or "").strip()
            if text:
                contents.append({"role": role, "parts": [{"text": text}]})
        contents.append({"role": "user", "parts": [{"text": question.strip()}]})

        async with httpx.AsyncClient(timeout=12.0) as client:
            for model_name in _gemini_model_candidates():
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{model_name}:generateContent"
                )
                try:
                    resp = await client.post(
                        url,
                        headers={"x-goog-api-key": api_key},
                        json={
                            "system_instruction": {"parts": [{"text": system_instruction}]},
                            "contents": contents,
                            "generationConfig": {
                                "temperature": 0.45,
                                "maxOutputTokens": 2048,
                            },
                        },
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates") or []
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts") or []
                            reply_text = "".join(
                                p.get("text", "") for p in parts if not p.get("thought")
                            ).strip()
                            if reply_text:
                                return {
                                    "answer": reply_text,
                                    "ai_mode": f"gemini:{model_name}",
                                    "suggested_followups": [
                                        "Ijara egasi bilan qancha narxga savdolashishim kerak?",
                                        "Yaqin raqobatchilarni qanday yengish mumkin?",
                                        "Birinchi 90 kunlik ochilish va marketing rejasi",
                                    ],
                                }
                    else:
                        logger.warning(
                            f"Gemini API ({model_name}) returned {resp.status_code}: {resp.text[:160]}"
                        )
                        if resp.status_code not in _RETRYABLE_STATUS_CODES:
                            break
                except Exception as exc:
                    logger.warning(
                        f"Gemini API ({model_name}) failed ({type(exc).__name__}): {exc}"
                    )
                    continue

    answer, followups = _deterministic_uzbek_advisor(question, location_context)
    return {
        "answer": answer,
        "ai_mode": "makonai-spatial-engine",
        "suggested_followups": followups,
    }


# ====================================================================
# MakonAI 2.0 — Agentic City Spot Finder (UZ / RU / EN Natural Language)
# ====================================================================

UZBEKISTAN_SPOT_INDEX: List[Dict[str, Any]] = [
    {
        "id": "spot-oybek",
        "name": "Oybek & Mirabad Avenue",
        "district": "Mirobod tumani",
        "region": "Toshkent sh.",
        "lat": 41.2981,
        "lon": 69.2783,
        "metro_name": "Oybek",
        "metro_distance_m": 120,
        "rent_sqm": 36,
        "transit": 94,
        "anchor": 91,
        "residential": 84,
        "competition": 62,
        "tags": ["premium", "office", "gastro", "mirobod", "oybek"],
    },
    {
        "id": "spot-shevchenko",
        "name": "Taras Shevchenko Gastro-Koridor",
        "district": "Mirobod tumani",
        "region": "Toshkent sh.",
        "lat": 41.3036,
        "lon": 69.2764,
        "metro_name": "Ming O'rik",
        "metro_distance_m": 320,
        "rent_sqm": 38,
        "transit": 88,
        "anchor": 93,
        "residential": 79,
        "competition": 68,
        "tags": ["premium", "gastro", "cafe", "mirobod", "evening"],
    },
    {
        "id": "spot-amir-temur",
        "name": "Amir Temur Xiyoboni & WIUT",
        "district": "Yunusobod / Mirobod tumani",
        "region": "Toshkent sh.",
        "lat": 41.3120,
        "lon": 69.2800,
        "metro_name": "Amir Temur Xiyoboni",
        "metro_distance_m": 95,
        "rent_sqm": 35,
        "transit": 97,
        "anchor": 92,
        "residential": 76,
        "competition": 64,
        "tags": ["transit", "student", "office", "yunusobod", "mirobod"],
    },
    {
        "id": "spot-tashkent-city",
        "name": "Tashkent City Boulevard & Mall",
        "district": "Shayxontohur tumani",
        "region": "Toshkent sh.",
        "lat": 41.3145,
        "lon": 69.2485,
        "metro_name": "Paxtakor / Alisher Navoiy",
        "metro_distance_m": 340,
        "rent_sqm": 42,
        "transit": 92,
        "anchor": 97,
        "residential": 88,
        "competition": 58,
        "tags": ["premium", "mall", "retail", "shayxontohur"],
    },
    {
        "id": "spot-chilonzor",
        "name": "Chilonzor Metro & Savdo Markazi",
        "district": "Chilonzor tumani",
        "region": "Toshkent sh.",
        "lat": 41.2728,
        "lon": 69.2062,
        "metro_name": "Chilonzor",
        "metro_distance_m": 110,
        "rent_sqm": 23,
        "transit": 95,
        "anchor": 86,
        "residential": 93,
        "competition": 52,
        "tags": ["mass", "residential", "chilonzor", "pharmacy", "supermarket"],
    },
    {
        "id": "spot-novza",
        "name": "Novza & Bunyodkor Koridori",
        "district": "Chilonzor tumani",
        "region": "Toshkent sh.",
        "lat": 41.2917,
        "lon": 69.2273,
        "metro_name": "Novza",
        "metro_distance_m": 140,
        "rent_sqm": 24,
        "transit": 90,
        "anchor": 82,
        "residential": 86,
        "competition": 38,
        "tags": ["balanced", "chilonzor", "low_comp", "cafe", "school"],
    },
    {
        "id": "spot-bodomzor",
        "name": "Bodomzor & TATU IT-Klasteri",
        "district": "Yunusobod tumani",
        "region": "Toshkent sh.",
        "lat": 41.3364,
        "lon": 69.2842,
        "metro_name": "Bodomzor",
        "metro_distance_m": 165,
        "rent_sqm": 25,
        "transit": 88,
        "anchor": 89,
        "residential": 84,
        "competition": 34,
        "tags": ["student", "office", "yunusobod", "low_comp", "cafe", "school"],
    },
    {
        "id": "spot-mega-planet",
        "name": "Yunusobod & Mega Planet",
        "district": "Yunusobod tumani",
        "region": "Toshkent sh.",
        "lat": 41.3654,
        "lon": 69.2907,
        "metro_name": "Yunusobod",
        "metro_distance_m": 145,
        "rent_sqm": 22,
        "transit": 89,
        "anchor": 90,
        "residential": 92,
        "competition": 44,
        "tags": ["residential", "mall", "yunusobod", "family"],
    },
    {
        "id": "spot-buyuk-ipak",
        "name": "Buyuk Ipak Yo'li (Maksim Gorkiy)",
        "district": "Mirzo Ulug'bek tumani",
        "region": "Toshkent sh.",
        "lat": 41.3262,
        "lon": 69.3347,
        "metro_name": "Buyuk Ipak Yo'li",
        "metro_distance_m": 130,
        "rent_sqm": 26,
        "transit": 93,
        "anchor": 87,
        "residential": 90,
        "competition": 42,
        "tags": ["balanced", "mirzo ulug'bek", "family", "pharmacy", "cafe"],
    },
    {
        "id": "spot-c1",
        "name": "C-1 (Markaz-1) & Ecopark",
        "district": "Mirzo Ulug'bek tumani",
        "region": "Toshkent sh.",
        "lat": 41.3125,
        "lon": 69.2932,
        "metro_name": "Hamid Olimjon",
        "metro_distance_m": 390,
        "rent_sqm": 29,
        "transit": 82,
        "anchor": 86,
        "residential": 88,
        "competition": 36,
        "tags": ["premium", "family", "mirzo ulug'bek", "low_comp", "cafe"],
    },
    {
        "id": "spot-rustaveli",
        "name": "Shota Rustaveli & Yakkasaroy",
        "district": "Yakkasaroy tumani",
        "region": "Toshkent sh.",
        "lat": 41.2896,
        "lon": 69.2572,
        "metro_name": "Oybek",
        "metro_distance_m": 650,
        "rent_sqm": 30,
        "transit": 83,
        "anchor": 85,
        "residential": 87,
        "competition": 41,
        "tags": ["yakkasaroy", "office", "retail", "cafe"],
    },
    {
        "id": "spot-beruniy",
        "name": "Beruniy & Talabalar Shaharchasi",
        "district": "Olmazor tumani",
        "region": "Toshkent sh.",
        "lat": 41.3448,
        "lon": 69.2065,
        "metro_name": "Beruniy",
        "metro_distance_m": 140,
        "rent_sqm": 20,
        "transit": 91,
        "anchor": 90,
        "residential": 85,
        "competition": 32,
        "tags": ["student", "olmazor", "low_rent", "low_comp", "school", "cafe"],
    },
    {
        "id": "spot-chorsu",
        "name": "Chorsu & Eski Shahar",
        "district": "Shayxontohur / Olmazor",
        "region": "Toshkent sh.",
        "lat": 41.3271,
        "lon": 69.2346,
        "metro_name": "Chorsu",
        "metro_distance_m": 115,
        "rent_sqm": 28,
        "transit": 98,
        "anchor": 95,
        "residential": 89,
        "competition": 66,
        "tags": ["bazaar", "mass", "shayxontohur", "olmazor", "retail"],
    },
    {
        "id": "spot-parkent",
        "name": "Parkent & Yashnobod Savdo Yo'lagi",
        "district": "Yashnobod tumani",
        "region": "Toshkent sh.",
        "lat": 41.3085,
        "lon": 69.3274,
        "metro_name": "Do'stlik / Texnopark",
        "metro_distance_m": 460,
        "rent_sqm": 19,
        "transit": 81,
        "anchor": 80,
        "residential": 89,
        "competition": 26,
        "tags": ["yashnobod", "low_rent", "low_comp", "residential", "pharmacy", "supermarket"],
    },
    {
        "id": "spot-sergeli",
        "name": "Sergeli Yangi Hayot Massivi",
        "district": "Sergeli tumani",
        "region": "Toshkent sh.",
        "lat": 41.2248,
        "lon": 69.2185,
        "metro_name": "Sergeli",
        "metro_distance_m": 180,
        "rent_sqm": 16,
        "transit": 86,
        "anchor": 78,
        "residential": 92,
        "competition": 24,
        "tags": ["sergeli", "low_rent", "low_comp", "residential", "pharmacy", "supermarket"],
    },
    {
        "id": "spot-farhod",
        "name": "Farhod Bozori & Uchtepa Markazi",
        "district": "Uchtepa tumani",
        "region": "Toshkent sh.",
        "lat": 41.2836,
        "lon": 69.1856,
        "metro_name": "Chilonzor",
        "metro_distance_m": 920,
        "rent_sqm": 18,
        "transit": 79,
        "anchor": 84,
        "residential": 90,
        "competition": 29,
        "tags": ["uchtepa", "low_rent", "low_comp", "bazaar", "supermarket", "pharmacy"],
    },
    {
        "id": "spot-qoyliq",
        "name": "Qo'yliq & Compass Savdo Hab",
        "district": "Bektemir tumani",
        "region": "Toshkent sh.",
        "lat": 41.2389,
        "lon": 69.3274,
        "metro_name": "Qo'yliq",
        "metro_distance_m": 150,
        "rent_sqm": 17,
        "transit": 91,
        "anchor": 86,
        "residential": 82,
        "competition": 35,
        "tags": ["bektemir", "low_rent", "transit", "retail"],
    },
    {
        "id": "spot-samarqand",
        "name": "Samarqand — Registon & Universitet Xiyoboni",
        "district": "Samarqand shahri",
        "region": "Samarqand vil.",
        "lat": 39.6542,
        "lon": 66.9758,
        "metro_name": None,
        "metro_distance_m": None,
        "rent_sqm": 20,
        "transit": 88,
        "anchor": 94,
        "residential": 81,
        "competition": 42,
        "tags": ["samarqand", "tourist", "cafe", "retail"],
    },
    {
        "id": "spot-buxoro",
        "name": "Buxoro — Labi Hovuz & Markaz",
        "district": "Buxoro shahri",
        "region": "Buxoro vil.",
        "lat": 39.7732,
        "lon": 64.4215,
        "metro_name": None,
        "metro_distance_m": None,
        "rent_sqm": 17,
        "transit": 84,
        "anchor": 91,
        "residential": 78,
        "competition": 34,
        "tags": ["buxoro", "tourist", "low_rent", "cafe"],
    },
    {
        "id": "spot-fargona",
        "name": "Farg'ona — Al-Farg'oniy Markazi",
        "district": "Farg'ona shahri",
        "region": "Farg'ona vil.",
        "lat": 40.3842,
        "lon": 71.7843,
        "metro_name": None,
        "metro_distance_m": None,
        "rent_sqm": 16,
        "transit": 85,
        "anchor": 86,
        "residential": 86,
        "competition": 31,
        "tags": ["fargona", "low_rent", "low_comp", "pharmacy", "retail"],
    },
    {
        "id": "spot-andijon",
        "name": "Andijon — Bobur Shoh Ko'chasi",
        "district": "Andijon shahri",
        "region": "Andijon vil.",
        "lat": 40.7821,
        "lon": 72.3442,
        "metro_name": None,
        "metro_distance_m": None,
        "rent_sqm": 16,
        "transit": 87,
        "anchor": 88,
        "residential": 88,
        "competition": 33,
        "tags": ["andijon", "low_rent", "supermarket", "pharmacy"],
    },
    {
        "id": "spot-namangan",
        "name": "Namangan — Chorsu Markazi",
        "district": "Namangan shahri",
        "region": "Namangan vil.",
        "lat": 41.0011,
        "lon": 71.6683,
        "metro_name": None,
        "metro_distance_m": None,
        "rent_sqm": 15,
        "transit": 86,
        "anchor": 87,
        "residential": 87,
        "competition": 28,
        "tags": ["namangan", "low_rent", "low_comp"],
    },
]

_DISTRICT_ALIASES: Dict[str, List[str]] = {
    "mirobod": ["mirobod", "mirabad", "мирабад", "oybek", "ойбек", "shevchenko", "шевченко"],
    "chilonzor": ["chilonzor", "chilanzar", "чиланзар", "novza", "новза"],
    "yunusobod": ["yunusobod", "yunusabad", "юнусабад", "bodomzor", "бодомзор", "mega planet"],
    "mirzo ulug'bek": ["mirzo", "ulug'bek", "ulugbek", "улугбек", "buyuk ipak", "gorkiy", "c-1", "ц-1"],
    "shayxontohur": ["shayxontohur", "shaykhantahur", "шайхантахур", "tashkent city", "chorsu", "чорсу"],
    "yakkasaroy": ["yakkasaroy", "yakasaray", "яккасарай", "rustaveli", "руставели"],
    "olmazor": ["olmazor", "almazar", "алмазар", "beruniy", "беруни"],
    "sergeli": ["sergeli", "сергели", "yangihayot", "янгихаёт"],
    "yashnobod": ["yashnobod", "yashnabad", "яшнабад", "parkent", "паркент"],
    "uchtepa": ["uchtepa", "учтепа", "farhod", "фархад"],
    "bektemir": ["bektemir", "бектемир", "qo'yliq", "qoyliq", "куйлюк"],
    "samarqand": ["samarqand", "samarkand", "самарканд"],
    "buxoro": ["buxoro", "bukhara", "бухара"],
    "fargona": ["farg'ona", "fargona", "fergana", "фергана"],
    "andijon": ["andijon", "andijan", "андижан"],
    "namangan": ["namangan", "наманган"],
}


def _detect_category_from_query(q: str, default_category: str) -> str:
    if any(k in q for k in ("dorixona", "apteka", "аптек", "pharm", "klinika", "tibb")):
        return "pharmacy"
    if any(k in q for k in ("supermarket", "minimarket", "oziq-ovqat", "продуктов", "маркет", "grocery")):
        return "supermarket"
    if any(k in q for k in ("o'quv", "oquv", "maktab", "kurs", "ielts", "школ", "учебн", "education", "school")):
        return "school"
    if any(k in q for k in ("kiyim", "do'kon", "dokon", "retail", "шоурум", "showroom", "магази", "fashion", "elektron")):
        return "retail"
    if any(k in q for k in ("kafe", "qahva", "coffee", "restoran", "fast food", "fast-food", "bakery", "кофей", "кафе", "ресторан", "horeca")):
        return "cafe"
    return default_category if default_category in ("cafe", "pharmacy", "supermarket", "school", "retail") else "cafe"


async def find_top_city_spots(
    query: str,
    default_category: str = "cafe",
    radius_meters: int = 500,
    limit: int = 5,
) -> Dict[str, Any]:
    """
    Parses natural-language Uzbek/Russian/English location search queries into explicit spatial constraints,
    ranks candidate corridors across Uzbekistan, and returns clickable map spots with transparent rationale.
    """
    q = query.lower().replace("‘", "'").replace("’", "'").replace("`", "'")
    category = _detect_category_from_query(q, default_category)

    matched_districts: List[str] = []
    for canonical, aliases in _DISTRICT_ALIASES.items():
        if any(alias in q for alias in aliases):
            matched_districts.append(canonical)

    wants_low_comp = any(k in q for k in ("raqobat kam", "raqobati kam", "bo'sh", "bosh", "мало конкурент", "без конкурент", "low comp"))
    wants_low_rent = any(k in q for k in ("arzon", "byudjet", "hamyonbop", "дешев", "недорог", "low rent", "budget"))
    wants_metro = any(k in q for k in ("metro", "метро", "bekat", "tranzit", "транзит"))
    wants_student = any(k in q for k in ("talaba", "universitet", "студент", "университет", "student"))
    wants_premium = any(k in q for k in ("premium", "премиум", "yuqori chek", "высокий чек", "flagship"))

    # Parse explicit max metro distance (e.g. "300m", "400 m", "500 metr")
    max_metro_m: Optional[int] = None
    m_dist = re.search(r"(\d{2,4})\s*(?:m|metr|метр)", q)
    if m_dist and wants_metro:
        parsed_m = int(m_dist.group(1))
        if 100 <= parsed_m <= 1500:
            max_metro_m = parsed_m

    # Parse explicit max rent (e.g. "$25", "25$", "25 dollar")
    max_rent_sqm: Optional[int] = None
    m_rent = re.search(r"(?:\$\s*(\d{1,3})|(\d{1,3})\s*(?:\$|dollar|долл))", q)
    if m_rent:
        val = int(m_rent.group(1) or m_rent.group(2))
        if 8 <= val <= 120:
            max_rent_sqm = val

    cat_weights = {
        "cafe": (0.33, 0.28, 0.19, 0.20),
        "pharmacy": (0.24, 0.19, 0.34, 0.23),
        "supermarket": (0.22, 0.22, 0.35, 0.21),
        "retail": (0.30, 0.34, 0.16, 0.20),
        "school": (0.27, 0.24, 0.31, 0.18),
    }
    wt, wa, wr, wc = cat_weights.get(category, cat_weights["cafe"])

    rev_multipliers = {
        "cafe": (210, 290),
        "pharmacy": (190, 265),
        "supermarket": (310, 440),
        "retail": (230, 330),
        "school": (160, 235),
    }
    rev_lo_m, rev_hi_m = rev_multipliers.get(category, (200, 280))

    scored: List[Tuple[float, Dict[str, Any]]] = []
    for item in UZBEKISTAN_SPOT_INDEX:
        haystack = f"{item['name']} {item['district']} {item['region']} {' '.join(item['tags'])}".lower()

        # Soft/hard district matching
        district_match = not matched_districts or any(
            any(alias in haystack for alias in _DISTRICT_ALIASES.get(d, [d]))
            for d in matched_districts
        )
        if matched_districts and not district_match:
            continue

        if max_metro_m is not None:
            if item["metro_distance_m"] is None or item["metro_distance_m"] > max_metro_m + 80:
                continue

        if max_rent_sqm is not None and item["rent_sqm"] > max_rent_sqm + 3:
            continue

        pos = (wt * item["transit"] + wa * item["anchor"] + wr * item["residential"]) / (wt + wa + wr)
        comp_pen = (item["competition"] / 100.0) * (wc * 18.0)
        base_score = min(98.5, max(45.0, pos - comp_pen))

        rank_boost = 0.0
        reasons: List[str] = []
        if wants_low_comp:
            rank_boost += max(0.0, (55 - item["competition"]) * 0.38)
            if item["competition"] <= 38:
                reasons.append("Raqobat bosimi past (erkin ulush)")
        if wants_low_rent:
            rank_boost += max(0.0, (30 - item["rent_sqm"]) * 0.55)
            if item["rent_sqm"] <= 22:
                reasons.append(f"Hamyonbop ijara (~${item['rent_sqm']}/m²)")
        if wants_metro and item["metro_distance_m"] is not None:
            rank_boost += max(0.0, (500 - item["metro_distance_m"]) / 45.0)
            if item["metro_distance_m"] <= 250:
                reasons.append(f"{item['metro_name']} metrosiga {item['metro_distance_m']}m")
        if wants_student and "student" in item["tags"]:
            rank_boost += 9.5
            reasons.append("Yuqori talabalar va yoshlar oqimi")
        if wants_premium and "premium" in item["tags"]:
            rank_boost += 8.0
            reasons.append("Yuqori o‘rtacha chekli premium auditoriya")
        if category in item["tags"]:
            rank_boost += 4.0

        if not reasons:
            if item["metro_distance_m"] and item["metro_distance_m"] <= 200:
                reasons.append(f"{item['metro_name']} metrosiga {item['metro_distance_m']}m + kuchli oqim")
            elif item["residential"] >= 88:
                reasons.append("Zich turar-joy va barqaror kunlik talab")
            else:
                reasons.append("Tranzit va tortish markazlari muvozanati yuqori")

        rev_min_k = max(9, round((base_score * rev_lo_m) / 1000))
        rev_max_k = max(rev_min_k + 4, round((base_score * rev_hi_m) / 1000))
        comp_label = (
            "Past" if item["competition"] <= 35 else "O‘rtacha" if item["competition"] <= 55 else "Yuqori"
        )

        scored.append(
            (
                base_score + rank_boost,
                {
                    "id": item["id"],
                    "name": item["name"],
                    "district": item["district"],
                    "region": item["region"],
                    "latitude": item["lat"],
                    "longitude": item["lon"],
                    "category": category,
                    "score": round(base_score, 1),
                    "estimated_rent_sqm_usd": item["rent_sqm"],
                    "monthly_revenue_range": f"${rev_min_k}k–${rev_max_k}k",
                    "metro_name": item["metro_name"],
                    "metro_distance_m": item["metro_distance_m"],
                    "competitors_level": comp_label,
                    "reason": " · ".join(reasons[:2]),
                },
            )
        )

    # If strict filters yielded zero rows, relax gracefully and inform the user
    relaxed = False
    if not scored:
        relaxed = True
        for item in UZBEKISTAN_SPOT_INDEX[:8]:
            pos = (wt * item["transit"] + wa * item["anchor"] + wr * item["residential"]) / (wt + wa + wr)
            base_score = round(min(97.0, max(50.0, pos - (item["competition"] / 100.0) * 3.5)), 1)
            rev_min_k = max(10, round((base_score * rev_lo_m) / 1000))
            rev_max_k = max(rev_min_k + 4, round((base_score * rev_hi_m) / 1000))
            scored.append(
                (
                    base_score,
                    {
                        "id": item["id"],
                        "name": item["name"],
                        "district": item["district"],
                        "region": item["region"],
                        "latitude": item["lat"],
                        "longitude": item["lon"],
                        "category": category,
                        "score": base_score,
                        "estimated_rent_sqm_usd": item["rent_sqm"],
                        "monthly_revenue_range": f"${rev_min_k}k–${rev_max_k}k",
                        "metro_name": item["metro_name"],
                        "metro_distance_m": item["metro_distance_m"],
                        "competitors_level": "O‘rtacha",
                        "reason": "Kengaytirilgan qidiruv bo‘yicha eng yaqin muqobil nuqta",
                    },
                )
            )

    scored.sort(key=lambda pair: pair[0], reverse=True)
    top_spots = [pair[1] for pair in scored[:limit]]

    cat_names_uz = {
        "cafe": "Kafe & HoReCa",
        "pharmacy": "Dorixona",
        "supermarket": "Supermarket",
        "retail": "Chakana savdo",
        "school": "O‘quv markazi",
    }
    parsed_filters: List[str] = [f"Soha: {cat_names_uz.get(category, category)}"]
    if matched_districts:
        parsed_filters.append("Hudud: " + ", ".join(d.title() for d in matched_districts[:3]))
    if wants_low_comp:
        parsed_filters.append("Prioritet: Past raqobat")
    if wants_low_rent or max_rent_sqm:
        parsed_filters.append(f"Ijara <= ${max_rent_sqm}/m²" if max_rent_sqm else "Prioritet: Hamyonbop ijara")
    if max_metro_m:
        parsed_filters.append(f"Metro <= {max_metro_m}m")
    elif wants_metro:
        parsed_filters.append("Prioritet: Metro yaqinligi")
    if wants_student:
        parsed_filters.append("Auditoriya: Talabalar")
    if wants_premium:
        parsed_filters.append("Segment: Premium")

    top_name = top_spots[0]["name"] if top_spots else "Toshkent"
    summary = (
        f"Aniq cheklovlar bo‘yicha to‘g‘ridan-to‘g‘ri nomzod topilmadi, shuning uchun eng yaqin **{len(top_spots)} ta** muqobil nuqta tanlandi."
        if relaxed
        else f"So‘rovingiz bo‘yicha **{len(top_spots)} ta** eng mos nuqta saralandi. Yetakchi nomzod: **{top_name}** ({top_spots[0]['score']}/100, ~${top_spots[0]['estimated_rent_sqm_usd']}/m²)."
    )

    return {
        "summary": summary,
        "ai_mode": "makonai-spatial-agent",
        "parsed_filters": parsed_filters,
        "detected_category": category,
        "spots": top_spots,
    }


# ====================================================================
# MakonAI 2.0 — Storefront & Street Vision AI Audit
# ====================================================================

def _strip_data_url(raw_b64: str) -> Tuple[str, Optional[str]]:
    if raw_b64.startswith("data:") and "," in raw_b64:
        header, payload = raw_b64.split(",", 1)
        mime_match = re.search(r"data:([^;]+);base64", header)
        return payload.strip(), (mime_match.group(1) if mime_match else None)
    return raw_b64.strip(), None


def _spatial_visibility_checklist_fallback(
    ctx: Dict[str, Any], notes: Optional[str], has_image: bool
) -> Dict[str, Any]:
    """
    Honest spatial-visibility baseline when GEMINI_API_KEY is not configured.
    Clearly marks vision_active=False and never claims to have visually inspected pixels.
    """
    transit = int(float(ctx.get("transit_score") or 72))
    anchor = int(float(ctx.get("anchor_score") or 70))
    parking_count = int(ctx.get("parking_spots_count") or 0)
    bus_stops = int(ctx.get("bus_stops_count") or 0)
    loc = ctx.get("location_label", "tanlangan nuqta")

    visibility = min(92, max(54, int(transit * 0.55 + anchor * 0.35)))
    signage = min(88, max(58, int(62 + (anchor - 50) * 0.45)))
    parking = min(90, max(45, 56 + min(30, parking_count * 7)))
    pedestrian = min(94, max(52, int(transit * 0.72 + min(18, bus_stops * 3))))
    overall = round((visibility + signage + parking + pedestrian) / 4)

    verdict = (
        f"{loc} fazoviy ko‘rinuvchanlik profili baholandi (Bazaviy rejim: jonli rasm tahlili uchun serverda GEMINI_API_KEY faollashtirilganda Gemini Vision ishga tushadi)."
        if has_image
        else f"{loc} uchun ko‘cha ko‘rinuvchanligi va parkovka chek-listi tayyorlandi."
    )

    strengths = [
        f"Tranzit va piyoda yo‘lagi salohiyati ({pedestrian}/100) tashqi vitrina konversiyasi uchun qulay.",
        (
            f"Atrofda {parking_count} ta rasmiy parkovka hududi qayd etilgan."
            if parking_count > 0
            else "Piyoda oqimiga tayangan 1-qator kirish formati ustunlik beradi."
        ),
    ]
    risks = [
        "Daraxt soyasi, qo‘shni bannerlar yoki qadamli zina (stupa) kirish konversiyasini 15–25% pasaytirishi mumkin.",
        (
            "Ochiq xaritada yaqin parkovka nuqtalari kam — avto-mijozlar uchun to‘xtash qulayligini joyida tekshiring."
            if parking_count == 0
            else "Kechki pik soatlarda kirish qismi yoritilishini kuchaytirish zarur."
        ),
    ]
    action_items = [
        "Vitrina oynasini kamida 65% shaffof qoldiring va tashqi yorug‘lik peshlavhasini ko‘cha oqimiga 90° burchakda (konsol) o‘rnating.",
        "Kirish eshigini pog‘onasiz yoki keng qulay pandus bilan loyihalang.",
        "Ertalab 08:30 va kechqurun 18:30 da 15 daqiqa real o‘tuvchilarni sanab, kutilgan oqim bilan solishtiring.",
    ]
    if notes and notes.strip():
        action_items.append(f"Eslatmangiz bo‘yicha tekshiruv: “{notes.strip()[:120]}”")

    return {
        "ai_mode": "spatial-visibility-checklist",
        "vision_active": False,
        "overall_score": overall,
        "visibility_score": visibility,
        "signage_score": signage,
        "parking_access_score": parking,
        "pedestrian_appeal_score": pedestrian,
        "verdict": verdict,
        "strengths": strengths,
        "risks": risks,
        "action_items": action_items,
    }


async def audit_storefront_vision(
    image_base64: Optional[str],
    mime_type: str,
    notes: Optional[str],
    location_context: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Multimodal storefront & street-level visibility audit powered by Gemini Vision.
    Transparently falls back to spatial visibility checklist when GEMINI_API_KEY is unset.
    """
    api_key = (settings.GEMINI_API_KEY or "").strip()
    has_image = bool(image_base64 and len(image_base64.strip()) > 64)

    if api_key and has_image and image_base64:
        clean_b64, parsed_mime = _strip_data_url(image_base64)
        final_mime = parsed_mime or mime_type or "image/jpeg"
        brief = _build_spatial_context_brief(location_context)

        prompt = (
            "Sen tijoriy ko‘chmas mulk va retail fasad auditi bo‘yicha ekspert Vision AI san. "
            "Yuklangan bino/fasad/ko‘cha rasmini quyidagi joylashuv konteksti bilan birga tahlil qil va "
            "FAQAT sof JSON obyekt qaytar (markdownsiz, o‘zbek tilida lotin alifbosida):\n"
            '{"overall_score": 0-100, "visibility_score": 0-100, "signage_score": 0-100, '
            '"parking_access_score": 0-100, "pedestrian_appeal_score": 0-100, '
            '"verdict": "1-2 jumlali aniq xulosa", '
            '"strengths": ["2-3 ta kuchli jihat"], '
            '"risks": ["2-3 ta ko‘ringan jismoniy xavf"], '
            '"action_items": ["2-3 ta amaliy yaxshilash"]}\n\n'
            f"Joylashuv konteksti:\n{brief}\n"
            + (f"Mijoz izohi: {notes}\n" if notes else "")
        )

        async with httpx.AsyncClient(timeout=18.0) as client:
            for model_name in _gemini_model_candidates():
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{model_name}:generateContent"
                )
                try:
                    resp = await client.post(
                        url,
                        headers={"x-goog-api-key": api_key},
                        json={
                            "contents": [
                                {
                                    "role": "user",
                                    "parts": [
                                        {"text": prompt},
                                        {
                                            "inline_data": {
                                                "mime_type": final_mime,
                                                "data": clean_b64,
                                            }
                                        },
                                    ],
                                }
                            ],
                            "generationConfig": {
                                "temperature": 0.3,
                                "maxOutputTokens": 2048,
                                "responseMimeType": "application/json",
                            },
                        },
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates") or []
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts") or []
                            raw_text = "".join(
                                p.get("text", "") for p in parts if not p.get("thought")
                            ).strip()
                            raw_text = re.sub(r"^```json\s*|\s*```$", "", raw_text)
                            parsed = json.loads(raw_text)
                            return {
                                "ai_mode": f"gemini-vision:{model_name}",
                                "vision_active": True,
                                "overall_score": int(max(0, min(100, parsed.get("overall_score", 72)))),
                                "visibility_score": int(max(0, min(100, parsed.get("visibility_score", 72)))),
                                "signage_score": int(max(0, min(100, parsed.get("signage_score", 70)))),
                                "parking_access_score": int(max(0, min(100, parsed.get("parking_access_score", 65)))),
                                "pedestrian_appeal_score": int(max(0, min(100, parsed.get("pedestrian_appeal_score", 75)))),
                                "verdict": str(parsed.get("verdict") or "Fasad vizual auditi yakunlandi."),
                                "strengths": list(parsed.get("strengths") or [])[:4],
                                "risks": list(parsed.get("risks") or [])[:4],
                                "action_items": list(parsed.get("action_items") or [])[:4],
                            }
                    else:
                        logger.warning(
                            f"Gemini Vision ({model_name}) returned {resp.status_code}: {resp.text[:160]}"
                        )
                        if resp.status_code not in _RETRYABLE_STATUS_CODES:
                            break
                except Exception as exc:
                    logger.warning(
                        f"Gemini Vision ({model_name}) failed ({type(exc).__name__}): {exc}"
                    )
                    continue

    return _spatial_visibility_checklist_fallback(location_context, notes, has_image)
