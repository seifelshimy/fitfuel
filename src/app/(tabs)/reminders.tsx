// View: Daily quests screen (Seif Elshimy). Phase 2 version of Reminders.
// Top: the player card (streak, level, XP bar). Then today's quests with a
// "Claim" button each, then every quest with an on/off switch. One form (in a
// sheet) creates and edits quests. The streak card says how the streak grows, and
// both lists have a visible Add button; every quest has an edit (pencil) button.
// Only renders what useRemindersViewModel gives it.

import { Ionicons } from '@expo/vector-icons';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip } from '@/components/Chip';
import { FormField } from '@/components/FormField';
import { PixelBar } from '@/components/PixelBar';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Tag } from '@/components/Tag';
import { formatDays, Reminder, WEEKDAYS } from '@/models/reminder';
import { colors, fonts, spacing, typography } from '@/theme';
import { MAX_DOSE_LENGTH, MAX_NAME_LENGTH } from '@/utils/reminderValidation';
import { RemindersViewModel, useRemindersViewModel } from '@/viewmodels/useRemindersViewModel';

export default function DailyQuestsScreen() {
  const vm = useRemindersViewModel();

  const addButton = (
    <Pressable
      onPress={vm.toggleAddMenu}
      accessibilityRole="button"
      accessibilityLabel="Add a streak or a quest"
      accessibilityState={{ expanded: vm.addMenuOpen }}
      style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
    >
      <Ionicons name={vm.addMenuOpen ? 'close' : 'add'} size={26} color={colors.accentInk} />
    </Pressable>
  );

  const renderBody = () => {
    if (vm.status === 'loading') return <LoadingState message="Loading quests…" />;
    if (vm.status === 'error') return <ErrorState message={vm.error ?? ''} onRetry={vm.retry} />;
    if (vm.reminders.length === 0) {
      return (
        <EmptyState
          icon="flag-outline"
          title="No quests yet"
          message="Add a supplement quest and earn XP every time you take it."
          actionLabel="Add quest"
          onAction={vm.openCreate}
        />
      );
    }
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <PlayerCard vm={vm} />
        <NotificationNote vm={vm} />

        <SectionHeader
          title={`Today · ${vm.doneCount}/${vm.todayQuests.length}`}
          actionLabel="+ Add streak"
          onAction={vm.openCreateStreak}
        />
        {vm.lastReward ? (
          <Text style={styles.reward} accessibilityLiveRegion="polite">
            {vm.lastReward}
          </Text>
        ) : null}
        {vm.todayQuests.length === 0 ? (
          <PixelCard>
            <Text style={typography.subtitle}>Rest day</Text>
            <Text style={typography.caption}>No quests are set for today. Your streak is safe.</Text>
          </PixelCard>
        ) : (
          vm.todayQuests.map(({ reminder, done }) => (
            <TodayQuest
              key={reminder.id}
              reminder={reminder}
              done={done}
              xp={vm.xpPerQuest}
              onClaim={() => vm.complete(reminder)}
              onUndo={() => vm.undo(reminder)}
              onEdit={() => vm.openEdit(reminder)}
            />
          ))
        )}

        <SectionHeader title={`All quests · ${vm.activeLabel}`} actionLabel="+ Add quest" onAction={vm.openCreate} />
        <Text style={typography.caption}>Tap a quest or its pencil to edit or delete it. Use the switch to pause it.</Text>
        {vm.reminders.map((r) => (
          <QuestRow key={r.id} reminder={r} onPress={() => vm.openEdit(r)} onToggle={() => vm.toggleEnabled(r)} />
        ))}

        <Pressable onPress={vm.resetProgress} accessibilityRole="button" style={styles.deleteButton}>
          <Ionicons name="refresh" size={16} color={colors.danger} />
          <Text style={styles.deleteText}>
            {vm.confirmReset ? 'Tap again to reset XP and streak to 0' : 'Reset XP and streak'}
          </Text>
        </Pressable>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <ScreenHeader title="Daily quests" subtitle="Take your stack, keep your streak" right={addButton} />
      </View>

      {vm.addMenuOpen ? (
        <View style={styles.addMenu}>
          <AddChoice
            icon="flame"
            color={colors.gold}
            title="Add streak"
            text="A quest for today. Claim it to keep your streak going."
            onPress={vm.openCreateStreak}
          />
          <AddChoice
            icon="flag"
            color={colors.accent}
            title="Add quest"
            text="A supplement quest that repeats on the days you pick."
            onPress={vm.openCreate}
          />
        </View>
      ) : null}

      {vm.actionError && !vm.formOpen ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={styles.errorBannerText}>{vm.actionError}</Text>
        </View>
      ) : null}

      {renderBody()}
      <QuestForm vm={vm} />
    </SafeAreaView>
  );
}

