from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.review import ReviewRead, ReviewUpdate
from app.services.review import ReviewService

router = APIRouter()


@router.get("/current", response_model=ReviewRead)
async def get_current_review(
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReviewRead:
    return await ReviewService(session).get_current_review(current_user.id)


@router.put("/current", response_model=ReviewRead)
async def update_current_review(
    payload: ReviewUpdate,
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReviewRead:
    return await ReviewService(session).update_current_review(current_user.id, payload)


@router.post("/current/complete", response_model=ReviewRead)
async def complete_current_review(
    session: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ReviewRead:
    return await ReviewService(session).complete_current_review(current_user.id)
