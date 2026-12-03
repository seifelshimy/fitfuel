// ViewModel for the Daily quests screen (Seif Elshimy).
// Holds today's quests, streak and XP, the full quest list, the create/edit form,
// validation and the delete confirmation. After every change to the list it
// re-schedules the phone's notifications so they always match.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Reminder, ReminderDraft, Weekday, WEEKDAYS } from '@/models/reminder';
import { NotificationStatus, syncQuestNotifications } from '@/services/notificationService';
import { toUserMessage } from '@/services/productService';
import { reminderRepository } from '@/services/reminderService';
import { haptics } from '@/utils/haptics';
import {
  completeQuest,
  currentStreak,
  DAY_CLEAR_BONUS,
  doneIdsToday,
  EMPTY_PROGRESS,
  levelFor,
  QuestProgress,
  questsForDay,
  XP_PER_QUEST,
  XP_PER_LEVEL,
} from '@/utils/quests';
import { hasErrors, ReminderErrors, validateReminder } from '@/utils/reminderValidation';
import { useAsyncData } from './useAsyncData';

const EMPTY_DRAFT: ReminderDraft = { supplementName: '', dose: '', time: '', days: [] };

export function useRemindersViewModel() {
  // The screen is login-only, so uid is always set here; 'guest' is just a safe fallback.
  const { user } = useAuth();
  const uid = user?.uid ?? 'guest';

  const list = useAsyncData(() => reminderRepository.getAll(uid), [uid]);
  const reminders = useMemo(() => list.data ?? [], [list.data]);

  const [progress, setProgress] = useState<QuestProgress>(EMPTY_PROGRESS);
  const [notifications, setNotifications] = useState<NotificationStatus | null>(null);
  const [lastReward, setLastReward] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null); // null = creating a new one
  const [draft, setDraft] = useState<ReminderDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<ReminderErrors>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    reminderRepository.getProgress(uid).then(setProgress, () => setProgress(EMPTY_PROGRESS));
  }, [uid]);

  // Keep the phone's notifications in step with the list (also on first load).
  useEffect(() => {
    if (list.status !== 'success') return;
    syncQuestNotifications(reminders).then(setNotifications, () => setNotifications('denied'));
  }, [list.status, reminders]);

  // ---------- Today ----------
  const now = new Date();
  const today = questsForDay(reminders, now);
  const doneIds = doneIdsToday(progress, now);
  const todayQuests = today.map((r) => ({ reminder: r, done: doneIds.includes(r.id) }));
  const doneCount = todayQuests.filter((q) => q.done).length;
  const level = levelFor(progress.xp);

  const complete = useCallback(
    async (r: Reminder) => {
      const next = completeQuest(progress, reminders, r.id, new Date());
      if (next === progress) return;
      const clearedDay = next.lastClearedDay !== progress.lastClearedDay;
      setProgress(next);
      setLastReward(clearedDay ? `+${XP_PER_QUEST + DAY_CLEAR_BONUS} XP · day cleared!` : `+${XP_PER_QUEST} XP`);
      haptics.success();
      try {
        await reminderRepository.saveProgress(uid, next);
      } catch (e) {
        setActionError(toUserMessage(e));
      }
    },
    [progress, reminders, uid],
  );

  // ---------- Create / edit form ----------
  const resetForm = (id: string | null, values: ReminderDraft) => {
    setEditingId(id);
    setDraft(values);
    setErrors({});
    setConfirmDelete(false);
    setActionError(null);
    setFormOpen(true);
  };

  const openCreate = () => resetForm(null, EMPTY_DRAFT);
  const openEdit = (r: Reminder) =>
    resetForm(r.id, { supplementName: r.supplementName, dose: r.dose, time: r.time, days: r.days });
  const closeForm = () => setFormOpen(false);

  // Changing a field clears that field's error.
  const updateDraft = (changes: Partial<ReminderDraft>) => {
    setDraft((d) => ({ ...d, ...changes }));
    setErrors((e) => {
      const next = { ...e };
      for (const key of Object.keys(changes) as (keyof ReminderDraft)[]) delete next[key];
      return next;
    });
  };

  // Add or remove a day, and keep the days in week order.
  const toggleDay = (day: Weekday) => {
    const picked = draft.days.includes(day) ? draft.days.filter((d) => d !== day) : [...draft.days, day];
    updateDraft({ days: WEEKDAYS.map((w) => w.id).filter((id) => picked.includes(id)) });
  };

  const save = async () => {
    const clean: ReminderDraft = {
      supplementName: draft.supplementName.trim(),
      dose: draft.dose.trim(),
      time: draft.time.trim(),
      days: draft.days,
    };
    const found = validateReminder(clean);
    setErrors(found);
    if (hasErrors(found)) {
      haptics.error();
      return;
    }

    setSaving(true);
    setActionError(null);
    try {
      if (editingId) await reminderRepository.update(uid, editingId, clean);
      else await reminderRepository.add(uid, clean);
      haptics.success();
      setFormOpen(false);
      list.refresh();
    } catch (e) {
      setActionError(toUserMessage(e));
    } finally {
      setSaving(false);
    }
  };

  // Used by the switch and by delete: run the change, then reload the list.
  const runAction = async (work: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await work();
      list.refresh();
    } catch (e) {
      setActionError(toUserMessage(e));
    }
  };

  const toggleEnabled = (r: Reminder) => {
    haptics.select();
    runAction(() => reminderRepository.update(uid, r.id, { enabled: !r.enabled }));
  };

  // First tap asks for confirmation, second tap deletes.
  const deleteEditing = () => {
    if (!editingId) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const id = editingId;
    setFormOpen(false);
    runAction(() => reminderRepository.remove(uid, id));
  };

  const activeCount = reminders.filter((r) => r.enabled).length;

  return {
    status: list.status,
    error: list.error,
    retry: list.reload,
    reminders,
    activeLabel: `${activeCount} of ${reminders.length} on`,
    toggleEnabled,
    actionError,

    // Today and player stats
    todayQuests,
    doneCount,
    complete,
    lastReward,
    streak: currentStreak(progress, now),
    bestStreak: progress.bestStreak,
    xp: progress.xp,
    level: level.level,
    levelProgress: level.progress,
    xpToNext: XP_PER_LEVEL - level.intoLevel,
    xpPerQuest: XP_PER_QUEST,
    notifications,

    // Form
    formOpen,
    isEditing: editingId !== null,
    openCreate,
    openEdit,
    closeForm,
    draft,
    updateDraft,
    toggleDay,
    errors,
    saving,
    save,
    confirmDelete,
    deleteEditing,
  };
}

export type RemindersViewModel = ReturnType<typeof useRemindersViewModel>;
