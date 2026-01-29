import resend
from typing import List, Literal, Optional
from datetime import datetime
from ..models import User, EmergencyContact
from ..config import get_settings

settings = get_settings()
AlertType = Literal["MISSED_CHECKIN", "PANIC"]


def send_emergency_alerts(
    user: User,
    contacts: List[EmergencyContact],
    alert_type: AlertType
) -> None:
    """Send emergency alerts to all contacts."""
    user_name = user.name or user.email
    
    for contact in contacts:
        try:
            send_alert_email(contact, user_name, alert_type, user.last_check_in)
            print(f"✉️ Alert sent to {contact.email}")
        except Exception as e:
            print(f"Failed to send alert to {contact.email}: {e}")


def send_alert_email(
    contact: EmergencyContact,
    user_name: str,
    alert_type: AlertType,
    last_check_in: Optional[datetime]
) -> None:
    """Send a single alert email."""
    is_panic = alert_type == "PANIC"
    
    subject = (
        f"🚨 URGENT: {user_name} triggered a panic alert"
        if is_panic else
        f"⚠️ Wellness Check: {user_name} missed their check-in"
    )
    
    last_check_in_text = (
        f"Last check-in: {last_check_in.strftime('%Y-%m-%d %H:%M:%S')}"
        if last_check_in else
        "No previous check-in recorded"
    )
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .alert-box {{ background: {'#ff4444' if is_panic else '#ff9800'}; color: white; padding: 20px; border-radius: 10px; margin-bottom: 20px; }}
        .alert-title {{ font-size: 24px; font-weight: bold; margin: 0 0 10px 0; }}
        .info-box {{ background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0; }}
        .footer {{ color: #666; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 15px; }}
      </style>
    </head>
    <body>
      <div class="container">
        <div class="alert-box">
          <p class="alert-title">{'🚨 PANIC ALERT' if is_panic else '⚠️ MISSED CHECK-IN'}</p>
          <p>{f'{user_name} has triggered an emergency panic alert and may need immediate assistance.' if is_panic else f'{user_name} has missed their scheduled check-in on Dead Yet?'}</p>
        </div>
        
        <div class="info-box">
          <p><strong>Person:</strong> {user_name}</p>
          <p><strong>Alert Time:</strong> {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
          <p><strong>{last_check_in_text}</strong></p>
        </div>
        
        <p>{'Please try to reach them immediately through all available means.' if is_panic else 'Please check on them to make sure they are okay.'}</p>
        
        <p>You are receiving this because you are listed as an emergency contact for {user_name} on the Dead Yet? app.</p>
        
        <div class="footer">
          <p>Dead Yet? - Safety Check-In App</p>
          <p>This is an automated message. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
    """
    
    # Check if Resend is configured
    if not settings.resend_api_key or settings.resend_api_key == "re_xxxxxxxxxxxx":
        print(f"📧 [DEV MODE] Would send email to: {contact.email}")
        print(f"Subject: {subject}")
        return
    
    resend.api_key = settings.resend_api_key
    resend.Emails.send({
        "from": settings.from_email,
        "to": contact.email,
        "subject": subject,
        "html": html,
    })
