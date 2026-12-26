import logging
from typing import Any, Dict, List, Tuple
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


async def consult_makon_ai(
    question: str,
    location_context: Dict[str, Any],
    history: List[Dict[str, str]],
) -> Dict[str, Any]:
    """
    Answers founder strategy questions grounded in real spatial & financial metrics.
    Uses Gemini API when GEMINI_API_KEY is configured, with deterministic Uzbek strategist fallback.
    """
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if api_key:
        try:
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

            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_MODEL}:generateContent?key={api_key}"
            )
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    url,
                    json={
                        "system_instruction": {"parts": [{"text": system_instruction}]},
                        "contents": contents,
                        "generationConfig": {
                            "temperature": 0.45,
                            "maxOutputTokens": 480,
                        },
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates") or []
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts") or []
                        reply_text = "".join(p.get("text", "") for p in parts).strip()
                        if reply_text:
                            return {
                                "answer": reply_text,
                                "ai_mode": f"gemini:{settings.GEMINI_MODEL}",
                                "suggested_followups": [
                                    "Ijara egasi bilan qancha narxga savdolashishim kerak?",
                                    "Yaqin raqobatchilarni qanday yengish mumkin?",
                                    "Birinchi 90 kunlik ochilish va marketing rejasi",
                                ],
                            }
                else:
                    logger.warning(f"Gemini API returned {resp.status_code}: {resp.text[:160]}")
        except Exception as exc:
            logger.warning(f"Gemini AI advisor fallback activated: {exc}")

    answer, followups = _deterministic_uzbek_advisor(question, location_context)
    return {
        "answer": answer,
        "ai_mode": "makonai-spatial-engine",
        "suggested_followups": followups,
    }
