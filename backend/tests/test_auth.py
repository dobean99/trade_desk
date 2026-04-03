import pytest


@pytest.mark.asyncio
async def test_signup_creates_user(client):
    response = await client.post("/api/auth/signup", json={"email": "user@example.com", "password": "password123"})

    assert response.status_code == 201
    assert response.json()["email"] == "user@example.com"


@pytest.mark.asyncio
async def test_login_returns_token(client):
    await client.post("/api/auth/signup", json={"email": "user@example.com", "password": "password123"})
    response = await client.post("/api/auth/login", json={"email": "user@example.com", "password": "password123"})

    assert response.status_code == 200
    assert "access_token" in response.json()


@pytest.mark.asyncio
async def test_me_requires_authentication(client):
    response = await client.get("/api/auth/me")
    assert response.status_code == 401

