from fastapi import APIRouter, Depends, status

from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.job import QueuedJobResponse
from app.services.notification import NotificationService

router = APIRouter()


@router.post("/welcome-email", response_model=QueuedJobResponse, status_code=status.HTTP_202_ACCEPTED)
async def queue_welcome_email(current_user: User = Depends(get_current_user)) -> QueuedJobResponse:
    return await NotificationService().queue_welcome_email(current_user.email)
