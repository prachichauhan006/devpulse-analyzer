import asyncio
import logging
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.config import settings
from app.core.rate_limit import limiter
from app.routers import auth, repositories, users

logger = logging.getLogger("uvicorn.error")
_migration_lock = threading.Lock()
_database_migrated = False


def migrate_database() -> None:
    global _database_migrated
    with _migration_lock:
        if _database_migrated:
            logger.info("Database migrations already completed for this process.")
            return
        logger.info("Starting database migrations.")
        backend_dir = Path(__file__).resolve().parents[1]
        migration_config = Config(str(backend_dir / "alembic.ini"))
        command.upgrade(migration_config, "head")
        _database_migrated = True
        logger.info("Database migrations completed.")


async def startup() -> None:
    logger.info("DevPulse startup: preparing database.")
    await asyncio.to_thread(migrate_database)
    logger.info("DevPulse startup: database ready.")


@asynccontextmanager
async def lifespan(_: FastAPI):
    await startup()
    logger.info("DevPulse startup: application ready.")
    yield


app = FastAPI(title="DevPulse API", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(repositories.router)
