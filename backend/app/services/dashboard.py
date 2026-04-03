from calendar import monthrange
from datetime import date
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.trade import TradeRepository
from app.schemas.dashboard import DashboardStats, PerformancePoint, TradingHistoryDay, TradingHistoryStats, TradingHistoryTrade


class DashboardService:
    def __init__(self, session: AsyncSession) -> None:
        self.trades = TradeRepository(session)

    async def get_stats(self, user_id: int) -> DashboardStats:
        trades = await self.trades.list_all_for_user(user_id)
        closed_results: list[Decimal] = []
        closed_trade_points: list[tuple[str, Decimal]] = []
        quantizer = Decimal("0.0001")

        for trade in trades:
            if trade.status == "closed" and trade.exit_price is not None:
                direction = Decimal("1") if trade.side == "long" else Decimal("-1")
                gross = (trade.exit_price - trade.entry_price) * trade.quantity * direction
                net = gross - trade.fees
                closed_results.append(net)
                curve_date = (trade.exit_date or trade.entry_date).isoformat()
                closed_trade_points.append((curve_date, net))

        wins = [value for value in closed_results if value > 0]
        losses = [value for value in closed_results if value < 0]
        total_closed = len(closed_results)
        gross_pnl = sum(closed_results, start=Decimal("0")) + sum(
            trade.fees for trade in trades if trade.status == "closed"
        )
        net_pnl = sum(closed_results, start=Decimal("0"))
        equity_curve, drawdown_curve, max_drawdown = self._build_performance_curves(closed_trade_points, quantizer)

        return DashboardStats(
            total_trades=len(trades),
            open_trades=sum(1 for trade in trades if trade.status == "open"),
            closed_trades=total_closed,
            win_rate=round((len(wins) / total_closed) * 100, 2) if total_closed else 0,
            gross_pnl=gross_pnl.quantize(quantizer),
            net_pnl=net_pnl.quantize(quantizer),
            average_win=((sum(wins, start=Decimal("0")) / len(wins)) if wins else Decimal("0")).quantize(quantizer),
            average_loss=((sum(losses, start=Decimal("0")) / len(losses)) if losses else Decimal("0")).quantize(
                quantizer
            ),
            best_trade=max(closed_results, default=Decimal("0")).quantize(quantizer),
            worst_trade=min(closed_results, default=Decimal("0")).quantize(quantizer),
            max_drawdown=max_drawdown,
            current_streak=self._current_streak(closed_results),
            equity_curve=equity_curve,
            drawdown_curve=drawdown_curve,
        )

    async def get_history(self, user_id: int, month: str | None) -> TradingHistoryStats:
        trades = await self.trades.list_all_for_user(user_id)
        quantizer = Decimal("0.0001")
        period_start = self._resolve_month_start(month)
        period_end = date(period_start.year, period_start.month, monthrange(period_start.year, period_start.month)[1])
        day_map: dict[date, TradingHistoryDay] = {}

        for trade in trades:
            if trade.entry_date < period_start or trade.entry_date > period_end:
                continue

            net_pnl, gross_pnl = self._trade_pnl(trade)
            trade_entry = TradingHistoryTrade(
                id=trade.id,
                symbol=trade.symbol,
                side=trade.side,
                status=trade.status,
                setup=trade.setup,
                tags=trade.tags,
                entry_date=trade.entry_date,
                exit_date=trade.exit_date,
                net_pnl=net_pnl.quantize(quantizer),
                quantity=trade.quantity,
            )
            day = day_map.get(trade.entry_date)
            if day is None:
                day = TradingHistoryDay(
                    date=trade.entry_date,
                    trade_count=0,
                    closed_trade_count=0,
                    net_pnl=Decimal("0").quantize(quantizer),
                    gross_pnl=Decimal("0").quantize(quantizer),
                    trades=[],
                )
                day_map[trade.entry_date] = day

            day.trade_count += 1
            day.closed_trade_count += 1 if trade.status == "closed" and trade.exit_price is not None else 0
            day.net_pnl = (day.net_pnl + net_pnl).quantize(quantizer)
            day.gross_pnl = (day.gross_pnl + gross_pnl).quantize(quantizer)
            day.trades.append(trade_entry)

        days = [day_map[key] for key in sorted(day_map)]
        profitable_days = sum(1 for day in days if day.net_pnl > 0)
        losing_days = sum(1 for day in days if day.net_pnl < 0)
        flat_days = sum(1 for day in days if day.net_pnl == 0)
        total_trades = sum(day.trade_count for day in days)
        closed_trades = sum(day.closed_trade_count for day in days)
        net_pnl = sum((day.net_pnl for day in days), start=Decimal("0")).quantize(quantizer)
        average_daily_pnl = (
            (net_pnl / Decimal(len(days))).quantize(quantizer) if days else Decimal("0").quantize(quantizer)
        )
        best_day = max(days, key=lambda item: item.net_pnl, default=None)
        worst_day = min(days, key=lambda item: item.net_pnl, default=None)
        busiest_day = max(days, key=lambda item: item.trade_count, default=None)

        return TradingHistoryStats(
            month=period_start.strftime("%Y-%m"),
            period_start=period_start,
            period_end=period_end,
            total_trading_days=len(days),
            profitable_days=profitable_days,
            losing_days=losing_days,
            flat_days=flat_days,
            total_trades=total_trades,
            closed_trades=closed_trades,
            net_pnl=net_pnl,
            average_daily_pnl=average_daily_pnl,
            best_day_date=best_day.date if best_day else None,
            best_day_pnl=best_day.net_pnl if best_day else Decimal("0").quantize(quantizer),
            worst_day_date=worst_day.date if worst_day else None,
            worst_day_pnl=worst_day.net_pnl if worst_day else Decimal("0").quantize(quantizer),
            busiest_day_date=busiest_day.date if busiest_day else None,
            busiest_day_trades=busiest_day.trade_count if busiest_day else 0,
            days=days,
        )

    def _build_performance_curves(
        self,
        closed_trade_points: list[tuple[str, Decimal]],
        quantizer: Decimal,
    ) -> tuple[list[PerformancePoint], list[PerformancePoint], Decimal]:
        running_equity = Decimal("0")
        peak_equity = Decimal("0")
        max_drawdown = Decimal("0")
        equity_curve: list[PerformancePoint] = []
        drawdown_curve: list[PerformancePoint] = []

        for trade_date, net in sorted(closed_trade_points, key=lambda item: item[0]):
            running_equity += net
            peak_equity = max(peak_equity, running_equity)
            drawdown = running_equity - peak_equity
            max_drawdown = min(max_drawdown, drawdown)
            equity_curve.append(PerformancePoint(date=trade_date, value=running_equity.quantize(quantizer)))
            drawdown_curve.append(PerformancePoint(date=trade_date, value=drawdown.quantize(quantizer)))

        return equity_curve, drawdown_curve, max_drawdown.quantize(quantizer)

    def _current_streak(self, closed_results: list[Decimal]) -> int:
        if not closed_results:
            return 0

        streak = 0
        last_positive = closed_results[-1] > 0
        for result in reversed(closed_results):
            if (result > 0) == last_positive and result != 0:
                streak += 1
            else:
                break

        return streak if last_positive else -streak

    def _resolve_month_start(self, value: str | None) -> date:
        if not value:
            today = date.today()
            return date(today.year, today.month, 1)

        year_text, month_text = value.split("-", maxsplit=1)
        return date(int(year_text), int(month_text), 1)

    def _trade_pnl(self, trade) -> tuple[Decimal, Decimal]:
        if trade.status != "closed" or trade.exit_price is None:
            return Decimal("0"), Decimal("0")

        direction = Decimal("1") if trade.side == "long" else Decimal("-1")
        gross = (trade.exit_price - trade.entry_price) * trade.quantity * direction
        return gross - trade.fees, gross
