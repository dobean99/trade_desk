from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class PerformancePoint(BaseModel):
    date: str
    value: Decimal


class DashboardStats(BaseModel):
    total_trades: int
    open_trades: int
    closed_trades: int
    win_rate: float
    gross_pnl: Decimal
    net_pnl: Decimal
    average_win: Decimal
    average_loss: Decimal
    best_trade: Decimal
    worst_trade: Decimal
    max_drawdown: Decimal
    current_streak: int
    equity_curve: list[PerformancePoint]
    drawdown_curve: list[PerformancePoint]


class TradingHistoryTrade(BaseModel):
    id: int
    symbol: str
    side: str
    status: str
    setup: str | None
    tags: list[str]
    entry_date: date
    exit_date: date | None
    net_pnl: Decimal
    quantity: Decimal


class TradingHistoryDay(BaseModel):
    date: date
    trade_count: int
    closed_trade_count: int
    net_pnl: Decimal
    gross_pnl: Decimal
    trades: list[TradingHistoryTrade]


class TradingHistoryStats(BaseModel):
    month: str
    period_start: date
    period_end: date
    total_trading_days: int
    profitable_days: int
    losing_days: int
    flat_days: int
    total_trades: int
    closed_trades: int
    net_pnl: Decimal
    average_daily_pnl: Decimal
    best_day_date: date | None
    best_day_pnl: Decimal
    worst_day_date: date | None
    worst_day_pnl: Decimal
    busiest_day_date: date | None
    busiest_day_trades: int
    days: list[TradingHistoryDay]
