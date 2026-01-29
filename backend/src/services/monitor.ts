import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { sendEmergencyAlerts } from './alerts';

/**
 * Monitor service that runs every minute to check for missed check-ins.
 * 
 * For each user with check-ins enabled:
 * 1. Check if today is a check-in day
 * 2. Check if current time is past check-in time + grace period
 * 3. Check if they haven't checked in today
 * 4. Check if we haven't already sent an alert today
 * 5. If all conditions met, send alerts to emergency contacts
 */
export function startCheckInMonitor(prisma: PrismaClient): void {
  console.log('🔍 Starting check-in monitor (runs every minute)');

  // Run every minute
  cron.schedule('* * * * *', async () => {
    try {
      await checkForMissedCheckIns(prisma);
    } catch (error) {
      console.error('Monitor error:', error);
    }
  });
}

async function checkForMissedCheckIns(prisma: PrismaClient): Promise<void> {
  const now = new Date();
  const currentDay = now.getDay(); // 0-6, Sunday = 0

  // Get all users with check-ins enabled who have emergency contacts
  const users = await prisma.user.findMany({
    where: {
      checkInEnabled: true,
      contacts: { some: {} }, // Has at least one contact
    },
    include: {
      contacts: true,
    },
  });

  for (const user of users) {
    try {
      // Check if today is a check-in day
      const checkInDays = user.checkInDays.split(',').map(Number);
      if (!checkInDays.includes(currentDay)) {
        continue;
      }

      // Parse check-in time
      const [checkInHour, checkInMin] = user.checkInTime.split(':').map(Number);
      
      // Calculate when the grace period ends
      const todayCheckIn = new Date(now);
      todayCheckIn.setHours(checkInHour, checkInMin, 0, 0);
      
      const graceEnd = new Date(todayCheckIn.getTime() + user.gracePeriodMins * 60 * 1000);

      // Not past grace period yet
      if (now < graceEnd) {
        continue;
      }

      // Check if already checked in today
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);

      if (user.lastCheckIn && user.lastCheckIn >= startOfDay) {
        continue; // Already checked in today
      }

      // Check if we already sent an alert today
      if (user.alertSentAt && user.alertSentAt >= startOfDay) {
        continue; // Already sent alert today
      }

      // MISSED CHECK-IN DETECTED!
      console.log(`⚠️ Missed check-in detected for user ${user.email}`);

      // Send alerts
      await sendEmergencyAlerts(user, user.contacts, 'MISSED_CHECKIN');

      // Mark alert as sent
      await prisma.user.update({
        where: { id: user.id },
        data: { alertSentAt: now },
      });

      console.log(`📧 Alerts sent for user ${user.email} to ${user.contacts.length} contacts`);

    } catch (error) {
      console.error(`Error processing user ${user.id}:`, error);
    }
  }
}

// Manual trigger for testing
export async function triggerManualCheck(prisma: PrismaClient): Promise<void> {
  console.log('🔍 Manual check triggered');
  await checkForMissedCheckIns(prisma);
}
