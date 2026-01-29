from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User
from ..schemas import UserSettings, SettingsUpdate
from ..services.auth import get_current_user

router = APIRouter(prefix="/user", tags=["user"])


@router.get("/me", response_model=UserSettings)
async def get_profile(current_user: User = Depends(get_current_user)):
    """Get current user profile and settings."""
    return current_user


@router.patch("/settings", response_model=UserSettings)
async def update_settings(
    settings: SettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update user settings."""
    if settings.name is not None:
        current_user.name = settings.name
    if settings.check_in_enabled is not None:
        current_user.check_in_enabled = settings.check_in_enabled
    if settings.check_in_time is not None:
        current_user.check_in_time = settings.check_in_time
    if settings.grace_period_mins is not None:
        current_user.grace_period_mins = settings.grace_period_mins
    if settings.check_in_days is not None:
        current_user.check_in_days = ",".join(map(str, settings.check_in_days))
    
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    
    return current_user
