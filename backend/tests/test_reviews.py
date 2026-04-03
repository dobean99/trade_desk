from datetime import date, timedelta

import pytest


async def create_user_and_token(client):
    await client.post("/api/auth/signup", json={"email": "reviewer@example.com", "password": "password123"})
    response = await client.post("/api/auth/login", json={"email": "reviewer@example.com", "password": "password123"})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def trade_payload_for_day(day: date, **overrides):
    payload = {
        "symbol": "AAPL",
        "side": "long",
        "status": "closed",
        "entry_date": day.isoformat(),
        "exit_date": day.isoformat(),
        "entry_price": "100",
        "exit_price": "110",
        "quantity": "10",
        "fees": "5",
        "setup": "breakout",
        "notes": "Strong close",
    }
    payload.update(overrides)
    return payload


@pytest.mark.asyncio
async def test_get_current_review_returns_generated_metrics(client):
    headers = await create_user_and_token(client)
    today = date.today()
    monday = today - timedelta(days=today.weekday())

    await client.post("/api/trades", json=trade_payload_for_day(monday), headers=headers)
    await client.post(
        "/api/trades",
        json=trade_payload_for_day(
            monday + timedelta(days=1),
            symbol="TSLA",
            setup="pullback",
            exit_price="95",
        ),
        headers=headers,
    )

    response = await client.get("/api/reviews/current", headers=headers)

    assert response.status_code == 200
    body = response.json()
    assert body["total_trades"] == 2
    assert body["closed_trades"] == 2
    assert body["status"] == "draft"
    assert body["best_setup"]["label"] == "breakout"
    assert body["most_traded_symbol"]["label"] in {"AAPL", "TSLA"}


@pytest.mark.asyncio
async def test_update_and_complete_current_review(client):
    headers = await create_user_and_token(client)

    update_response = await client.put(
        "/api/reviews/current",
        json={
            "summary": "A disciplined week overall.",
            "what_worked": "Better patience on entries.",
            "what_failed": "Exited one winner too early.",
            "next_focus": "Size up only on A setups.",
        },
        headers=headers,
    )

    assert update_response.status_code == 200
    assert update_response.json()["summary"] == "A disciplined week overall."

    complete_response = await client.post("/api/reviews/current/complete", headers=headers)

    assert complete_response.status_code == 200
    assert complete_response.json()["status"] == "completed"
