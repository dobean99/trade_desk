from __future__ import annotations

from datetime import date

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.review import Review


class ReviewRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_for_period(self, user_id: int, period_start: date, period_end: date) -> Review | None:
        result = await self.session.execute(
            select(Review).where(
                and_(
                    Review.user_id == user_id,
                    Review.period_start == period_start,
                    Review.period_end == period_end,
                )
            )
        )
        return result.scalar_one_or_none()

    async def create(self, user_id: int, period_start: date, period_end: date) -> Review:
        review = Review(user_id=user_id, period_start=period_start, period_end=period_end)
        self.session.add(review)
        await self.session.commit()
        await self.session.refresh(review)
        return review

    async def update(self, review: Review, payload: dict) -> Review:
        for field, value in payload.items():
            setattr(review, field, value)
        await self.session.commit()
        await self.session.refresh(review)
        return review
