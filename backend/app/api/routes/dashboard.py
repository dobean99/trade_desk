from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardStats, TradingHistoryStats
from app.services.dashboard import DashboardService

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
async def dashboard_stats(
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DashboardStats:
    return await DashboardService(session).get_stats(current_user.id)


@router.get("/history", response_model=TradingHistoryStats)
async def dashboard_history(
    month: str | None = Query(default=None, pattern=r"^\d{4}-\d{2}$"),
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TradingHistoryStats:
    return await DashboardService(session).get_history(current_user.id, month)
