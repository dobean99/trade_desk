from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.trade import TradeCreate, TradeFilterParams, TradeListResponse, TradeRead, TradeUpdate
from app.services.trade import TradeService

router = APIRouter()


@router.get("", response_model=TradeListResponse)
async def list_trades(
    filters: TradeFilterParams = Depends(),
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TradeListResponse:
    return await TradeService(session).list_trades(current_user.id, filters)


@router.post("", response_model=TradeRead, status_code=status.HTTP_201_CREATED)
async def create_trade(
    payload: TradeCreate,
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TradeRead:
    trade = await TradeService(session).create_trade(current_user.id, payload)
    return TradeRead.model_validate(trade)


@router.get("/{trade_id}", response_model=TradeRead)
async def get_trade(
    trade_id: int,
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TradeRead:
    trade = await TradeService(session).get_trade(current_user.id, trade_id)
    return TradeRead.model_validate(trade)


@router.put("/{trade_id}", response_model=TradeRead)
async def update_trade(
    trade_id: int,
    payload: TradeUpdate,
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TradeRead:
    trade = await TradeService(session).update_trade(current_user.id, trade_id, payload)
    return TradeRead.model_validate(trade)


@router.delete("/{trade_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_trade(
    trade_id: int,
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    await TradeService(session).delete_trade(current_user.id, trade_id)
