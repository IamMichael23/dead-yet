from datetime import datetime, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session
from ..database import SessionLocal
from ..models import User
from .alerts import send_emergency_alerts


scheduler = BackgroundScheduler()


def start_check_in_monitor():
    """Start the background monitor that checks for missed check-ins."""
    print("🔍 Starting check-in monitor (runs every minute)")
    scheduler.add_job(check_for_missed_check_ins, 'interval', minutes=1)
    scheduler.start()


def stop_monitor():
    """Stop the background monitor."""
    scheduler.shutdown()


def check_for_missed_check_ins():
    """Check all users for missed check-ins and send alerts."""
    db: Session = SessionLocal()
    
    try:
        now = datetime.now()
        current_day = now.weekday()  # 0-6, Monday = 0
        # Convert to Sunday = 0 format to match frontend
        current_day = (current_day + 1) % 7
        
        # Get users with check-ins enabled who have contacts
        users = db.query(User).filter(
            User.check_in_enabled == True
        ).all()
        
        for user in users:
            # Skip if no contacts
            if not user.contacts:
                continue
            
            try:
                process_user_check_in(db, user, now, current_day)
            except Exception as e:
                print(f"Error processing user {user.id}: {e}")
        
        db.commit()
    finally:
        db.close()


def process_user_check_in(db: Session, user: User, now: datetime, current_day: int):
    """Process check-in status for a single user."""
    # Check if today is a check-in day
    check_in_days = [int(d) for d in user.check_in_days.split(',')]
    if current_day not in check_in_days:
        return
    
    # Parse check-in time
    check_in_hour, check_in_min = map(int, user.check_in_time.split(':'))
    
    # Calculate when grace period ends
    today_check_in = now.replace(hour=check_in_hour, minute=check_in_min, second=0, microsecond=0)
    grace_end = today_check_in + timedelta(minutes=user.grace_period_mins)
    
    # Not past grace period yet
    if now < grace_end:
        return
    
    # Check if already checked in today
    start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    if user.last_check_in and user.last_check_in >= start_of_day:
        return  # Already checked in today
    
    # Check if we already sent an alert today
    if user.alert_sent_at and user.alert_sent_at >= start_of_day:
        return  # Already sent alert today
    
    # MISSED CHECK-IN DETECTED!
    print(f"⚠️ Missed check-in detected for user {user.email}")
    
    # Send alerts
    send_emergency_alerts(user, user.contacts, "MISSED_CHECKIN")
    
    # Mark alert as sent
    user.alert_sent_at = now
    db.add(user)
    
    print(f"📧 Alerts sent for user {user.email} to {len(user.contacts)} contacts")
