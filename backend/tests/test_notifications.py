import pytest

from app.tasks.email import send_welcome_email


@pytest.mark.asyncio
async def test_queue_welcome_email_returns_task_metadata(client, monkeypatch):
    await client.post("/api/auth/signup", json={"email": "user@example.com", "password": "password123"})
    login_response = await client.post("/api/auth/login", json={"email": "user@example.com", "password": "password123"})
    token = login_response.json()["access_token"]

    class FakeTask:
        id = "task-123"

    def fake_delay(email: str) -> FakeTask:
        assert email == "user@example.com"
        return FakeTask()

    monkeypatch.setattr(send_welcome_email, "delay", fake_delay)

    response = await client.post(
        "/api/notifications/welcome-email",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 202
    assert response.json() == {
        "task_id": "task-123",
        "status": "queued",
        "message": "Welcome email queued for user@example.com",
    }
