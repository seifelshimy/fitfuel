// Unit tests for the daily quest rules (Seif Elshimy).

import { describe, expect, it } from '@jest/globals';
import { Reminder } from '@/models/reminder';
import {
  completeQuest,
  currentStreak,
  DAY_CLEAR_BONUS,
  dayKey,
  doneIdsToday,
  EMPTY_PROGRESS,
  levelFor,
  notificationWeekday,
  parseTime,
  questsForDay,
  XP_PER_QUEST,
} from '@/utils/quests';

// Wed 2 Dec 2026 and the days around it (local time).
const WED = new Date(2026, 11, 2, 10, 0);
const THU = new Date(2026, 11, 3, 10, 0);
const SAT = new Date(2026, 11, 5, 10, 0);

const quest = (id: string, time: string, days: Reminder['days'], enabled = true): Reminder => ({
  id,
  supplementName: id,
  dose: '5 g',
  time,
  days,
  enabled,
});

const EVERY_DAY: Reminder['days'] = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
const creatine = quest('creatine', '08:00', EVERY_DAY);
const whey = quest('whey', '18:30', ['wed', 'sat']);
const off = quest('off', '07:00', EVERY_DAY, false);
const all = [whey, creatine, off];

describe('questsForDay', () => {
  it('keeps only switched-on quests for today, earliest first', () => {
    expect(questsForDay(all, WED).map((r) => r.id)).toEqual(['creatine', 'whey']);
  });

  it('skips quests that do not repeat today', () => {
    expect(questsForDay(all, THU).map((r) => r.id)).toEqual(['creatine']);
  });
});

describe('completeQuest', () => {
  it('gives XP for one quest without touching the streak', () => {
    const p = completeQuest(EMPTY_PROGRESS, all, 'creatine', WED);
    expect(p.xp).toBe(XP_PER_QUEST);
    expect(p.streak).toBe(0);
    expect(doneIdsToday(p, WED)).toEqual(['creatine']);
  });

  it('starts a streak and adds the bonus when the whole day is cleared', () => {
    let p = completeQuest(EMPTY_PROGRESS, all, 'creatine', WED);
    p = completeQuest(p, all, 'whey', WED);
    expect(p.streak).toBe(1);
    expect(p.lastClearedDay).toBe(dayKey(WED));
    expect(p.xp).toBe(2 * XP_PER_QUEST + DAY_CLEAR_BONUS);
  });

  it('grows the streak on the next day', () => {
    let p = completeQuest(EMPTY_PROGRESS, all, 'creatine', WED);
    p = completeQuest(p, all, 'whey', WED);
    p = completeQuest(p, all, 'creatine', THU);
    expect(p.streak).toBe(2);
    expect(p.bestStreak).toBe(2);
  });

  it('starts again at 1 after a missed day, but keeps the best streak', () => {
    let p = completeQuest(EMPTY_PROGRESS, all, 'creatine', WED);
    p = completeQuest(p, all, 'whey', WED);
    p = completeQuest(p, all, 'creatine', THU); // streak 2
    p = completeQuest(p, all, 'creatine', SAT); // Friday was missed
    expect(currentStreak(p, SAT)).toBe(0); // shown as broken until Saturday is cleared
    p = completeQuest(p, all, 'whey', SAT);
    expect(p.streak).toBe(1);
    expect(p.bestStreak).toBe(2);
  });

  it('ignores a quest done twice, a switched-off quest and an unknown id', () => {
    const once = completeQuest(EMPTY_PROGRESS, all, 'creatine', WED);
    expect(completeQuest(once, all, 'creatine', WED)).toBe(once);
    expect(completeQuest(once, all, 'off', WED)).toBe(once);
    expect(completeQuest(once, all, 'nope', WED)).toBe(once);
  });

  it('forgets yesterday\'s ticks', () => {
    const p = completeQuest(EMPTY_PROGRESS, all, 'creatine', WED);
    expect(doneIdsToday(p, THU)).toEqual([]);
  });
});

describe('currentStreak', () => {
  it('is alive today and tomorrow, broken after a missed day', () => {
    const p = { ...EMPTY_PROGRESS, streak: 4, lastClearedDay: dayKey(WED) };
    expect(currentStreak(p, WED)).toBe(4);
    expect(currentStreak(p, THU)).toBe(4);
    expect(currentStreak(p, SAT)).toBe(0);
  });
});

describe('levelFor', () => {
  it('starts at level 1 and moves up every 100 XP', () => {
    expect(levelFor(0)).toEqual({ level: 1, intoLevel: 0, progress: 0 });
    expect(levelFor(145)).toEqual({ level: 2, intoLevel: 45, progress: 0.45 });
    expect(levelFor(-20).level).toBe(1);
  });
});

describe('notification helpers', () => {
  it('maps weekdays to 1 = Sunday ... 7 = Saturday', () => {
    expect(notificationWeekday('sun')).toBe(1);
    expect(notificationWeekday('sat')).toBe(7);
  });

  it('splits a time into hour and minute', () => {
    expect(parseTime('08:30')).toEqual({ hour: 8, minute: 30 });
  });
});
