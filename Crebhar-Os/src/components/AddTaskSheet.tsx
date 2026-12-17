import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  Clock,
  Minus,
  Plus,
  Repeat,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import {
  addDaysToDate,
  adjustTimeHHMM,
  extractDateKeyFromIso,
  extractTimeFromIso,
  formatDayHeading,
  formatLocalDateKey,
  formatTime12h,
} from '@/core/utils/date';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { parseTaskText } from '@/core/utils/parseTask';
import { useRemindersStore } from '@/features/reminders';
import {
  parseWeeklyCodes,
  useTasksStore,
  WEEKDAY_CODES,
  type DayChipChoice,
  type Task,
  type TaskPriority,
  type WeekdayCode,
} from '@/features/tasks';
import { useWorkspacesStore } from '@/features/workspaces';

type RepeatKind = 'none' | 'daily' | 'weekly' | 'monthly';

const DAY_OPTIONS: { id: Exclude<DayChipChoice, 'custom'>; label: string }[] = [
  { id: 'today', label: 'Aaj' },
  { id: 'tomorrow', label: 'Kal' },
  { id: 'dayAfter', label: 'Parso' },
  { id: 'none', label: 'Bina date' },
];

const TIME_PRESETS = ['07:00', '09:00', '12:30', '18:00', '21:00'] as const;

const PRIORITY_OPTIONS: { id: TaskPriority; label: string }[] = [
  { id: 0, label: 'Low' },
  { id: 1, label: 'Medium' },
  { id: 2, label: 'High' },
];

const REPEAT_OPTIONS: { id: RepeatKind; label: string }[] = [
  { id: 'none', label: 'Nahi' },
  { id: 'daily', label: 'Roz' },
  { id: 'weekly', label: 'Hafte me' },
  { id: 'monthly', label: 'Mahine me' },
];

const WEEKDAY_SHORT: { code: WeekdayCode; label: string }[] = [
  { code: 'MON', label: 'M' },
  { code: 'TUE', label: 'T' },
  { code: 'WED', label: 'W' },
  { code: 'THU', label: 'T' },
  { code: 'FRI', label: 'F' },
  { code: 'SAT', label: 'S' },
  { code: 'SUN', label: 'S' },
];

function inferInitialDayState(
  editingTask: Task | null,
  defaultDay: DayChipChoice
): { dayChoice: DayChipChoice; customDateKey: string | null } {
  if (!editingTask) {
    return { dayChoice: defaultDay, customDateKey: null };
  }
  const dateKey = extractDateKeyFromIso(editingTask.dueAt);
  if (!dateKey) {
    return { dayChoice: 'none', customDateKey: null };
  }
  const now = new Date();
  if (dateKey === formatLocalDateKey(now)) {
    return { dayChoice: 'today', customDateKey: null };
  }
  if (dateKey === formatLocalDateKey(addDaysToDate(now, 1))) {
    return { dayChoice: 'tomorrow', customDateKey: null };
  }
  if (dateKey === formatLocalDateKey(addDaysToDate(now, 2))) {
    return { dayChoice: 'dayAfter', customDateKey: null };
  }
  return { dayChoice: 'custom', customDateKey: dateKey };
}

function inferInitialRepeatState(repeatRule: string | null): {
  repeatKind: RepeatKind;
  weeklyCodes: WeekdayCode[];
} {
  if (!repeatRule) {
    return { repeatKind: 'none', weeklyCodes: ['MON'] };
  }
  if (repeatRule === 'daily') {
    return { repeatKind: 'daily', weeklyCodes: ['MON'] };
  }
  if (repeatRule.startsWith('weekly:')) {
    const parsed = parseWeeklyCodes(repeatRule);
    return { repeatKind: 'weekly', weeklyCodes: parsed.length > 0 ? parsed : ['MON'] };
  }
  if (repeatRule.startsWith('monthly:')) {
    return { repeatKind: 'monthly', weeklyCodes: ['MON'] };
  }
  return { repeatKind: 'none', weeklyCodes: ['MON'] };
}

