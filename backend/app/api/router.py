from fastapi import APIRouter

from app.api.routes import auth, dashboard, exports, notifications, reviews, trades

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(trades.router, prefix="/trades", tags=["trades"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
api_router.include_router(reviews.router, prefix="/reviews", tags=["reviews"])
api_router.include_router(exports.router, prefix="/exports", tags=["exports"])
