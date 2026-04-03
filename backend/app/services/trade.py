from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.trade import TradeRepository
from app.schemas.trade import TradeCreate, TradeFilterParams, TradeListResponse, TradeRead, TradeUpdate


class TradeService:
    def __init__(self, session: AsyncSession) -> None:
        self.trades = TradeRepository(session)

    async def list_trades(self, user_id: int, filters: TradeFilterParams) -> TradeListResponse:
        items, total = await self.trades.list(user_id, filters)
        return TradeListResponse(
            items=[TradeRead.model_validate(trade) for trade in items],
            total=total,
            limit=filters.limit,
            offset=filters.offset,
        )

    async def create_trade(self, user_id: int, payload: TradeCreate):
        return await self.trades.create(user_id, payload)

    async def get_trade(self, user_id: int, trade_id: int):
        trade = await self.trades.get_by_id(trade_id, user_id)
        if trade is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trade not found")
        return trade

    async def update_trade(self, user_id: int, trade_id: int, payload: TradeUpdate):
        trade = await self.get_trade(user_id, trade_id)

        merged = {
            "symbol": payload.symbol if payload.symbol is not None else trade.symbol,
            "side": payload.side if payload.side is not None else trade.side,
            "status": payload.status if payload.status is not None else trade.status,
            "entry_date": payload.entry_date if payload.entry_date is not None else trade.entry_date,
            "exit_date": payload.exit_date if payload.exit_date is not None else trade.exit_date,
            "entry_price": payload.entry_price if payload.entry_price is not None else trade.entry_price,
            "exit_price": payload.exit_price if payload.exit_price is not None else trade.exit_price,
            "quantity": payload.quantity if payload.quantity is not None else trade.quantity,
            "fees": payload.fees if payload.fees is not None else trade.fees,
            "setup": payload.setup if payload.setup is not None else trade.setup,
            "notes": payload.notes if payload.notes is not None else trade.notes,
        }
        validated = TradeCreate(**merged)
        update_payload = TradeUpdate(**validated.model_dump())
        return await self.trades.update(trade, update_payload)

    async def delete_trade(self, user_id: int, trade_id: int) -> None:
        trade = await self.get_trade(user_id, trade_id)
        await self.trades.delete(trade)

