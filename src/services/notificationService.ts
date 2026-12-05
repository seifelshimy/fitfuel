// Device feature (Seif Elshimy): local notifications for daily quests (expo-notifications).
// Each switched-on quest gets one weekly notification per chosen day at its time.
// They are local (scheduled on the phone), so no server or push token is needed,
// and they work in Expo Go. Tapping one opens the Daily quests screen.
// On the web, notifications are skipped and the app works without them.

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Reminder } from '@/models/reminder';
import { colors } from '@/theme';
import { notificationWeekday, parseTime } from '@/utils/quests';

export type NotificationStatus = 'on' | 'denied' | 'unsupported';

const CHANNEL_ID = 'quests';
export const QUESTS_URL = '/reminders';
const supported = Platform.OS === 'ios' || Platform.OS === 'android';

/** How a notification looks when it arrives while the app is open. Call once at start-up. */
export function configureNotifications() {
  if (!supported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/** Ask for permission once (Android 13+ and iOS show a system prompt). */
async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Android needs a channel before the permission prompt can appear.
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily quests',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: colors.accent,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Make the phone's scheduled notifications match the quest list: cancel the old
 * quest notifications, then schedule one per switched-on quest and day.
 * Called after every change to the list, so edits and deletes are never missed.
 */
export async function syncQuestNotifications(reminders: Reminder[]): Promise<NotificationStatus> {
  if (!supported) return 'unsupported';
  const active = reminders.filter((r) => r.enabled && r.days.length > 0);
  if (active.length > 0 && !(await ensurePermission())) return 'denied';

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.kind === 'quest')
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );

  for (const r of active) {
    const { hour, minute } = parseTime(r.time);
    for (const day of r.days) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Quest: ${r.supplementName}`,
          body: `Take ${r.dose} now to keep your streak going. +10 XP`,
          data: { kind: 'quest', questId: r.id, url: QUESTS_URL },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: CHANNEL_ID,
          weekday: notificationWeekday(day),
          hour,
          minute,
        },
      });
    }
  }
  return 'on';
}

/**
 * Listen for taps on quest notifications, including the tap that opened the app,
 * and pass the screen to open. Returns a function that stops listening.
 */
export function onQuestNotificationTap(open: (url: string) => void): () => void {
  if (!supported) return () => {};
  const handle = (response: Notifications.NotificationResponse | null) => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url === 'string') {
      open(url);
      Notifications.clearLastNotificationResponse();
    }
  };
  handle(Notifications.getLastNotificationResponse());
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}
