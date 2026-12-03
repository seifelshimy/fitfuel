// Model layer (Seif Elshimy): the only place that knows where daily quests are stored.
// Phase 2: saved on the phone with AsyncStorage, one copy per account (by uid),
// so quests and streaks survive closing the app and two people sharing a phone
// don't mix their quests. Same ReminderRepository idea as Phase 1, now with uid.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Reminder, ReminderDraft } from '@/models/reminder';
import { EMPTY_PROGRESS, QuestProgress } from '@/utils/quests';

export interface ReminderRepository {
  getAll(uid: string): Promise<Reminder[]>;
  add(uid: string, draft: ReminderDraft): Promise<Reminder>;
  update(uid: string, id: string, changes: Partial<Omit<Reminder, 'id'>>): Promise<Reminder>;
  remove(uid: string, id: string): Promise<void>;
  getProgress(uid: string): Promise<QuestProgress>;
  saveProgress(uid: string, progress: QuestProgress): Promise<void>;
}

const questsKey = (uid: string) => `fitfuel:quests:${uid}`;
const progressKey = (uid: string) => `fitfuel:questProgress:${uid}`;

// A new player starts with two example quests so the screen isn't empty.
const STARTER_QUESTS: Reminder[] = [
  {
    id: 'rem1',
    supplementName: 'Creatine Monohydrate',
    dose: '5 g',
    time: '08:00',
    days: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'],
    enabled: true,
  },
  {
    id: 'rem2',
    supplementName: 'Whey Isolate',
    dose: '1 scoop',
    time: '18:30',
    days: ['sat', 'mon', 'wed'],
    enabled: true,
  },
];

const byTime = (list: Reminder[]) => [...list].sort((a, b) => a.time.localeCompare(b.time));

class LocalReminderRepository implements ReminderRepository {
  private async read(uid: string): Promise<Reminder[]> {
    const raw = await AsyncStorage.getItem(questsKey(uid));
    if (raw === null) {
      await this.write(uid, STARTER_QUESTS);
      return STARTER_QUESTS;
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Reminder[]) : [];
  }

  private write(uid: string, list: Reminder[]) {
    return AsyncStorage.setItem(questsKey(uid), JSON.stringify(list));
  }

  async getAll(uid: string): Promise<Reminder[]> {
    return byTime(await this.read(uid));
  }

  async add(uid: string, draft: ReminderDraft): Promise<Reminder> {
    const reminder: Reminder = { ...draft, id: `rem${Date.now()}`, enabled: true };
    await this.write(uid, [...(await this.read(uid)), reminder]);
    return reminder;
  }

  async update(uid: string, id: string, changes: Partial<Omit<Reminder, 'id'>>): Promise<Reminder> {
    const list = await this.read(uid);
    const existing = list.find((r) => r.id === id);
    if (!existing) throw new Error('This quest no longer exists.');
    const updated = { ...existing, ...changes };
    await this.write(uid, list.map((r) => (r.id === id ? updated : r)));
    return updated;
  }

  async remove(uid: string, id: string): Promise<void> {
    await this.write(uid, (await this.read(uid)).filter((r) => r.id !== id));
  }

  async getProgress(uid: string): Promise<QuestProgress> {
    const raw = await AsyncStorage.getItem(progressKey(uid));
    return raw ? { ...EMPTY_PROGRESS, ...(JSON.parse(raw) as Partial<QuestProgress>) } : EMPTY_PROGRESS;
  }

  async saveProgress(uid: string, progress: QuestProgress): Promise<void> {
    await AsyncStorage.setItem(progressKey(uid), JSON.stringify(progress));
  }
}

export const reminderRepository: ReminderRepository = new LocalReminderRepository();
