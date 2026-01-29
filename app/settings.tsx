import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { UserSettings, CheckInSchedule } from '../src/types';
import { getUserSettings, saveUserSettings, clearAllData } from '../src/utils/storage';
import { scheduleCheckInReminder, cancelAllNotifications } from '../src/services/notifications';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function SettingsScreen() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [name, setName] = useState('');
  const [checkInTime, setCheckInTime] = useState('09:00');
  const [gracePeriod, setGracePeriod] = useState('60');
  const [enabled, setEnabled] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [])
  );

  async function loadSettings() {
    const s = await getUserSettings();
    setSettings(s);
    setName(s.name);
    setCheckInTime(s.checkInSchedule.time);
    setGracePeriod(s.checkInSchedule.gracePeriodMinutes.toString());
    setEnabled(s.checkInSchedule.enabled);
    setSelectedDays(s.checkInSchedule.daysOfWeek);
  }

  async function handleSave() {
    const schedule: CheckInSchedule = {
      enabled,
      time: checkInTime,
      gracePeriodMinutes: parseInt(gracePeriod) || 60,
      daysOfWeek: selectedDays,
    };

    await saveUserSettings({ name, checkInSchedule: schedule });
    
    if (enabled) {
      await scheduleCheckInReminder(schedule);
    } else {
      await cancelAllNotifications();
    }

    Alert.alert('✅ Saved', 'Your settings have been updated');
  }

  function toggleDay(day: number) {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter((d) => d !== day));
    } else {
      setSelectedDays([...selectedDays, day].sort());
    }
  }

  function handleReset() {
    Alert.alert(
      '⚠️ Reset All Data',
      'This will delete all your settings, contacts, and check-in history. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Everything',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            await cancelAllNotifications();
            loadSettings();
            Alert.alert('Done', 'All data has been cleared');
          },
        },
      ]
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile</Text>
        <TextInput
          style={styles.input}
          placeholder="Your name"
          placeholderTextColor="#666"
          value={name}
          onChangeText={setName}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Check-In Schedule</Text>
        
        <View style={styles.row}>
          <Text style={styles.label}>Enable daily check-ins</Text>
          <Switch
            value={enabled}
            onValueChange={setEnabled}
            trackColor={{ false: '#333', true: '#e94560' }}
            thumbColor="#fff"
          />
        </View>

        {enabled && (
          <>
            <View style={styles.timeRow}>
              <Text style={styles.label}>Check-in time</Text>
              <TextInput
                style={styles.timeInput}
                value={checkInTime}
                onChangeText={setCheckInTime}
                placeholder="09:00"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.timeRow}>
              <Text style={styles.label}>Grace period (minutes)</Text>
              <TextInput
                style={styles.timeInput}
                value={gracePeriod}
                onChangeText={setGracePeriod}
                keyboardType="number-pad"
                placeholder="60"
                placeholderTextColor="#666"
              />
            </View>

            <Text style={styles.sublabel}>Check-in days</Text>
            <View style={styles.daysRow}>
              {DAYS.map((day, index) => (
                <TouchableOpacity
                  key={day}
                  style={[
                    styles.dayButton,
                    selectedDays.includes(index) && styles.dayButtonActive,
                  ]}
                  onPress={() => toggleDay(index)}
                >
                  <Text
                    style={[
                      styles.dayText,
                      selectedDays.includes(index) && styles.dayTextActive,
                    ]}
                  >
                    {day}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>Save Settings</Text>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Danger Zone</Text>
        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
          <Text style={styles.resetButtonText}>Reset All Data</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Dead Yet? v1.0.0</Text>
        <Text style={styles.footerSubtext}>
          Stay alive out there 💀
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#e94560',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: '#16213e',
    borderRadius: 10,
    padding: 16,
    fontSize: 16,
    color: '#fff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  label: {
    fontSize: 16,
    color: '#fff',
  },
  sublabel: {
    fontSize: 14,
    color: '#888',
    marginTop: 16,
    marginBottom: 12,
  },
  timeInput: {
    backgroundColor: '#16213e',
    borderRadius: 8,
    padding: 12,
    width: 100,
    textAlign: 'center',
    fontSize: 16,
    color: '#fff',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#16213e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayButtonActive: {
    backgroundColor: '#e94560',
  },
  dayText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#888',
  },
  dayTextActive: {
    color: '#fff',
  },
  saveButton: {
    backgroundColor: '#e94560',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 30,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  resetButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#e94560',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#e94560',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
  },
  footerSubtext: {
    fontSize: 12,
    color: '#444',
    marginTop: 4,
  },
});
