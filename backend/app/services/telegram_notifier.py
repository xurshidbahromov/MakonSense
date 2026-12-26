import logging
import httpx
from app.core.config import settings

logger = logging.getLogger("makonsense.telegram")


async def send_telegram_alert(text: str) -> bool:
    """
    Sends an instant notification to the founder's Telegram chat/channel
    when TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are configured in .env.
    Never raises so lead/order submission is never blocked.
    """
    token = (settings.TELEGRAM_BOT_TOKEN or "").strip()
    chat_id = (settings.TELEGRAM_CHAT_ID or "").strip()
    if not token or not chat_id:
        logger.info(f"[Telegram Alert Skipped - Not Configured]\n{text}")
        return False

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    try:
        async with httpx.AsyncClient(timeout=4.0) as client:
            res = await client.post(
                url,
                json={
                    "chat_id": chat_id,
                    "text": text,
                    "parse_mode": "HTML",
                    "disable_web_page_preview": True,
                },
            )
            if res.status_code == 200:
                return True
            logger.warning(f"Telegram API returned {res.status_code}: {res.text[:160]}")
            return False
    except Exception as exc:
        logger.warning(f"Telegram notification failed: {exc}")
        return False
