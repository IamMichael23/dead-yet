import * as SecureStore from 'expo-secure-store';
import { UserSettings, EmergencyContact, CheckInSchedule } from '../types';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

// Token management
async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync('auth_token');
}

async function setToken(token: string): Promise<void> {
  await SecureStore.setItemAsync('auth_token', token);
}

async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync('auth_token');
}

// API helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

// Auth
export async function register(email: string, password: string, name?: string) {
  const result = await apiRequest<{ token: string; user: any }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
  await setToken(result.token);
  return result.user;
}

export async function login(email: string, password: string) {
  const result = await apiRequest<{ token: string; user: any }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  await setToken(result.token);
  return result.user;
}

export async function logout() {
  await clearToken();
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getToken();
  return !!token;
}

// User
export async function getProfile() {
  return apiRequest<any>('/api/user/me');
}

export async function updateSettings(settings: {
  name?: string;
  checkInEnabled?: boolean;
  checkInTime?: string;
  gracePeriodMins?: number;
  checkInDays?: number[];
}) {
  return apiRequest<any>('/api/user/settings', {
    method: 'PATCH',
    body: JSON.stringify(settings),
  });
}

export async function registerPushToken(token: string, platform: string) {
  return apiRequest<any>('/api/user/push-token', {
    method: 'POST',
    body: JSON.stringify({ token, platform }),
  });
}

// Check-ins
export async function checkIn(source: string = 'app') {
  return apiRequest<any>('/api/checkin', {
    method: 'POST',
    body: JSON.stringify({ source }),
  });
}

export async function getCheckInStatus() {
  return apiRequest<{
    checkInEnabled: boolean;
    lastCheckIn: string | null;
    nextCheckIn: string;
    gracePeriodMins: number;
    isOverdue: boolean;
    contactCount: number;
  }>('/api/checkin/status');
}

export async function getCheckInHistory(limit: number = 30) {
  return apiRequest<any[]>(`/api/checkin/history?limit=${limit}`);
}

export async function triggerPanic() {
  return apiRequest<{ success: boolean; contactsNotified: number }>('/api/checkin/panic', {
    method: 'POST',
  });
}

// Contacts
export async function getContacts() {
  return apiRequest<EmergencyContact[]>('/api/contacts');
}

export async function addContact(contact: Omit<EmergencyContact, 'id'>) {
  return apiRequest<EmergencyContact>('/api/contacts', {
    method: 'POST',
    body: JSON.stringify(contact),
  });
}

export async function updateContact(id: string, contact: Partial<EmergencyContact>) {
  return apiRequest<EmergencyContact>(`/api/contacts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(contact),
  });
}

export async function deleteContact(id: string) {
  return apiRequest<{ success: boolean }>(`/api/contacts/${id}`, {
    method: 'DELETE',
  });
}
