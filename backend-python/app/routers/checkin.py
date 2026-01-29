from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, CheckIn
from ..schemas import CheckInCreate, CheckInOut, CheckInStatus
from ..services.auth import get_current_user
from ..services.alerts import send_emergency_alerts

router = APIRouter(prefix="/checkin", tags=["checkin"])


@router.post("/", response_model=dict)
async def record_check_in(
    data: CheckInCreate = CheckInCreate(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Record a check-in."""
    now = datetime.now()
    
    # Create check-in record
    check_in = CheckIn(
        user_id=current_user.id,
        source=data.source,
        timestamp=now,
    )
    db.add(check_in)
    
    # Update user's last check-in and clear alert status
    current_user.last_check_in = now
    current_user.alert_sent_at = None
    db.add(current_user)
    
    db.commit()
    
    return {
        "success": True,
        "check_in_time": now.isoformat(),
        "message": "You're alive! 💀"
    }


@router.get("/status", response_model=CheckInStatus)
async def get_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current check-in status."""
    now = datetime.now()
    
    # Calculate next check-in time
    hour, minute = map(int, current_user.check_in_time.split(':'))
    next_check_in = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    if next_check_in <= now:
        next_check_in += timedelta(days=1)
    
    # Check if overdue
    is_overdue = False
    if current_user.check_in_enabled and current_user.last_check_in:
        today_check_in = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
        grace_end = today_check_in + timedelta(minutes=current_user.grace_period_mins)
        start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
        
        is_overdue = (
            now > grace_end and 
            (current_user.last_check_in is None or current_user.last_check_in < start_of_day)
        )
    
    contact_count = len(current_user.contacts)
    
    return CheckInStatus(
        check_in_enabled=current_user.check_in_enabled,
        last_check_in=current_user.last_check_in,
        next_check_in=next_check_in,
        grace_period_mins=current_user.grace_period_mins,
        is_overdue=is_overdue,
        contact_count=contact_count,
        alert_sent_at=current_user.alert_sent_at,
    )


@router.get("/history", response_model=List[CheckInOut])
async def get_history(
    limit: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get check-in history."""
    check_ins = db.query(CheckIn).filter(
        CheckIn.user_id == current_user.id
    ).order_by(CheckIn.timestamp.desc()).limit(min(limit, 100)).all()
    
    return check_ins


@router.post("/panic", response_model=dict)
async def panic(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Trigger panic alert - immediately notify all contacts."""
    if not current_user.contacts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No emergency contacts configured"
        )
    
    # Record panic check-in
    check_in = CheckIn(
        user_id=current_user.id,
        source="panic",
    )
    db.add(check_in)
    
    # Send alerts
    send_emergency_alerts(current_user, current_user.contacts, "PANIC")
    
    # Update alert sent time
    current_user.alert_sent_at = datetime.now()
    db.add(current_user)
    db.commit()
    
    return {
        "success": True,
        "message": "Emergency alerts sent to all contacts",
        "contacts_notified": len(current_user.contacts),
    }
