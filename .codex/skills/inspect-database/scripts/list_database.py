from __future__ import annotations

import argparse
import asyncio
import json
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import MetaData, Table, inspect, select
from sqlalchemy.ext.asyncio import AsyncConnection, create_async_engine

from app.core.config import get_settings


SENSITIVE_COLUMNS = {"hashed_password"}


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="List saved database tables and rows.")
    parser.add_argument(
        "--table",
        action="append",
        dest="tables",
        help="Limit output to one table. May be repeated.",
    )
    parser.add_argument(
        "--show-sensitive",
        action="store_true",
        help="Print sensitive auth fields such as password hashes.",
    )
    return parser


def encode_value(value: Any) -> Any:
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, Decimal):
        return str(value)
    return value


def redact_row(row: dict[str, Any], show_sensitive: bool) -> dict[str, Any]:
    if show_sensitive:
        return {key: encode_value(value) for key, value in row.items()}

    return {
        key: ("[REDACTED]" if key in SENSITIVE_COLUMNS else encode_value(value))
        for key, value in row.items()
    }


async def list_tables(connection: AsyncConnection) -> list[str]:
    return await connection.run_sync(lambda sync_connection: inspect(sync_connection).get_table_names())


async def fetch_rows(connection: AsyncConnection, table_name: str) -> list[dict[str, Any]]:
    metadata = MetaData()

    def load_table(sync_connection):
        return Table(table_name, metadata, autoload_with=sync_connection)

    table = await connection.run_sync(load_table)
    result = await connection.execute(select(table))
    return [dict(row) for row in result.mappings().all()]


async def dump_database(tables: list[str] | None, show_sensitive: bool) -> None:
    settings = get_settings()
    engine = create_async_engine(settings.database_url, future=True)

    async with engine.connect() as connection:
        available_tables = sorted(await list_tables(connection))
        selected_tables = tables or available_tables

        print(json.dumps({"tables": available_tables}, indent=2))

        for table_name in selected_tables:
            if table_name not in available_tables:
                print(f"\n# {table_name}")
                print("Table not found.")
                continue

            rows = await fetch_rows(connection, table_name)
            print(f"\n# {table_name}")
            print(f"Rows: {len(rows)}")
            if not rows:
                print("[]")
                continue

            print(json.dumps([redact_row(row, show_sensitive) for row in rows], indent=2, default=str))

    await engine.dispose()


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    asyncio.run(dump_database(args.tables, args.show_sensitive))


if __name__ == "__main__":
    main()
