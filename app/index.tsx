import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Vibration,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getUserSettings, recordCheckIn } from '../src/utils/storage';
import { sendEmergencyAlert } from '../src/services/alertService';
import { UserSettings, CheckInStatus } from '../src/types';

export default function HomeScreen() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [lastCheckIn, setLastCheckIn] = useState<Date | null>(null);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [countdown, setCountdown] = useState<string>('');

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [])
  );

  useEffect(() => {
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [settings, lastCheckIn]);

  async function loadSettings() {
    const s = await getUserSettings();
    setSettings(s);
    if (s.lastCheckIn) {
      setLastCheckIn(new Date(s.lastCheckIn));
      // Check if checked in today
      const today = new Date().toDateString();
      const checkInDay = new Date(s.lastCheckIn).toDateString();
      setIsCheckedIn(today === checkInDay);
    }
  }

  function updateCountdown() {
    if (!settings?.checkInSchedule.enabled) {
      setCountdown('Check-ins disabled');
      return;
    }

    const now = new Date();
    const [hours, minutes] = settings.checkInSchedule.time.split(':').map(Number);
    
    let nextCheckIn = new Date();
    nextCheckIn.setHours(hours, minutes, 0, 0);
    
    if (now > nextCheckIn) {
      nextCheckIn.setDate(nextCheckIn.getDate() + 1);
    }

    const diff = nextCheckIn.getTime() - now.getTime();
    const h = Math.floor(diff / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);

    setCountdown(`${h}h ${m}m ${s}s`);
  }

  async function handleCheckIn() {
    Vibration.vibrate(100);
    await recordCheckIn();
    setLastCheckIn(new Date());
    setIsCheckedIn(true);
    
    Alert.alert(
      '✅ Still Alive!',
      'Your check-in has been recorded. Your emergency contacts are relieved.',
      [{ text: 'Nice', style: 'default' }]
    );
  }

  async function handlePanicButton() {
    if (!settings) return;
    
    Alert.alert(
      '🚨 Send Emergency Alert?',
      'This will immediately notify all your emergency contacts.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'SEND ALERT',
          style: 'destructive',
          onPress: async () => {
            Vibration.vibrate([0, 200, 100, 200]);
            try {
              const success = await sendEmergencyAlert(settings);
              if (success) {
                Alert.alert('🚨 Alert Sent', 'Your emergency contacts have been notified.');
              } else {
                Alert.alert('Error', 'Failed to send alerts. Please try again.');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to send alerts. Check your connection.');
            }
          },
        },
      ]
    );
  }

  const hasContacts = settings && settings.emergencyContacts.length > 0;
  const isSetup = settings?.isSetupComplete && hasContacts;

  return (
    <View style={styles.container}>
      {!isSetup ? (
        <View style={styles.setupPrompt}>
          <Text style={styles.setupTitle}>👋 Welcome to Dead Yet?</Text>
          <Text style={styles.setupText}>
            Add emergency contacts and set up your check-in schedule to get started.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.statusSection}>
            <Text style={styles.statusLabel}>Next check-in in</Text>
            <Text style={styles.countdown}>{countdown}</Text>
            {lastCheckIn && (
              <Text style={styles.lastCheckIn}>
                Last check-in: {lastCheckIn.toLocaleString()}
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.checkInButton,
              isCheckedIn && styles.checkInButtonDone,
            ]}
            onPress={handleCheckIn}
            activeOpacity={0.8}
          >
            <Text style={styles.checkInEmoji}>{isCheckedIn ? '✅' : '💀'}</Text>
            <Text style={styles.checkInText}>
              {isCheckedIn ? "You're good!" : "I'm not dead"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.panicButton}
            onPress={handlePanicButton}
            activeOpacity={0.8}
          >
            <Text style={styles.panicText}>🚨 PANIC</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  setupPrompt: {
    alignItems: 'center',
    padding: 30,
  },
  setupTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  setupText: {
    fontSize: 16,
    color: '#aaa',
    textAlign: 'center',
    lineHeight: 24,
  },
  statusSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  statusLabel: {
    fontSize: 16,
    color: '#888',
    marginBottom: 8,
  },
  countdown: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#e94560',
    fontVariant: ['tabular-nums'],
  },
  lastCheckIn: {
    fontSize: 14,
    color: '#666',
    marginTop: 12,
  },
  checkInButton: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#e94560',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  checkInButtonDone: {
    backgroundColor: '#0f3460',
    shadowColor: '#0f3460',
  },
  checkInEmoji: {
    fontSize: 60,
    marginBottom: 8,
  },
  checkInText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  panicButton: {
    marginTop: 40,
    paddingVertical: 16,
    paddingHorizontal: 40,
    backgroundColor: '#ff2e63',
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#ff6b6b',
  },
  panicText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
});
