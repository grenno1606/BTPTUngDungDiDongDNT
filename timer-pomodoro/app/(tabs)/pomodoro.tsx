import React, { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';

// Configure how notifications are shown when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    // Additional fields for latest Expo types
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

type Mode = 'work' | 'break';

// Default durations (minutes)
const WORK_MIN = 25;
const BREAK_MIN = 5;

const STORAGE_HISTORY = '@ptuddd_pomodoro_history';
const STORAGE_CURRENT = '@ptuddd_pomodoro_current';

type Session = {
  id: string;
  type: Mode;
  start: number; // epoch ms
  end: number; // epoch ms
  durationMin: number;
  completed: boolean;
};

function formatTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function KeepAwakeWhileRunning() {
  useKeepAwake();
  return null;
}

export default function PomodoroScreen() {
  const [notificationsGranted, setNotificationsGranted] = useState<boolean | null>(null);
  const [mode, setMode] = useState<Mode>('work');
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [endTime, setEndTime] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [history, setHistory] = useState<Session[]>([]);

  const notifIdRef = useRef<string | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState as AppStateStatus);

  useEffect(() => {
    // Initial boot: setup notifications, load history, restore current session
    (async () => {
      await setupNotifications();
      await loadHistory();
      await restoreCurrent();
    })();

    // Keep timer accurate across foreground/background transitions
    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isRunning && endTime) {
      interval = setInterval(() => {
        const left = endTime - Date.now();
        setRemainingMs(left);
        if (left <= 0) {
          clearInterval(interval!);
          onComplete(mode, startTime!, endTime, false);
        }
      }, 500);
    } else {
      setRemainingMs(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, endTime, mode, startTime]);

  async function setupNotifications() {
    try {
      const settings = await Notifications.getPermissionsAsync();
      let granted = settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
      if (!granted) {
        const req = await Notifications.requestPermissionsAsync();
        granted = req.granted || req.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
      }
      setNotificationsGranted(!!granted);

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('pomodoro', {
          name: 'Pomodoro',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }
    } catch (e) {
      setNotificationsGranted(false);
    }
  }

  function handleAppStateChange(nextState: AppStateStatus) {
    const wasBackground = /inactive|background/.test(String(appStateRef.current));
    appStateRef.current = nextState;
    if (wasBackground && nextState === 'active') {
      if (isRunning && endTime) {
        const left = endTime - Date.now();
        setRemainingMs(left);
        if (left <= 0) onComplete(mode, startTime!, endTime, false);
      }
    }
  }

  async function loadHistory() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_HISTORY);
      setHistory(raw ? (JSON.parse(raw) as Session[]) : []);
    } catch {
      setHistory([]);
    }
  }

  async function saveHistory(next: Session[]) {
    try {
      await AsyncStorage.setItem(STORAGE_HISTORY, JSON.stringify(next));
    } catch {}
  }

  async function restoreCurrent() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_CURRENT);
      if (!raw) return;
      const cur = JSON.parse(raw) as { mode: Mode; startTime: number; endTime: number } | null;
      if (cur?.endTime && cur.endTime > Date.now()) {
        setMode(cur.mode);
        setStartTime(cur.startTime);
        setEndTime(cur.endTime);
        setIsRunning(true);
      } else if (cur?.endTime && cur.endTime <= Date.now()) {
        await onComplete(cur.mode, cur.startTime, cur.endTime, true);
      }
    } catch {}
  }

  function getDurationMsForMode(m: Mode) {
    const mins = m === 'work' ? WORK_MIN : BREAK_MIN;
    return mins * 60 * 1000;
  }

  async function start(m: Mode) {
    const now = Date.now();
    const end = now + getDurationMsForMode(m);

    setMode(m);
    setStartTime(now);
    setEndTime(end);
    setIsRunning(true);
    setRemainingMs(end - now);

    await AsyncStorage.setItem(
      STORAGE_CURRENT,
      JSON.stringify({ mode: m, startTime: now, endTime: end })
    );

    const seconds = Math.max(1, Math.round((end - now) / 1000));
    try {
      const trigger: Notifications.NotificationTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
      };
      if (Platform.OS === 'android') {
        // @ts-ignore channelId is Android-only
        (trigger as any).channelId = 'pomodoro';
      }
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: m === 'work' ? 'Work session finished' : 'Break finished',
          body: 'Good job! Time to switch.',
          data: { type: m },
        },
        trigger,
      });
      notifIdRef.current = id;
    } catch {
      // ignore
    }

    Haptics.selectionAsync();
  }

  async function cancel() {
    setIsRunning(false);
    setStartTime(null);
    setEndTime(null);
    setRemainingMs(0);
    await AsyncStorage.removeItem(STORAGE_CURRENT);

    const id = notifIdRef.current;
    if (id) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {}
      notifIdRef.current = null;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }

  async function onComplete(modeArg: Mode, start: number, end: number, silent: boolean) {
    setIsRunning(false);
    setStartTime(null);
    setEndTime(null);
    setRemainingMs(0);
    await AsyncStorage.removeItem(STORAGE_CURRENT);

    const session: Session = {
      id: String(Date.now()),
      type: modeArg,
      start,
      end,
      durationMin: Math.round((end - start) / 60000),
      completed: true,
    };
    const next = [session, ...history].slice(0, 200);
    setHistory(next);
    await saveHistory(next);

    const id = notifIdRef.current;
    if (id) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {}
      notifIdRef.current = null;
    }

    if (!silent) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }

  const defaultMs = getDurationMsForMode(mode);
  const displayMs = isRunning && endTime ? remainingMs : defaultMs;

  return (
    <View style={styles.container}>
      {isRunning && <KeepAwakeWhileRunning />}

      <Text style={styles.title}>Pomodoro Timer</Text>

      <View style={styles.modeRow}>
        <Pressable
          style={[styles.modeBtn, mode === 'work' && styles.modeBtnActive]}
          disabled={isRunning}
          onPress={() => setMode('work')}
        >
          <Text style={[styles.modeText, mode === 'work' && styles.modeTextActive]}>Work</Text>
        </Pressable>
        <Pressable
          style={[styles.modeBtn, mode === 'break' && styles.modeBtnActive]}
          disabled={isRunning}
          onPress={() => setMode('break')}
        >
          <Text style={[styles.modeText, mode === 'break' && styles.modeTextActive]}>Break</Text>
        </Pressable>
      </View>

      <Text style={styles.timer}>{formatTime(displayMs)}</Text>

      <View style={styles.controls}>
        {!isRunning ? (
          <>
            <Pressable style={[styles.button, styles.primary]} onPress={() => start('work')}>
              <Text style={styles.buttonText}>Start Work (25’)</Text>
            </Pressable>
            <Pressable style={[styles.button, styles.secondary]} onPress={() => start('break')}>
              <Text style={styles.buttonText}>Start Break (5’)</Text>
            </Pressable>
          </>
        ) : (
          <Pressable style={[styles.button, styles.danger]} onPress={cancel}>
            <Text style={styles.buttonText}>Cancel</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.sectionTitle}>History</Text>
      <FlatList
        style={{ alignSelf: 'stretch' }}
        data={history}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.empty}>No sessions yet</Text>}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Text style={styles.itemTitle}>
              {item.type === 'work' ? 'Work' : 'Break'} • {item.durationMin} min
            </Text>
            <Text style={styles.itemSub}>
              {new Date(item.start).toLocaleTimeString()} → {new Date(item.end).toLocaleTimeString()}
            </Text>
          </View>
        )}
      />

      {notificationsGranted === false && (
        <Text style={styles.warn}>
          Notifications are disabled. You won’t get alerts when sessions finish.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 20, backgroundColor: '#0f172a' },
  title: { fontSize: 24, fontWeight: '700', color: 'white', textAlign: 'center', marginBottom: 16 },
  modeRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 12 },
  modeBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#1f2937' },
  modeBtnActive: { backgroundColor: '#3b82f6' },
  modeText: { color: '#cbd5e1', fontWeight: '600' },
  modeTextActive: { color: 'white' },
  timer: { fontSize: 72, fontWeight: '800', textAlign: 'center', color: 'white', marginVertical: 16 },
  controls: { gap: 12, marginBottom: 16 },
  button: { paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  primary: { backgroundColor: '#16a34a' },
  secondary: { backgroundColor: '#0ea5e9' },
  danger: { backgroundColor: '#ef4444' },
  buttonText: { color: 'white', fontWeight: '700', fontSize: 16 },
  sectionTitle: { color: '#cbd5e1', fontWeight: '700', marginTop: 8, marginBottom: 8 },
  empty: { color: '#64748b', textAlign: 'center', marginTop: 8 },
  item: { backgroundColor: '#111827', padding: 12, borderRadius: 10, marginBottom: 8 },
  itemTitle: { color: 'white', fontWeight: '700' },
  itemSub: { color: '#9ca3af', marginTop: 2 },
  warn: { color: '#f59e0b', textAlign: 'center', marginTop: 8 },
});
