import { Resend } from 'resend';
import { User, EmergencyContact } from '@prisma/client';

const resend = new Resend(process.env.RESEND_API_KEY);

export type AlertType = 'MISSED_CHECKIN' | 'PANIC';

export async function sendEmergencyAlerts(
  user: User,
  contacts: EmergencyContact[],
  alertType: AlertType
): Promise<void> {
  const userName = user.name || user.email;
  
  for (const contact of contacts) {
    try {
      await sendAlertEmail(contact, userName, alertType, user.lastCheckIn);
      console.log(`✉️ Alert sent to ${contact.email}`);
    } catch (error) {
      console.error(`Failed to send alert to ${contact.email}:`, error);
    }
  }
}

async function sendAlertEmail(
  contact: EmergencyContact,
  userName: string,
  alertType: AlertType,
  lastCheckIn: Date | null
): Promise<void> {
  const isPanic = alertType === 'PANIC';
  
  const subject = isPanic
    ? `🚨 URGENT: ${userName} triggered a panic alert`
    : `⚠️ Wellness Check: ${userName} missed their check-in`;

  const lastCheckInText = lastCheckIn
    ? `Last check-in: ${lastCheckIn.toLocaleString()}`
    : 'No previous check-in recorded';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .alert-box { background: ${isPanic ? '#ff4444' : '#ff9800'}; color: white; padding: 20px; border-radius: 10px; margin-bottom: 20px; }
        .alert-title { font-size: 24px; font-weight: bold; margin: 0 0 10px 0; }
        .info-box { background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0; }
        .footer { color: #666; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 15px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="alert-box">
          <p class="alert-title">${isPanic ? '🚨 PANIC ALERT' : '⚠️ MISSED CHECK-IN'}</p>
          <p>${isPanic 
            ? `${userName} has triggered an emergency panic alert and may need immediate assistance.`
            : `${userName} has missed their scheduled check-in on Dead Yet?`
          }</p>
        </div>
        
        <div class="info-box">
          <p><strong>Person:</strong> ${userName}</p>
          <p><strong>Alert Time:</strong> ${new Date().toLocaleString()}</p>
          <p><strong>${lastCheckInText}</strong></p>
        </div>
        
        <p>${isPanic
          ? 'Please try to reach them immediately through all available means.'
          : 'Please check on them to make sure they are okay.'
        }</p>
        
        <p>You are receiving this because you are listed as an emergency contact for ${userName} on the Dead Yet? app.</p>
        
        <div class="footer">
          <p>Dead Yet? - Safety Check-In App</p>
          <p>This is an automated message. Please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
${isPanic ? '🚨 PANIC ALERT' : '⚠️ MISSED CHECK-IN'}

${isPanic 
  ? `${userName} has triggered an emergency panic alert and may need immediate assistance.`
  : `${userName} has missed their scheduled check-in on Dead Yet?`
}

Person: ${userName}
Alert Time: ${new Date().toLocaleString()}
${lastCheckInText}

${isPanic
  ? 'Please try to reach them immediately through all available means.'
  : 'Please check on them to make sure they are okay.'
}

---
Sent via Dead Yet? - Safety Check-In App
  `.trim();

  // Check if we have Resend configured
  if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === 're_xxxxxxxxxxxx') {
    console.log('📧 [DEV MODE] Would send email to:', contact.email);
    console.log('Subject:', subject);
    console.log('---');
    return;
  }

  await resend.emails.send({
    from: process.env.FROM_EMAIL || 'Dead Yet? <onboarding@resend.dev>',
    to: contact.email,
    subject,
    html,
    text,
  });
}

export async function sendTestEmail(contact: EmergencyContact, userName: string): Promise<boolean> {
  try {
    const subject = `✅ Test Alert from ${userName} (Dead Yet?)`;
    const text = `
Hi ${contact.name},

This is a test alert from ${userName}'s Dead Yet? app.

If you receive this, you are properly configured as an emergency contact and will be notified if ${userName} misses a check-in.

No action needed - this is just a test!

---
Dead Yet? - Safety Check-In App
    `.trim();

    if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY === 're_xxxxxxxxxxxx') {
      console.log('📧 [DEV MODE] Would send test email to:', contact.email);
      return true;
    }

    await resend.emails.send({
      from: process.env.FROM_EMAIL || 'Dead Yet? <onboarding@resend.dev>',
      to: contact.email,
      subject,
      text,
    });

    return true;
  } catch (error) {
    console.error('Test email failed:', error);
    return false;
  }
}
