// Daily quest rules (Seif Elshimy, Phase 2).
// A reminder is a "quest" on the days it repeats. Finishing a quest gives XP;
// finishing every quest of the day keeps the streak alive and gives a bonus.
// Pure functions with no React or storage code, so they are easy to unit test.

import { Reminder, Weekday } from '@/models/reminder';

export const XP_PER_QUEST = 10;
export const DAY_CLEAR_BONUS = 25;
export const XP_PER_LEVEL = 100;

/** Everything the app remembers about the player's quest progress. */
export interface QuestProgress {
  xp: number;
  streak: number;
  bestStreak: number;
  /** Last day (YYYY-MM-DD) on which all quests were finished, or null. */
  lastClearedDay: string | null;
  /** Quests finished today. `day` lets us forget yesterday's ticks. */
  doneToday: { day: string; ids: string[] };
  /** Best streak before today's clear, so an undo can put it back. */
  bestBeforeToday?: number;
}

export const EMPTY_PROGRESS: QuestProgress = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  lastClearedDay: null,
  doneToday: { day: '', ids: [] },
};

// Date.getDay(): 0 = Sunday ... 6 = Saturday.
const BY_JS_DAY: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** Local calendar day as "YYYY-MM-DD" (not UTC, so midnight in Cairo is midnight). */
export function dayKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function weekdayOf(date: Date): Weekday {
  return BY_JS_DAY[date.getDay()];
}

function yesterdayKey(now: Date): string {
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  return dayKey(y);
}

/** The quests due today: switched on and set to repeat on today's weekday, earliest first. */
export function questsForDay(reminders: Reminder[], now: Date): Reminder[] {
  const today = weekdayOf(now);
  return reminders
    .filter((r) => r.enabled && r.days.includes(today))
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** The ids finished today. Ticks saved on an earlier day count as nothing. */
export function doneIdsToday(progress: QuestProgress, now: Date): string[] {
  return progress.doneToday.day === dayKey(now) ? progress.doneToday.ids : [];
}

/**
 * The streak to show. It is only still alive if the last cleared day was today
 * or yesterday; if a whole day was missed, the streak is broken (0).
 */
export function currentStreak(progress: QuestProgress, now: Date): number {
  const last = progress.lastClearedDay;
  return last === dayKey(now) || last === yesterdayKey(now) ? progress.streak : 0;
}

/**
 * Finish one of today's quests. Returns the new progress (the old object is not
 * changed). A quest that is not due today, or already done, changes nothing.
 * Finishing is final for the day, like claiming loot in a game.
 */
export function completeQuest(progress: QuestProgress, reminders: Reminder[], id: string, now: Date): QuestProgress {
  const today = dayKey(now);
  const due = questsForDay(reminders, now);
  const done = doneIdsToday(progress, now);
  if (!due.some((r) => r.id === id) || done.includes(id)) return progress;

  const ids = [...done, id];
  let { xp, streak, bestStreak, lastClearedDay } = progress;
  xp += XP_PER_QUEST;

  // All of today's quests done for the first time today: streak + bonus.
  const allDone = due.every((r) => ids.includes(r.id));
  let bestBeforeToday = progress.bestBeforeToday;
  if (allDone && lastClearedDay !== today) {
    bestBeforeToday = bestStreak;
    streak = lastClearedDay === yesterdayKey(now) ? streak + 1 : 1;
    bestStreak = Math.max(bestStreak, streak);
    lastClearedDay = today;
    xp += DAY_CLEAR_BONUS;
  }

  return { xp, streak, bestStreak, lastClearedDay, doneToday: { day: today, ids }, bestBeforeToday };
}

/**
 * Undo a quest claimed today (pressed by mistake, or the quest was deleted).
 * Takes back its XP. If that quest had cleared the day, the day-clear bonus and
 * today's streak point are taken back too. A quest not done today changes nothing.
 */
export function undoQuest(progress: QuestProgress, id: string, now: Date): QuestProgress {
  const today = dayKey(now);
  const done = doneIdsToday(progress, now);
  if (!done.includes(id)) return progress;

  let { xp, streak, bestStreak, lastClearedDay } = progress;
  xp = Math.max(0, xp - XP_PER_QUEST);

  if (lastClearedDay === today) {
    xp = Math.max(0, xp - DAY_CLEAR_BONUS);
    streak = Math.max(0, streak - 1);
    // A streak still above 0 means the day before today was cleared (that is yesterday).
    lastClearedDay = streak > 0 ? yesterdayKey(now) : null;
    bestStreak = progress.bestBeforeToday ?? bestStreak;
  }

  return {
    xp,
    streak,
    bestStreak,
    lastClearedDay,
    doneToday: { day: today, ids: done.filter((x) => x !== id) },
    bestBeforeToday: progress.bestBeforeToday,
  };
}

/**
 * Keeps today's claims honest after the quest list changes. A quest claimed today
 * that is no longer due today (deleted, paused, or today unticked) is undone, so
 * its XP and today's streak point never stay without a quest to explain them.
 */
export function reconcileToday(progress: QuestProgress, reminders: Reminder[], now: Date): QuestProgress {
  const dueIds = questsForDay(reminders, now).map((r) => r.id);
  return doneIdsToday(progress, now)
    .filter((id) => !dueIds.includes(id))
    .reduce((p, id) => undoQuest(p, id, now), progress);
}

/** Level 1 starts at 0 XP; every XP_PER_LEVEL XP is one more level. */
export function levelFor(xp: number): { level: number; intoLevel: number; progress: number } {
  const safe = Math.max(0, Math.floor(xp));
  const intoLevel = safe % XP_PER_LEVEL;
  return { level: Math.floor(safe / XP_PER_LEVEL) + 1, intoLevel, progress: intoLevel / XP_PER_LEVEL };
}

/** expo-notifications weekly triggers count days 1 = Sunday ... 7 = Saturday. */
export function notificationWeekday(day: Weekday): number {
  return BY_JS_DAY.indexOf(day) + 1;
}

/** "08:30" -> { hour: 8, minute: 30 }. The form already checks the format. */
export function parseTime(time: string): { hour: number; minute: number } {
  const [h, m] = time.split(':').map(Number);
  return { hour: h, minute: m };
}
