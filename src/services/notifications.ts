import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { CheckInSchedule } from '../types';

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Notification permissions not granted');
    return false;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('check-ins', {
      name: 'Check-in Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#e94560',
    });
  }

  return true;
}

export async function scheduleCheckInReminder(schedule: CheckInSchedule): Promise<void> {
  // Cancel existing scheduled notifications
  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!schedule.enabled) return;

  const [hours, minutes] = schedule.time.split(':').map(Number);

  // Schedule for each enabled day
  for (const dayOfWeek of schedule.daysOfWeek) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "💀 You dead yet?",
        body: "Time to check in! Let your people know you're alive.",
        data: { type: 'check-in-reminder' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: dayOfWeek + 1, // Expo uses 1-7 (Sunday = 1)
        hour: hours,
        minute: minutes,
      },
    });
  }

  console.log('Check-in reminders scheduled');
}

export async function scheduleGracePeriodWarning(gracePeriodMinutes: number): Promise<string> {
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: "⚠️ Final Warning",
      body: `You haven't checked in! Your contacts will be notified in ${gracePeriodMinutes} minutes.`,
      data: { type: 'grace-period-warning' },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: gracePeriodMinutes * 60,
    },
  });
  return id;
}

export async function sendImmediateNotification(title: string, body: string): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: null, // Immediate
  });
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
