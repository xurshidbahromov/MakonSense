import time
from collections import defaultdict, deque
from typing import Deque, Dict, Tuple

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

from app.core.config import settings

# (prefix, max_requests, window_seconds)
RATE_LIMIT_RULES: Tuple[Tuple[str, int, int], ...] = (
    ("/api/v1/auth/", 25, 60),
    ("/api/v1/ai/", 18, 60),
    ("/api/v1/billing/checkout", 20, 60),
    ("/api/v1/billing/orders/", 25, 60),
    ("/api/v1/leads", 15, 60),
)


class SlidingWindowRateLimitMiddleware(BaseHTTPMiddleware):
    """Lightweight in-memory sliding-window rate limiter protecting auth, AI, and billing endpoints."""

    def __init__(self, app):
        super().__init__(app)
        self._buckets: Dict[Tuple[str, str], Deque[float]] = defaultdict(deque)

    def _get_client_ip(self, request: Request) -> str:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        if request.client and request.client.host:
            return request.client.host
        return "unknown"

    async def dispatch(self, request: Request, call_next):
        if not settings.RATE_LIMIT_ENABLED:
            return await call_next(request)

        path = request.url.path
        matched_rule = None
        for prefix, limit, window in RATE_LIMIT_RULES:
            if path.startswith(prefix):
                matched_rule = (prefix, limit, window)
                break

        if matched_rule is None:
            return await call_next(request)

        prefix, limit, window = matched_rule
        ip = self._get_client_ip(request)
        key = (ip, prefix)
        now = time.monotonic()
        bucket = self._buckets[key]

        while bucket and (now - bucket[0]) > window:
            bucket.popleft()

        if len(bucket) >= limit:
            retry_after = max(1, int(window - (now - bucket[0])))
            return JSONResponse(
                status_code=429,
                content={
                    "detail": f"So‘rovlar limiti oshdi. {retry_after} soniyadan so‘ng qayta urinib ko‘ring.",
                },
                headers={"Retry-After": str(retry_after)},
            )

        bucket.append(now)
        return await call_next(request)
