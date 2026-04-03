import pytest


async def create_user_and_token(client):
    await client.post("/api/auth/signup", json={"email": "user@example.com", "password": "password123"})
    response = await client.post("/api/auth/login", json={"email": "user@example.com", "password": "password123"})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.mark.asyncio
async def test_create_trade_persists_trade(client, trade_payload):
    headers = await create_user_and_token(client)
    response = await client.post("/api/trades", json=trade_payload, headers=headers)

    assert response.status_code == 201
    assert response.json()["symbol"] == "AAPL"
    assert response.json()["setup"] == "breakout"
    assert response.json()["tags"] == ["a_plus", "follow_plan"]


@pytest.mark.asyncio
async def test_closed_trade_requires_exit_fields(client, trade_payload):
    headers = await create_user_and_token(client)
    trade_payload["exit_date"] = None
    response = await client.post("/api/trades", json=trade_payload, headers=headers)

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_list_trades_is_user_scoped(client, trade_payload):
    first_headers = await create_user_and_token(client)
    await client.post("/api/trades", json=trade_payload, headers=first_headers)

    await client.post("/api/auth/signup", json={"email": "other@example.com", "password": "password123"})
    second_login = await client.post("/api/auth/login", json={"email": "other@example.com", "password": "password123"})
    second_headers = {"Authorization": f"Bearer {second_login.json()['access_token']}"}

    response = await client.get("/api/trades", headers=second_headers)

    assert response.status_code == 200
    assert response.json()["total"] == 0


@pytest.mark.asyncio
async def test_trade_rejects_invalid_setup_taxonomy(client, trade_payload):
    headers = await create_user_and_token(client)
    trade_payload["setup"] = "random idea"

    response = await client.post("/api/trades", json=trade_payload, headers=headers)

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_list_trades_supports_side_date_filters_and_pagination(client, trade_payload):
    headers = await create_user_and_token(client)

    first_trade = {
        **trade_payload,
        "symbol": "AAPL",
        "side": "long",
        "entry_date": "2026-03-01",
        "exit_date": "2026-03-05",
    }
    second_trade = {
        **trade_payload,
        "symbol": "TSLA",
        "side": "short",
        "entry_date": "2026-03-12",
        "exit_date": "2026-03-15",
    }

    await client.post("/api/trades", json=first_trade, headers=headers)
    await client.post("/api/trades", json=second_trade, headers=headers)

    response = await client.get(
        "/api/trades",
        params={"side": "short", "start_date": "2026-03-10", "limit": 1, "offset": 0},
        headers=headers,
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["total"] == 1
    assert payload["limit"] == 1
    assert payload["offset"] == 0
    assert [item["symbol"] for item in payload["items"]] == ["TSLA"]
