import logging

from app.core.config import get_settings
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="app.tasks.email.send_welcome_email")
def send_welcome_email(recipient_email: str) -> dict[str, str]:
    settings = get_settings()
    logger.info(
        "Simulated welcome email delivery",
        extra={"recipient_email": recipient_email, "sender_email": settings.email_from},
    )
    return {
        "recipient_email": recipient_email,
        "sender_email": settings.email_from,
        "status": "sent",
    }
