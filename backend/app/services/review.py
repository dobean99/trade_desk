from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.trade import Trade
from app.repositories.review import ReviewRepository
from app.repositories.trade import TradeRepository
from app.schemas.review import ReviewBreakdownItem, ReviewRead, ReviewTradeSnapshot, ReviewUpdate


class ReviewService:
    def __init__(self, session: AsyncSession) -> None:
        self.reviews = ReviewRepository(session)
        self.trades = TradeRepository(session)

    async def get_current_review(self, user_id: int) -> ReviewRead:
        period_start, period_end = self._current_week_range()
        review = await self.reviews.get_for_period(user_id, period_start, period_end)
        if review is None:
            review = await self.reviews.create(user_id, period_start, period_end)

        trades = await self.trades.list_all_for_user(user_id)
        period_trades = [trade for trade in trades if period_start <= trade.entry_date <= period_end]
        return self._serialize_review(review, period_trades)

    async def update_current_review(self, user_id: int, payload: ReviewUpdate) -> ReviewRead:
        period_start, period_end = self._current_week_range()
        review = await self.reviews.get_for_period(user_id, period_start, period_end)
        if review is None:
            review = await self.reviews.create(user_id, period_start, period_end)

        review = await self.reviews.update(review, payload.model_dump())
        trades = await self.trades.list_all_for_user(user_id)
        period_trades = [trade for trade in trades if period_start <= trade.entry_date <= period_end]
        return self._serialize_review(review, period_trades)

    async def complete_current_review(self, user_id: int) -> ReviewRead:
        period_start, period_end = self._current_week_range()
        review = await self.reviews.get_for_period(user_id, period_start, period_end)
        if review is None:
            review = await self.reviews.create(user_id, period_start, period_end)

        review = await self.reviews.update(review, {"status": "completed"})
        trades = await self.trades.list_all_for_user(user_id)
        period_trades = [trade for trade in trades if period_start <= trade.entry_date <= period_end]
        return self._serialize_review(review, period_trades)

    def _serialize_review(self, review, trades: list[Trade]) -> ReviewRead:
        quantizer = Decimal("0.0001")
        closed_trades = [trade for trade in trades if trade.status == "closed" and trade.exit_price is not None]
        snapshots = [
            ReviewTradeSnapshot(
                id=trade.id,
                symbol=trade.symbol,
                setup=trade.setup,
                side=trade.side,
                net_pnl=self._trade_net_pnl(trade).quantize(quantizer),
            )
            for trade in closed_trades
        ]

        wins = [trade.net_pnl for trade in snapshots if trade.net_pnl > 0]
        losses = [trade.net_pnl for trade in snapshots if trade.net_pnl < 0]

        setup_breakdowns = self._build_breakdowns(closed_trades, key_fn=lambda trade: trade.setup or "Unlabeled setup")
        symbol_breakdowns = self._build_breakdowns(closed_trades, key_fn=lambda trade: trade.symbol)
        side_breakdowns = self._build_breakdowns(closed_trades, key_fn=lambda trade: trade.side.title())

        return ReviewRead(
            id=review.id,
            status=review.status,
            period_start=review.period_start,
            period_end=review.period_end,
            summary=review.summary,
            what_worked=review.what_worked,
            what_failed=review.what_failed,
            next_focus=review.next_focus,
            total_trades=len(trades),
            open_trades=sum(1 for trade in trades if trade.status == "open"),
            closed_trades=len(closed_trades),
            net_pnl=sum((item.net_pnl for item in snapshots), start=Decimal("0")).quantize(quantizer),
            win_rate=round((len(wins) / len(closed_trades)) * 100, 2) if closed_trades else 0,
            average_win=((sum(wins, start=Decimal("0")) / len(wins)) if wins else Decimal("0")).quantize(quantizer),
            average_loss=((sum(losses, start=Decimal("0")) / len(losses)) if losses else Decimal("0")).quantize(
                quantizer
            ),
            best_setup=setup_breakdowns[0] if setup_breakdowns else None,
            worst_setup=min(setup_breakdowns, key=lambda item: item.net_pnl) if setup_breakdowns else None,
            most_traded_symbol=max(symbol_breakdowns, key=lambda item: item.trades) if symbol_breakdowns else None,
            largest_loss=min(snapshots, key=lambda trade: trade.net_pnl) if snapshots else None,
            setup_breakdowns=setup_breakdowns,
            symbol_breakdowns=symbol_breakdowns,
            side_breakdowns=side_breakdowns,
            top_winners=sorted(snapshots, key=lambda trade: trade.net_pnl, reverse=True)[:3],
            top_losers=sorted(snapshots, key=lambda trade: trade.net_pnl)[:3],
            updated_at=review.updated_at,
        )

    def _build_breakdowns(self, trades: list[Trade], key_fn) -> list[ReviewBreakdownItem]:
        grouped: dict[str, list[Decimal]] = defaultdict(list)

        for trade in trades:
            grouped[key_fn(trade)].append(self._trade_net_pnl(trade))

        items = []
        for label, values in grouped.items():
            wins = [value for value in values if value > 0]
            items.append(
                ReviewBreakdownItem(
                    label=label,
                    trades=len(values),
                    net_pnl=sum(values, start=Decimal("0")).quantize(Decimal("0.0001")),
                    win_rate=round((len(wins) / len(values)) * 100, 2) if values else 0,
                )
            )

        return sorted(items, key=lambda item: (item.net_pnl, item.trades), reverse=True)

    def _trade_net_pnl(self, trade: Trade) -> Decimal:
        if trade.exit_price is None:
            return Decimal("0")
        direction = Decimal("1") if trade.side == "long" else Decimal("-1")
        gross = (trade.exit_price - trade.entry_price) * trade.quantity * direction
        return gross - trade.fees

    def _current_week_range(self) -> tuple[date, date]:
        today = date.today()
        period_start = today - timedelta(days=today.weekday())
        period_end = period_start + timedelta(days=6)
        return period_start, period_end
