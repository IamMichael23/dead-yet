import { EmergencyContact, UserSettings } from '../types';

// In a production app, this would call your backend API
// For now, we'll set up the structure for email alerts

const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export interface AlertPayload {
  userName: string;
  contacts: EmergencyContact[];
  lastCheckIn: string | null;
  missedAt: string;
}

export async function sendEmergencyAlert(settings: UserSettings): Promise<boolean> {
  const payload: AlertPayload = {
    userName: settings.name || 'User',
    contacts: settings.emergencyContacts,
    lastCheckIn: settings.lastCheckIn,
    missedAt: new Date().toISOString(),
  };

  console.log('🚨 EMERGENCY ALERT TRIGGERED', payload);

  // For MVP: Log the alert (in production, this calls your backend)
  // The backend would send emails via SendGrid, Resend, etc.
  
  try {
    // Uncomment when backend is ready:
    // const response = await fetch(`${BACKEND_URL}/api/alert`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(payload),
    // });
    // return response.ok;
    
    // For now, simulate success
    console.log('Alert would be sent to:', settings.emergencyContacts.map(c => c.email));
    return true;
  } catch (error) {
    console.error('Failed to send emergency alert:', error);
    return false;
  }
}

export async function sendTestAlert(contact: EmergencyContact, userName: string): Promise<boolean> {
  console.log(`📧 Test alert to ${contact.email} from ${userName}`);
  
  // In production, this would send a real test email
  return true;
}

export function generateAlertMessage(userName: string, lastCheckIn: string | null): string {
  const lastCheckInText = lastCheckIn 
    ? `Last check-in: ${new Date(lastCheckIn).toLocaleString()}`
    : 'No previous check-in recorded';
    
  return `
⚠️ WELLNESS CHECK ALERT

${userName} has missed their scheduled check-in on Dead Yet?

${lastCheckInText}

This is an automated alert. Please reach out to verify they are okay.

---
Sent via Dead Yet? - Safety Check-In App
  `.trim();
}
