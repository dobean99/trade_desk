import pytest


@pytest.mark.asyncio
async def test_dashboard_stats_returns_aggregates(client, trade_payload):
    await client.post("/api/auth/signup", json={"email": "user@example.com", "password": "password123"})
    login_response = await client.post("/api/auth/login", json={"email": "user@example.com", "password": "password123"})
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    await client.post("/api/trades", json=trade_payload, headers=headers)
    await client.post(
        "/api/trades",
        json={
            "symbol": "MSFT",
            "side": "long",
            "status": "closed",
            "entry_date": "2026-03-02",
            "exit_date": "2026-03-04",
            "entry_price": "50",
            "exit_price": "45",
            "quantity": "4",
            "fees": "1",
            "setup": "reversal",
            "notes": "",
        },
        headers=headers,
    )

    response = await client.get("/api/dashboard/stats", headers=headers)

    assert response.status_code == 200
    payload = response.json()
    assert payload["total_trades"] == 2
    assert payload["closed_trades"] == 2
    assert payload["win_rate"] == 50.0
    assert payload["net_pnl"] == "74.0000"
    assert payload["max_drawdown"] == "-21.0000"
    assert len(payload["equity_curve"]) == 2
    assert payload["equity_curve"][-1]["value"] == "74.0000"
    assert payload["drawdown_curve"][-1]["value"] == "0.0000"


@pytest.mark.asyncio
async def test_dashboard_history_returns_month_heatmap_data(client, trade_payload):
    await client.post("/api/auth/signup", json={"email": "user@example.com", "password": "password123"})
    login_response = await client.post("/api/auth/login", json={"email": "user@example.com", "password": "password123"})
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    await client.post("/api/trades", json=trade_payload, headers=headers)
    await client.post(
        "/api/trades",
        json={
            "symbol": "TSLA",
            "side": "short",
            "status": "closed",
            "entry_date": "2026-03-01",
            "exit_date": "2026-03-01",
            "entry_price": "200",
            "exit_price": "190",
            "quantity": "2",
            "fees": "1",
            "setup": "mean_reversion",
            "tags": ["news"],
            "notes": "",
        },
        headers=headers,
    )
    await client.post(
        "/api/trades",
        json={
            "symbol": "NVDA",
            "side": "long",
            "status": "open",
            "entry_date": "2026-03-07",
            "exit_date": None,
            "entry_price": "120",
            "exit_price": None,
            "quantity": "3",
            "fees": "0",
            "setup": "trend_continuation",
            "tags": ["follow_plan"],
            "notes": "",
        },
        headers=headers,
    )

    response = await client.get("/api/dashboard/history?month=2026-03", headers=headers)

    assert response.status_code == 200
    payload = response.json()
    assert payload["month"] == "2026-03"
    assert payload["total_trading_days"] == 2
    assert payload["profitable_days"] == 1
    assert payload["flat_days"] == 1
    assert payload["total_trades"] == 3
    assert payload["closed_trades"] == 2
    assert payload["net_pnl"] == "114.0000"
    assert payload["best_day_date"] == "2026-03-01"
    assert payload["busiest_day_trades"] == 2
    assert payload["days"][0]["trade_count"] == 2
    assert any(trade["tags"] == ["news"] for trade in payload["days"][0]["trades"])
