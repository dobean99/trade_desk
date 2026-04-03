from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict


class ReviewUpdate(BaseModel):
    summary: str | None = None
    what_worked: str | None = None
    what_failed: str | None = None
    next_focus: str | None = None


class ReviewTradeSnapshot(BaseModel):
    id: int
    symbol: str
    setup: str | None = None
    side: Literal["long", "short"]
    net_pnl: Decimal


class ReviewBreakdownItem(BaseModel):
    label: str
    trades: int
    net_pnl: Decimal
    win_rate: float


class ReviewRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: Literal["draft", "completed"]
    period_start: date
    period_end: date
    summary: str | None = None
    what_worked: str | None = None
    what_failed: str | None = None
    next_focus: str | None = None
    total_trades: int
    open_trades: int
    closed_trades: int
    net_pnl: Decimal
    win_rate: float
    average_win: Decimal
    average_loss: Decimal
    best_setup: ReviewBreakdownItem | None = None
    worst_setup: ReviewBreakdownItem | None = None
    most_traded_symbol: ReviewBreakdownItem | None = None
    largest_loss: ReviewTradeSnapshot | None = None
    setup_breakdowns: list[ReviewBreakdownItem]
    symbol_breakdowns: list[ReviewBreakdownItem]
    side_breakdowns: list[ReviewBreakdownItem]
    top_winners: list[ReviewTradeSnapshot]
    top_losers: list[ReviewTradeSnapshot]
    updated_at: datetime
