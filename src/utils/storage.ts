import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserSettings, EmergencyContact, CheckInSchedule } from '../types';

const STORAGE_KEYS = {
  USER_SETTINGS: 'user_settings',
  LAST_CHECK_IN: 'last_check_in',
};

const DEFAULT_SETTINGS: UserSettings = {
  name: '',
  checkInSchedule: {
    enabled: false,
    time: '09:00',
    gracePeriodMinutes: 60,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // Every day
  },
  emergencyContacts: [],
  lastCheckIn: null,
  isSetupComplete: false,
};

export async function getUserSettings(): Promise<UserSettings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.USER_SETTINGS);
    if (data) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Error loading settings:', error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveUserSettings(settings: Partial<UserSettings>): Promise<void> {
  try {
    const current = await getUserSettings();
    const updated = { ...current, ...settings };
    await AsyncStorage.setItem(STORAGE_KEYS.USER_SETTINGS, JSON.stringify(updated));
  } catch (error) {
    console.error('Error saving settings:', error);
    throw error;
  }
}

export async function recordCheckIn(): Promise<void> {
  const now = new Date().toISOString();
  await saveUserSettings({ lastCheckIn: now });
}

export async function addEmergencyContact(contact: EmergencyContact): Promise<void> {
  const settings = await getUserSettings();
  settings.emergencyContacts.push(contact);
  await saveUserSettings({ emergencyContacts: settings.emergencyContacts });
}

export async function removeEmergencyContact(contactId: string): Promise<void> {
  const settings = await getUserSettings();
  settings.emergencyContacts = settings.emergencyContacts.filter(c => c.id !== contactId);
  await saveUserSettings({ emergencyContacts: settings.emergencyContacts });
}

export async function updateCheckInSchedule(schedule: Partial<CheckInSchedule>): Promise<void> {
  const settings = await getUserSettings();
  settings.checkInSchedule = { ...settings.checkInSchedule, ...schedule };
  await saveUserSettings({ checkInSchedule: settings.checkInSchedule });
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.clear();
}
