export interface EmergencyContact {
  id: string;
  name: string;
  email: string;
  phone?: string;
  relationship?: string;
}

export interface CheckInSchedule {
  enabled: boolean;
  time: string; // HH:MM format
  gracePeriodMinutes: number;
  daysOfWeek: number[]; // 0-6, Sunday = 0
}

export interface UserSettings {
  name: string;
  checkInSchedule: CheckInSchedule;
  emergencyContacts: EmergencyContact[];
  lastCheckIn: string | null; // ISO timestamp
  isSetupComplete: boolean;
}

export interface CheckInStatus {
  isOverdue: boolean;
  nextCheckIn: Date | null;
  lastCheckIn: Date | null;
  gracePeriodEnds: Date | null;
}