function getSelectedDayNumber(dayChoice: DayChipChoice, customDateKey: string | null): number {
  const now = new Date();
  if (dayChoice === 'tomorrow') return addDaysToDate(now, 1).getDate();
  if (dayChoice === 'dayAfter') return addDaysToDate(now, 2).getDate();
  if (dayChoice === 'custom' && customDateKey) {
    const parts = customDateKey.split('-');
    const parsed = Number(parts[2]);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 31) return parsed;
  }
  return now.getDate();
}

interface TaskFormBodyProps {
  editingTask: Task | null;
  defaultDay: DayChipChoice;
  onRequestDismiss: () => void;
}

function TaskFormBody({ editingTask, defaultDay, onRequestDismiss }: TaskFormBodyProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const addTask = useTasksStore((s) => s.addTask);
  const updateTask = useTasksStore((s) => s.updateTask);
  const deleteTask = useTasksStore((s) => s.deleteTask);
  const workspaces = useWorkspacesStore((s) => s.workspaces);
  const activeWsId = useWorkspacesStore((s) => s.selectedWorkspaceId);

  const nonArchivedWorkspaces = useMemo(() => workspaces.filter((w) => !w.archived), [workspaces]);

  const initialDay = useMemo(
    () => inferInitialDayState(editingTask, defaultDay),
    [defaultDay, editingTask]
  );
  const initialRepeat = useMemo(
    () => inferInitialRepeatState(editingTask?.repeatRule ?? null),
    [editingTask]
  );

  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [notes, setNotes] = useState(editingTask?.notes ?? '');
  const [showNotes, setShowNotes] = useState(Boolean(editingTask?.notes));
  const [dayChoice, setDayChoice] = useState<DayChipChoice>(initialDay.dayChoice);
  const [customDateKey, setCustomDateKey] = useState<string | null>(initialDay.customDateKey);
  const [timeHHMM, setTimeHHMM] = useState(
    extractTimeFromIso(editingTask?.dueAt ?? null) ?? '18:00'
  );
  const [priority, setPriority] = useState<TaskPriority>(editingTask?.priority ?? 1);
  const [repeatKind, setRepeatKind] = useState<RepeatKind>(initialRepeat.repeatKind);
  const [weeklyCodes, setWeeklyCodes] = useState<WeekdayCode[]>(initialRepeat.weeklyCodes);
  const [workspaceId, setWorkspaceId] = useState<number | null>(
    editingTask?.workspaceId ?? activeWsId ?? nonArchivedWorkspaces[0]?.id ?? null
  );
  const [alarmOn, setAlarmOn] = useState(editingTask ? editingTask.alarmOn : true);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = editingTask !== null;

  const parsedPreview = useMemo(() => {
    if (isEditing || title.trim().length < 4) return null;
    const parsed = parseTaskText(title);
    if (
      !parsed.matchedDateOrTime &&
      !parsed.repeatRule &&
      parsed.priority === 1 &&
      !parsed.alarmOn
    ) {
      return null;
    }
    return parsed;
  }, [isEditing, title]);

  const applyParsedSuggestion = () => {
    if (!parsedPreview) return;
    void triggerSelectionHaptic();
    setTitle(parsedPreview.title);
    if (parsedPreview.dayChoice === 'custom' && parsedPreview.dateKey) {
      setDayChoice('custom');
      setCustomDateKey(parsedPreview.dateKey);
    } else if (parsedPreview.dayChoice !== 'none') {
      setDayChoice(parsedPreview.dayChoice);
      setCustomDateKey(null);
    }
    if (parsedPreview.timeHHMM) {
      setTimeHHMM(parsedPreview.timeHHMM);
    }
    if (parsedPreview.priority !== 1) {
      setPriority(parsedPreview.priority);
    }
    if (parsedPreview.alarmOn) {
      setAlarmOn(true);
    }
    if (parsedPreview.repeatRule) {
      const rep = inferInitialRepeatState(parsedPreview.repeatRule);
      setRepeatKind(rep.repeatKind);
      setWeeklyCodes(rep.weeklyCodes);
    }
  };

  const toggleWeekday = (code: WeekdayCode) => {
    void triggerSelectionHaptic();
    setWeeklyCodes((prev) => {
      if (prev.includes(code)) {
        return prev.length > 1 ? prev.filter((c) => c !== code) : prev;
      }
      return WEEKDAY_CODES.filter((c) => c === code || prev.includes(c));
    });
  };

  const buildRepeatRuleString = (): string | null => {
    if (repeatKind === 'none') return null;
    if (repeatKind === 'daily') return 'daily';
    if (repeatKind === 'weekly') {
      return `weekly:${weeklyCodes.join(',')}`;
    }
    const dayNum = getSelectedDayNumber(dayChoice, customDateKey);
    return `monthly:${dayNum}`;
  };

  const handleSave = async () => {
    if (submitting) return;
    const cleaned = title.trim();
    if (!cleaned) {
      setValidationMsg('Pehle task ka naam likho');
      return;
    }

    const repeatRule = buildRepeatRuleString();
    const finalDayChoice: DayChipChoice = repeatRule && dayChoice === 'none' ? 'today' : dayChoice;

    const payload = {
      title: cleaned,
      notes: notes.trim() || null,
      dayChoice: finalDayChoice,
      customDateKey,
      timeHHMM,
      priority,
      repeatRule,
      workspaceId,
      alarmOn: finalDayChoice === 'none' ? false : alarmOn,
    };

    setSubmitting(true);
    const saved = editingTask ? await updateTask(editingTask.id, payload) : await addTask(payload);
    setSubmitting(false);

    if (saved) {
      void triggerLightHaptic();
      const hadAlarm = saved.alarmOn;
      onRequestDismiss();
      if (hadAlarm && !isEditing) {
        void useRemindersStore.getState().promptIfNeeded();
      }
    } else {
      setValidationMsg('Task save nahi ho paya, dobara try karo');
    }
  };

  const handleDeleteEdit = async () => {
    if (!editingTask || submitting) return;
    setSubmitting(true);
    await deleteTask(editingTask.id);
    setSubmitting(false);
    void triggerLightHaptic();
    onRequestDismiss();
  };

  const getPriorityDotColor = (level: TaskPriority) =>
    level === 2 ? colors.bad : level === 1 ? colors.sun : colors.ok;

  const customDateChipLabel = customDateKey ? formatDayHeading(customDateKey) : null;

  return (
    <BottomSheetView
      style={[styles.content, { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md }]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.sheetTitle, { color: colors.ink }]}>
          {isEditing ? 'Task edit karo' : 'Naya kaam'}
        </Text>
        <View style={styles.topActions}>
          {isEditing ? (
            <Pressable
              onPress={() => void handleDeleteEdit()}
              accessibilityRole="button"
              accessibilityLabel="Task delete karo"
              style={({ pressed }) => [
                styles.iconActionBtn,
                { backgroundColor: colors.bg, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Trash2 size={17} color={colors.bad} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={onRequestDismiss}
            accessibilityRole="button"
            accessibilityLabel="Band karo"
            style={({ pressed }) => [
              styles.iconActionBtn,
              { backgroundColor: colors.bg, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <X size={18} color={colors.ink} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.inputWrap, { backgroundColor: colors.bg }]}>
        <BottomSheetTextInput
          value={title}
          onChangeText={(txt) => {
            setTitle(txt);
            if (validationMsg) setValidationMsg(null);
          }}
          placeholder="Kya karna hai? (e.g. Kal subah 9 baje bill)"
          placeholderTextColor={colors.mute}
          returnKeyType="done"
          onSubmitEditing={() => void handleSave()}
          style={[styles.input, { color: colors.ink }]}
        />
        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            setShowNotes((prev) => !prev);
          }}
          accessibilityRole="button"
          accessibilityLabel="Note toggle karo"
          style={[
            styles.noteToggleBtn,
            { backgroundColor: showNotes ? colors.accentTint : colors.card },
          ]}
        >
          <StickyNote size={17} color={showNotes ? colors.accent : colors.mute} />
        </Pressable>
      </View>

      {parsedPreview ? (
        <Pressable
          onPress={applyParsedSuggestion}
          style={[styles.smartPill, { backgroundColor: colors.accentTint }]}
        >
          <Sparkles size={14} color={colors.accent} />
          <Text numberOfLines={1} style={[styles.smartText, { color: colors.accent }]}>
            {parsedPreview.dateKey ? formatDayHeading(parsedPreview.dateKey) : 'Aaj'}
            {parsedPreview.timeHHMM ? ` · ${formatTime12h(parsedPreview.timeHHMM)}` : ''}
            {parsedPreview.repeatRule ? ` · ${parsedPreview.repeatRule}` : ''}
            {' — Apply'}
          </Text>
        </Pressable>
      ) : null}

      {showNotes ? (
        <View style={[styles.noteWrap, { backgroundColor: colors.bg }]}>
          <BottomSheetTextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Chhota note (optional)"
            placeholderTextColor={colors.mute}
            style={[styles.noteInput, { color: colors.ink }]}
          />
        </View>
      ) : null}

      {validationMsg ? (
        <Text style={[styles.errorText, { color: colors.bad }]}>{validationMsg}</Text>
      ) : null}

      <Text style={[styles.sectionLabel, { color: colors.mute }]}>Kab</Text>
      <View style={styles.chipsRow}>
        {DAY_OPTIONS.map((opt) => {
          const active = dayChoice === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                void triggerSelectionHaptic();
                setDayChoice(opt.id);
                setCustomDateKey(null);
              }}
              style={[styles.chip, { backgroundColor: active ? colors.accent : colors.bg }]}
            >
              <Text style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
        {customDateChipLabel ? (
          <Pressable
            onPress={() => setDayChoice('custom')}
            style={[
              styles.chip,
              { backgroundColor: dayChoice === 'custom' ? colors.accent : colors.bg },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: dayChoice === 'custom' ? colors.onAccent : colors.ink },
              ]}
            >
              {customDateChipLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {dayChoice !== 'none' ? (
        <>
          <View style={styles.timeHeaderRow}>
            <Text style={[styles.sectionLabel, { color: colors.mute, marginTop: 0 }]}>Samay</Text>
            <View style={[styles.stepperWrap, { backgroundColor: colors.bg }]}>
              <Pressable
                onPress={() => {
                  void triggerSelectionHaptic();
                  setTimeHHMM((prev) => adjustTimeHHMM(prev, -15));
                }}
                accessibilityRole="button"
                accessibilityLabel="15 minute peeche"
                style={styles.stepperBtn}
              >
                <Minus size={15} color={colors.ink} />
              </Pressable>
              <View style={styles.stepperValueWrap}>
                <Clock size={14} color={colors.accent} />
                <Text style={[styles.stepperValue, { color: colors.ink }]}>
                  {formatTime12h(timeHHMM)}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  void triggerSelectionHaptic();
                  setTimeHHMM((prev) => adjustTimeHHMM(prev, 15));
                }}
                accessibilityRole="button"
                accessibilityLabel="15 minute aage"
                style={styles.stepperBtn}
              >
                <Plus size={15} color={colors.ink} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetsRow}
          >
            {TIME_PRESETS.map((preset) => {
              const active = preset === timeHHMM;
              return (
                <Pressable
                  key={preset}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    setTimeHHMM(preset);
                  }}
                  style={[styles.chip, { backgroundColor: active ? colors.accentTint : colors.bg }]}
                >
                  <Text style={[styles.chipText, { color: active ? colors.accent : colors.ink }]}>
                    {formatTime12h(preset)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      ) : null}

      <View style={styles.splitSection}>
        <Text style={[styles.sectionLabel, { color: colors.mute }]}>Repeat</Text>
        <View style={styles.chipsRow}>
          {REPEAT_OPTIONS.map((opt) => {
            const active = repeatKind === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => {
                  void triggerSelectionHaptic();
                  setRepeatKind(opt.id);
                }}
                style={[
                  styles.chip,
                  styles.priorityChip,
                  { backgroundColor: active ? colors.accent : colors.bg },
                ]}
              >
                {opt.id !== 'none' ? (
                  <Repeat size={13} color={active ? colors.onAccent : colors.mute} />
                ) : null}
                <Text style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {repeatKind === 'weekly' ? (
          <View style={styles.weekdayRow}>
            {WEEKDAY_SHORT.map((item) => {
              const active = weeklyCodes.includes(item.code);
              return (
                <Pressable
                  key={item.code}
                  onPress={() => toggleWeekday(item.code)}
                  style={[
                    styles.weekdayPill,
                    { backgroundColor: active ? colors.accent : colors.bg },
                  ]}
                >
                  <Text
                    style={[styles.weekdayText, { color: active ? colors.onAccent : colors.ink }]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      <Text style={[styles.sectionLabel, { color: colors.mute }]}>Priority</Text>
      <View style={styles.chipsRow}>
        {PRIORITY_OPTIONS.map((opt) => {
          const active = priority === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                void triggerSelectionHaptic();
                setPriority(opt.id);
              }}
              style={[
                styles.chip,
                styles.priorityChip,
                { backgroundColor: active ? colors.accent : colors.bg },
              ]}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: active ? colors.onAccent : getPriorityDotColor(opt.id) },
                ]}
              />
              <Text style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {nonArchivedWorkspaces.length > 0 ? (
        <>
          <Text style={[styles.sectionLabel, { color: colors.mute }]}>Workspace</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetsRow}
          >
            {nonArchivedWorkspaces.map((ws) => {
              const active = workspaceId === ws.id;
              return (
                <Pressable
                  key={ws.id}
                  onPress={() => {
                    void triggerSelectionHaptic();
                    setWorkspaceId(ws.id);
                  }}
                  style={[
                    styles.chip,
                    styles.priorityChip,
                    { backgroundColor: active ? colors.accent : colors.bg },
                  ]}
                >
                  <View
                    style={[styles.dot, { backgroundColor: active ? colors.onAccent : ws.color }]}
                  />
                  <Text style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}>
                    {ws.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      ) : null}

      {dayChoice !== 'none' ? (
        <Pressable
          onPress={() => {
            void triggerSelectionHaptic();
            setAlarmOn((prev) => !prev);
          }}
          accessibilityRole="switch"
          accessibilityState={{ checked: alarmOn }}
          style={styles.switchRow}
        >
          <View style={styles.switchLabelWrap}>
            <Bell size={18} color={alarmOn ? colors.accent : colors.mute} />
            <View>
              <Text style={[styles.switchTitle, { color: colors.ink }]}>Alarm / Reminder</Text>
              <Text style={[styles.switchSub, { color: colors.mute }]}>
                Exact alarm bajega + 10 min snooze
              </Text>
            </View>
          </View>

          <View style={[styles.track, { backgroundColor: alarmOn ? colors.ok : colors.line }]}>
            <View
              style={[
                styles.thumb,
                {
                  backgroundColor: colors.onAccent,
                  transform: [{ translateX: alarmOn ? 20 : 0 }],
                },
              ]}
            />
          </View>
        </Pressable>
      ) : null}

      <Pressable
        disabled={submitting}
        onPress={() => void handleSave()}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.saveBtnWrap,
          { opacity: submitting ? 0.65 : pressed ? 0.9 : 1 },
        ]}
      >
        <LinearGradient
          colors={[colors.accentGradientStart, colors.accentGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.saveBtn}
        >
          <Text style={[styles.saveBtnText, { color: colors.onAccent }]}>
            {submitting ? 'Save ho raha hai...' : isEditing ? 'Changes save karo' : 'Add task'}
          </Text>
        </LinearGradient>
      </Pressable>
    </BottomSheetView>
  );
}

export function AddTaskSheet() {
  const { colors } = useTheme();
  const sheetRef = useRef<BottomSheetModal>(null);

  const addSheetOpen = useTasksStore((s) => s.addSheetOpen);
  const addSheetDefaultDay = useTasksStore((s) => s.addSheetDefaultDay);
  const editingTask = useTasksStore((s) => s.editingTask);
  const sheetSession = useTasksStore((s) => s.sheetSession);
  const closeAddSheet = useTasksStore((s) => s.closeAddSheet);

  useEffect(() => {
    if (addSheetOpen) {
      sheetRef.current?.present();
    } else {
      sheetRef.current?.dismiss();
    }
  }, [addSheetOpen]);

  const handleDismiss = useCallback(() => {
    Keyboard.dismiss();
    closeAddSheet();
  }, [closeAddSheet]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.45}
        pressBehavior="close"
      />
    ),
    []
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      onDismiss={handleDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={[styles.sheetBg, { backgroundColor: colors.card }]}
      handleIndicatorStyle={[styles.handle, { backgroundColor: colors.line }]}
    >
      <TaskFormBody
        key={sheetSession}
        editingTask={editingTask}
        defaultDay={addSheetDefaultDay}
        onRequestDismiss={() => sheetRef.current?.dismiss()}
      />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  sheetBg: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  handle: {
    width: 42,
    height: 5,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sheetTitle: {
    ...typography.title2,
  },
  iconActionBtn: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    borderRadius: radius.row,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs + 2,
    paddingVertical: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: spacing.minTouchTarget,
    ...typography.body,
  },
  noteToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smartPill: {
    marginTop: spacing.sm,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  smartText: {
    ...typography.caption,
    fontWeight: '700',
    flex: 1,
  },
  noteWrap: {
    marginTop: spacing.sm,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  noteInput: {
    minHeight: spacing.minTouchTarget - 4,
    ...typography.caption,
    fontSize: 14,
  },
  errorText: {
    ...typography.caption,
    fontWeight: '600',
    marginTop: spacing.sm,
    marginLeft: spacing.xs,
  },
  sectionLabel: {
    ...typography.caption,
    fontWeight: '600',
    marginTop: spacing.md + 2,
    marginBottom: spacing.sm,
    marginLeft: 2,
  },
  splitSection: {
    marginTop: 2,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: spacing.minTouchTarget - 6,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityChip: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
    fontSize: 13,
  },
  weekdayRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    gap: spacing.xs + 2,
    justifyContent: 'space-between',
  },
  weekdayPill: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: '700',
  },
  timeHeaderRow: {
    marginTop: spacing.md + 2,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    padding: 3,
    gap: spacing.xs,
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  stepperValue: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 14,
  },
  presetsRow: {
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  switchRow: {
    marginTop: spacing.md + 2,
    minHeight: spacing.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  switchTitle: {
    ...typography.bodyStrong,
  },
  switchSub: {
    ...typography.caption,
  },
  track: {
    width: 50,
    height: 30,
    borderRadius: radius.pill,
    padding: 2,
    justifyContent: 'center',
  },
  thumb: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    elevation: 2,
  },
  saveBtnWrap: {
    marginTop: spacing.lg,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  saveBtn: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    ...typography.bodyStrong,
    fontSize: 17,
  },
});
