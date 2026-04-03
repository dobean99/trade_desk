import pytest


async def create_user_and_token(client):
    await client.post("/api/auth/signup", json={"email": "exporter@example.com", "password": "password123"})
    response = await client.post("/api/auth/login", json={"email": "exporter@example.com", "password": "password123"})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.mark.asyncio
async def test_export_trades_csv_returns_csv_document(client, trade_payload):
    headers = await create_user_and_token(client)
    await client.post("/api/trades", json=trade_payload, headers=headers)

    response = await client.get("/api/exports/trades.csv?status=&symbol=", headers=headers)

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert "symbol,side,status" in response.text
    assert "AAPL,long,closed" in response.text
