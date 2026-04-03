from __future__ import annotations

from datetime import date

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.trade import Trade
from app.schemas.trade import TradeCreate, TradeFilterParams, TradeUpdate


class TradeRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(self, user_id: int, payload: TradeCreate) -> Trade:
        trade = Trade(user_id=user_id, **payload.model_dump())
        self.session.add(trade)
        await self.session.commit()
        await self.session.refresh(trade)
        return trade

    async def get_by_id(self, trade_id: int, user_id: int) -> Trade | None:
        result = await self.session.execute(
            select(Trade).where(and_(Trade.id == trade_id, Trade.user_id == user_id))
        )
        return result.scalar_one_or_none()

    async def list(self, user_id: int, filters: TradeFilterParams) -> tuple[list[Trade], int]:
        clauses = [Trade.user_id == user_id]
        if filters.symbol:
            clauses.append(Trade.symbol.ilike(f"%{filters.symbol.upper()}%"))
        if filters.status:
            clauses.append(Trade.status == filters.status)
        if filters.side:
            clauses.append(Trade.side == filters.side)
        if filters.start_date:
            clauses.append(Trade.entry_date >= date.fromisoformat(filters.start_date))
        if filters.end_date:
            clauses.append(Trade.entry_date <= date.fromisoformat(filters.end_date))

        query = select(Trade).where(and_(*clauses)).order_by(Trade.entry_date.desc(), Trade.id.desc())
        total_query = select(func.count()).select_from(Trade).where(and_(*clauses))

        result = await self.session.execute(query.offset(filters.offset).limit(filters.limit))
        total_result = await self.session.execute(total_query)
        return list(result.scalars().all()), total_result.scalar_one()

    async def update(self, trade: Trade, payload: TradeUpdate) -> Trade:
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(trade, field, value)
        await self.session.commit()
        await self.session.refresh(trade)
        return trade

    async def delete(self, trade: Trade) -> None:
        await self.session.delete(trade)
        await self.session.commit()

    async def list_all_for_user(self, user_id: int) -> list[Trade]:
        result = await self.session.execute(
            select(Trade).where(Trade.user_id == user_id).order_by(Trade.entry_date.desc(), Trade.id.desc())
        )
        return list(result.scalars().all())
