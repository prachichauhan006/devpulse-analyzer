import asyncio
import json
import logging
import time
from typing import Any, Protocol

from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import settings

logger = logging.getLogger(__name__)


class CacheBackend(Protocol):
    async def get(self, key: str) -> dict[str, Any] | None: ...

    async def set(self, key: str, value: dict[str, Any], ttl: int) -> None: ...


class InMemoryCache:
    def __init__(self) -> None:
        self._items: dict[str, tuple[float, dict[str, Any]]] = {}
        self._lock = asyncio.Lock()

    async def get(self, key: str) -> dict[str, Any] | None:
        async with self._lock:
            item = self._items.get(key)
            if item is None:
                return None
            expires_at, value = item
            if expires_at <= time.monotonic():
                self._items.pop(key, None)
                return None
            return value

    async def set(self, key: str, value: dict[str, Any], ttl: int) -> None:
        async with self._lock:
            self._items[key] = (time.monotonic() + ttl, value)


class RedisCache:
    def __init__(self, url: str) -> None:
        self._client = Redis.from_url(
            url,
            decode_responses=True,
            socket_connect_timeout=1,
            socket_timeout=1,
        )

    async def get(self, key: str) -> dict[str, Any] | None:
        value = await self._client.get(key)
        return json.loads(value) if value is not None else None

    async def set(self, key: str, value: dict[str, Any], ttl: int) -> None:
        await self._client.set(key, json.dumps(value), ex=ttl)


class FallbackCache:
    def __init__(self, primary: CacheBackend, fallback: InMemoryCache) -> None:
        self._primary = primary
        self._fallback = fallback

    async def get(self, key: str) -> dict[str, Any] | None:
        try:
            value = await self._primary.get(key)
        except RedisError:
            logger.warning("Redis cache unavailable; using in-memory cache.")
            return await self._fallback.get(key)
        return value if value is not None else await self._fallback.get(key)

    async def set(self, key: str, value: dict[str, Any], ttl: int) -> None:
        await self._fallback.set(key, value, ttl)
        try:
            await self._primary.set(key, value, ttl)
        except RedisError:
            logger.warning("Redis cache unavailable; using in-memory cache.")


_memory_cache = InMemoryCache()
_cache: CacheBackend | None = None


def get_cache() -> CacheBackend:
    global _cache
    if _cache is None:
        if settings.redis_url:
            _cache = FallbackCache(RedisCache(settings.redis_url), _memory_cache)
        else:
            _cache = _memory_cache
    return _cache
