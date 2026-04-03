import os
import sys
from collections.abc import AsyncGenerator
from pathlib import Path

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

os.environ["APP_DATABASE_URL"] = "sqlite+aiosqlite:///./test.db"
os.environ["APP_SECRET_KEY"] = "test-secret"
os.environ["APP_ENVIRONMENT"] = "test"

from app.core.config import get_settings

get_settings.cache_clear()

from app.db.base import Base
from app.db.session import get_db
from app.main import create_app
from app.models import review, trade, user  # noqa: F401

TEST_DATABASE_URL = "sqlite+aiosqlite:///./test.db"
engine = create_async_engine(TEST_DATABASE_URL, future=True)
TestingSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


@pytest_asyncio.fixture(autouse=True)
async def setup_database() -> AsyncGenerator[None, None]:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
        await connection.run_sync(Base.metadata.create_all)
    yield


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    app = create_app()

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with TestingSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as test_client:
        yield test_client


@pytest.fixture
def trade_payload() -> dict:
    return {
        "symbol": "AAPL",
        "side": "long",
        "status": "closed",
        "entry_date": "2026-03-01",
        "exit_date": "2026-03-05",
        "entry_price": "100",
        "exit_price": "110",
        "quantity": "10",
        "fees": "5",
        "setup": "breakout",
        "tags": ["a_plus", "follow_plan"],
        "notes": "Strong follow through",
    }
