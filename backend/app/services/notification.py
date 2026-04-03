from app.schemas.job import QueuedJobResponse
from app.tasks.email import send_welcome_email


class NotificationService:
    async def queue_welcome_email(self, email: str) -> QueuedJobResponse:
        task = send_welcome_email.delay(email)
        return QueuedJobResponse(
            task_id=task.id,
            message=f"Welcome email queued for {email}",
        )