function AddChoice(props: { icon: 'flame' | 'flag'; color: string; title: string; text: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${props.title}. ${props.text}`}
      style={({ pressed }) => [styles.addChoice, pressed && styles.pressed]}
    >
      <Ionicons name={props.icon} size={22} color={props.color} />
      <View style={styles.questBody}>
        <Text style={typography.subtitle}>{props.title}</Text>
        <Text style={typography.caption}>{props.text}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

function PlayerCard({ vm }: { vm: RemindersViewModel }) {
  const nextLevel = vm.level + 1;
  return (
    <PixelCard borderColor={colors.accent}>
      <View style={styles.playerTop}>
        <View style={styles.streak}>
          <Ionicons name="flame" size={30} color={vm.streak > 0 ? colors.gold : colors.muted} />
          <View>
            <Text style={[styles.streakNumber, vm.streak === 0 && { color: colors.muted }]}>{vm.streak}</Text>
            <Text style={styles.statLabel}>DAY STREAK</Text>
          </View>
        </View>
        <View style={styles.levelBox}>
          <Tag label={`LV ${vm.level}`} color={colors.violet} />
          <Text style={styles.statLabel}>{vm.xp} XP</Text>
        </View>
      </View>
      {/* Today's progress: one segment per quest due today, full when all are claimed */}
      <Text style={[styles.statLabel, styles.todayLabel]}>
        TODAY {vm.doneCount}/{vm.todayQuests.length}
        {vm.todayQuests.length > 0 && vm.doneCount === vm.todayQuests.length ? ' · DAY CLEARED' : ''}
      </Text>
      <PixelBar
        value={vm.todayQuests.length > 0 ? vm.doneCount / vm.todayQuests.length : 0}
        segments={Math.min(Math.max(vm.todayQuests.length, 1), 12)}
        color={colors.accent}
        accessibilityLabel={`${vm.doneCount} of ${vm.todayQuests.length} of today's quests done`}
      />
      <Text style={[typography.caption, styles.playerFoot]}>
        {vm.xpToNext} XP to level {nextLevel} · best streak {vm.bestStreak}
      </Text>
      <Text style={[typography.caption, styles.playerFoot]}>
        Claim all of today's quests to grow your streak and get a +25 XP bonus. Your quests are the
        supplements below: add, edit or pause them there.
      </Text>
    </PixelCard>
  );
}

function NotificationNote({ vm }: { vm: RemindersViewModel }) {
  if (vm.notifications === 'denied') {
    return (
      <View style={styles.note}>
        <Ionicons name="notifications-off-outline" size={16} color={colors.warning} />
        <Text style={styles.noteText}>
          Quest alerts are off. Allow notifications for FitFuel in your phone's settings to get reminded.
        </Text>
      </View>
    );
  }
  if (vm.notifications === 'unsupported') {
    return (
      <View style={styles.note}>
        <Ionicons name="phone-portrait-outline" size={16} color={colors.muted} />
        <Text style={styles.noteText}>Quest alerts only work in the phone app.</Text>
      </View>
    );
  }
  return null;
}

