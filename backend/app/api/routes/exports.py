from __future__ import annotations

import csv
from io import StringIO

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.repositories.trade import TradeRepository
from app.schemas.trade import TradeFilterParams

router = APIRouter()


def normalize_query(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    return cleaned or None


@router.get("/trades.csv")
async def export_trades_csv(
    symbol: str | None = Query(default=None),
    status: str | None = Query(default=None),
    side: str | None = Query(default=None),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StreamingResponse:
    filters = TradeFilterParams(
        symbol=normalize_query(symbol),
        status=normalize_query(status),
        side=normalize_query(side),
        start_date=normalize_query(start_date),
        end_date=normalize_query(end_date),
        limit=1000,
        offset=0,
    )
    trades, _ = await TradeRepository(session).list(current_user.id, filters)

    buffer = StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "symbol",
            "side",
            "status",
            "entry_date",
            "exit_date",
            "entry_price",
            "exit_price",
                "quantity",
                "fees",
                "setup",
                "tags",
                "notes",
            ]
        )

    for trade in trades:
        writer.writerow(
            [
                trade.symbol,
                trade.side,
                trade.status,
                trade.entry_date.isoformat(),
                trade.exit_date.isoformat() if trade.exit_date else "",
                str(trade.entry_price),
                str(trade.exit_price) if trade.exit_price is not None else "",
                str(trade.quantity),
                str(trade.fees),
                trade.setup or "",
                ",".join(trade.tags or []),
                trade.notes or "",
            ]
        )

    filename = f"trades-{current_user.id}.csv"
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    return StreamingResponse(iter([buffer.getvalue()]), media_type="text/csv", headers=headers)