function TodayQuest(props: {
  reminder: Reminder;
  done: boolean;
  xp: number;
  onClaim: () => void;
  onUndo: () => void;
  onEdit: () => void;
}) {
  const { reminder, done } = props;
  return (
    <PixelCard borderColor={done ? colors.success : colors.border} backgroundColor={done ? colors.successSoft : colors.surface}>
      <View style={styles.questRow}>
        <Text style={[styles.time, done && { color: colors.success }]}>{reminder.time}</Text>
        <Pressable
          onPress={props.onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${reminder.supplementName} quest`}
          style={styles.questBody}
        >
          <Text style={[typography.subtitle, done && styles.doneText]} numberOfLines={1}>
            {reminder.supplementName}
          </Text>
          <Text style={typography.caption}>{reminder.dose}</Text>
        </Pressable>
        {done ? (
          <Pressable
            onPress={props.onUndo}
            accessibilityRole="button"
            accessibilityLabel={`Undo ${reminder.supplementName}, take back ${props.xp} XP`}
            style={({ pressed }) => [styles.undo, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-undo" size={14} color={colors.success} />
            <Text style={styles.undoText}>UNDO</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={props.onClaim}
            accessibilityRole="button"
            accessibilityLabel={`I took ${reminder.supplementName}. Claim ${props.xp} XP`}
            style={({ pressed }) => [styles.claim, pressed && styles.pressed]}
          >
            <Ionicons name="checkmark" size={16} color={colors.accentInk} />
            <Text style={styles.claimText}>+{props.xp}</Text>
          </Pressable>
        )}
      </View>
    </PixelCard>
  );
}

function QuestRow({ reminder, onPress, onToggle }: { reminder: Reminder; onPress: () => void; onToggle: () => void }) {
  return (
    <View style={[styles.row, !reminder.enabled && styles.rowOff]}>
      {/* Tapping the left part opens the edit form. The switch sits beside it,
          not inside it, so a tap on the switch only toggles it. */}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${reminder.supplementName} quest at ${reminder.time}`}
        style={({ pressed }) => [styles.rowTap, pressed && styles.pressed]}
      >
        <Text style={styles.time}>{reminder.time}</Text>
        <View style={styles.questBody}>
          <Text style={typography.subtitle} numberOfLines={1}>
            {reminder.supplementName}
          </Text>
          <Text style={typography.caption}>
            {reminder.dose} · {formatDays(reminder.days)}
          </Text>
        </View>
      </Pressable>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${reminder.supplementName} quest`}
        hitSlop={8}
        style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
      >
        <Ionicons name="create-outline" size={20} color={colors.ink} />
      </Pressable>
      <Switch
        value={reminder.enabled}
        onValueChange={onToggle}
        trackColor={{ false: colors.border, true: colors.accentSoft }}
        thumbColor={reminder.enabled ? colors.accent : colors.muted}
        accessibilityLabel={`${reminder.supplementName} quest ${reminder.enabled ? 'on' : 'off'}`}
      />
    </View>
  );
}

function QuestForm({ vm }: { vm: RemindersViewModel }) {
  return (
    <Modal visible={vm.formOpen} animationType="slide" transparent onRequestClose={vm.closeForm}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={vm.closeForm} accessibilityLabel="Close form" />
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={typography.title}>
              {vm.isEditing ? 'Edit quest' : vm.createKind === 'streak' ? 'New streak' : 'New quest'}
            </Text>
            {!vm.isEditing ? (
              <Text style={[typography.caption, styles.formHint]}>
                {vm.createKind === 'streak'
                  ? 'Starts today, so it shows in Today. Tick more days to repeat it.'
                  : 'Repeats on every day ticked below. Untick the days you want off.'}
              </Text>
            ) : null}

            <FormField
              label="Supplement"
              value={vm.draft.supplementName}
              onChangeText={(text) => vm.updateDraft({ supplementName: text })}
              placeholder="e.g. Creatine"
              maxLength={MAX_NAME_LENGTH}
              error={vm.errors.supplementName}
            />
            <FormField
              label="Dose"
              value={vm.draft.dose}
              onChangeText={(text) => vm.updateDraft({ dose: text })}
              placeholder="e.g. 5 g or 1 scoop"
              maxLength={MAX_DOSE_LENGTH}
              error={vm.errors.dose}
            />
            <FormField
              label="Time (24-hour)"
              value={vm.draft.time}
              onChangeText={(text) => vm.updateDraft({ time: text })}
              placeholder="08:30"
              maxLength={5}
              keyboardType="numbers-and-punctuation"
              error={vm.errors.time}
            />

            <Text style={[typography.label, styles.fieldLabel]}>Repeat on</Text>
            <View style={styles.days}>
              {WEEKDAYS.map((w) => (
                <Chip
                  key={w.id}
                  label={w.label}
                  selected={vm.draft.days.includes(w.id)}
                  onPress={() => vm.toggleDay(w.id)}
                />
              ))}
            </View>
            {vm.errors.days ? <Text style={styles.error}>{vm.errors.days}</Text> : null}

            {vm.actionError ? <Text style={styles.error}>{vm.actionError}</Text> : null}

            <View style={styles.formButtons}>
              <PrimaryButton
                label={vm.saving ? 'Saving…' : vm.isEditing ? 'Save changes' : vm.createKind === 'streak' ? 'Add streak' : 'Add quest'}
                onPress={vm.save}
                variant="accent"
                disabled={vm.saving}
              />
              <PrimaryButton label="Cancel" onPress={vm.closeForm} variant="secondary" />
            </View>

            {vm.isEditing ? (
              <Pressable onPress={vm.deleteEditing} accessibilityRole="button" style={styles.deleteButton}>
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                <Text style={styles.deleteText}>{vm.confirmDelete ? 'Tap again to delete' : 'Delete quest'}</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  pressed: { opacity: 0.7 },
  addButton: {
    width: 44,
    height: 44,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl * 2, gap: spacing.md },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  errorBannerText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },

  playerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  streak: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  streakNumber: { fontFamily: fonts.pixel, fontSize: 30, lineHeight: 32, color: colors.gold },
  statLabel: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.muted, marginTop: 2 },
  levelBox: { alignItems: 'flex-end', gap: spacing.xs },
  playerFoot: { marginTop: spacing.sm },

  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.inkSoft },
  reward: { fontFamily: fonts.pixel, fontSize: 16, color: colors.accent },

  questRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  questBody: { flex: 1, gap: 2 },
  time: { fontFamily: fonts.monoBold, fontSize: 16, color: colors.ink, minWidth: 52 },
  doneText: { color: colors.inkSoft, textDecorationLine: 'line-through' },
  claim: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.accent,
  },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderColor: colors.success,
  },
  undoText: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.success },
  claimText: { fontFamily: fonts.pixel, fontSize: 15, color: colors.accentInk },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
  },
  rowOff: { opacity: 0.5 },
  addMenu: { marginHorizontal: spacing.lg, marginBottom: spacing.md, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface },
  addChoice: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 56 },
  formHint: { marginTop: spacing.xs },
  todayLabel: { marginBottom: spacing.xs },
  editButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.border },
  rowTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },

  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.accent,
    padding: spacing.lg,
    maxHeight: '90%',
  },
  fieldLabel: { marginTop: spacing.lg, marginBottom: spacing.sm },
  days: { flexDirection: 'row', flexWrap: 'wrap' },
  error: { fontFamily: fonts.bodyMedium, color: colors.danger, fontSize: 13, marginTop: spacing.xs },
  formButtons: { gap: spacing.sm, marginTop: spacing.xl },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    paddingVertical: spacing.lg,
  },
  deleteText: { fontFamily: fonts.bodyBold, color: colors.danger, fontSize: 14 },
});
