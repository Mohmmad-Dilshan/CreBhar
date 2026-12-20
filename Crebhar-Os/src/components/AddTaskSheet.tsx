import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  Calendar,
  Clock,
  Minus,
  Plus,
  Repeat,
  Sparkles,
  StickyNote,
  Trash2,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/core/i18n';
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

const TIME_PRESETS = ['07:00', '09:00', '12:30', '18:00', '21:00'] as const;

const PRIORITY_OPTIONS: { id: TaskPriority; label: string }[] = [
  { id: 0, label: 'Low' },
  { id: 1, label: 'Medium' },
  { id: 2, label: 'High' },
];

const REPEAT_OPTIONS: { id: RepeatKind; label: string }[] = [
  { id: 'none', label: 'Off' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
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
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const permissionStatus = useRemindersStore((s) => s.permissionStatus);
  const requestPermission = useRemindersStore((s) => s.requestPermission);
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

  const plus3Key = useMemo(() => formatLocalDateKey(addDaysToDate(new Date(), 3)), []);
  const plus7Key = useMemo(() => formatLocalDateKey(addDaysToDate(new Date(), 7)), []);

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
      setValidationMsg('Please enter a task name first.');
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

    setValidationMsg(null);
    setSubmitting(true);
    const saved = editingTask ? await updateTask(editingTask.id, payload) : await addTask(payload);
    setSubmitting(false);

    if (saved) {
      void triggerLightHaptic();
      Keyboard.dismiss();
      const hadAlarm = saved.alarmOn;
      onRequestDismiss();
      if (hadAlarm && !isEditing) {
        void useRemindersStore.getState().promptIfNeeded();
      }
    } else {
      const storeErr = useTasksStore.getState().error;
      setValidationMsg(storeErr ?? 'Could not save task. Please try again.');
    }
  };

  const handleDeleteEdit = async () => {
    if (!editingTask || submitting) return;
    setSubmitting(true);
    await deleteTask(editingTask.id);
    setSubmitting(false);
    void triggerLightHaptic();
    Keyboard.dismiss();
    onRequestDismiss();
  };

  const getPriorityDotColor = (level: TaskPriority) =>
    level === 2 ? colors.bad : level === 1 ? colors.sun : colors.ok;

  const isCustomExtra =
    dayChoice === 'custom' &&
    customDateKey !== null &&
    customDateKey !== plus3Key &&
    customDateKey !== plus7Key;

  return (
    <View
      style={[
        styles.sheetCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.line,
          paddingBottom: Math.max(insets.bottom, spacing.md),
        },
      ]}
    >
      <View style={[styles.handle, { backgroundColor: colors.line }]} />

      <View style={styles.topRow}>
        <Pressable
          onPress={onRequestDismiss}
          accessibilityRole="button"
          hitSlop={10}
          style={styles.headerSideBtn}
        >
          <Text style={[styles.cancelText, { color: colors.mute }]}>{t('common_cancel')}</Text>
        </Pressable>

        <Text style={[styles.sheetTitle, { color: colors.ink }]} numberOfLines={1}>
          {isEditing ? 'Edit Task' : 'New Task'}
        </Text>

        <View style={[styles.headerSideBtn, styles.headerRight]}>
          {isEditing ? (
            <Pressable
              onPress={() => void handleDeleteEdit()}
              accessibilityRole="button"
              accessibilityLabel={t('common_delete')}
              hitSlop={10}
              style={[styles.iconActionBtn, { backgroundColor: colors.bg }]}
            >
              <Trash2 size={17} color={colors.bad} />
            </Pressable>
          ) : (
            <Pressable
              disabled={submitting}
              onPress={() => void handleSave()}
              accessibilityRole="button"
              hitSlop={10}
              style={styles.saveLinkBtn}
            >
              <Text
                style={[
                  styles.saveLinkText,
                  { color: colors.accent, opacity: submitting ? 0.5 : 1 },
                ]}
              >
                {t('common_save')}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {validationMsg ? (
        <Text style={[styles.errorText, { color: colors.bad }]}>{validationMsg}</Text>
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollArea}
      >
        <View style={[styles.inputWrap, { backgroundColor: colors.bg, borderColor: colors.line }]}>
          <TextInput
            value={title}
            onChangeText={(txt) => {
              setTitle(txt);
              if (validationMsg) setValidationMsg(null);
            }}
            placeholder="What needs to be done? (e.g. Tomorrow 9am dentist)"
            placeholderTextColor={colors.mute}
            returnKeyType="done"
            onSubmitEditing={() => void handleSave()}
            autoFocus={!isEditing}
            style={[styles.input, { color: colors.ink }]}
          />
          <Pressable
            onPress={() => {
              void triggerSelectionHaptic();
              setShowNotes((prev) => !prev);
            }}
            accessibilityRole="button"
            accessibilityLabel="Toggle note"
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
              {parsedPreview.dateKey ? formatDayHeading(parsedPreview.dateKey) : t('today_title')}
              {parsedPreview.timeHHMM ? ` · ${formatTime12h(parsedPreview.timeHHMM)}` : ''}
              {parsedPreview.repeatRule ? ` · ${parsedPreview.repeatRule}` : ''}
              {' — Apply'}
            </Text>
          </Pressable>
        ) : null}

        {dayChoice !== 'none' && alarmOn && permissionStatus !== 'granted' ? (
          <Pressable
            onPress={() => void requestPermission()}
            style={[
              styles.permWarnPill,
              { backgroundColor: `${colors.sun}1F`, borderColor: colors.sun },
            ]}
          >
            <Bell size={14} color={colors.sun} />
            <Text style={[styles.permWarnText, { color: colors.ink }]}>
              Notifications are blocked — tap to enable alarm alerts
            </Text>
          </Pressable>
        ) : null}

        {showNotes ? (
          <View style={[styles.noteWrap, { backgroundColor: colors.bg, borderColor: colors.line }]}>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Short note (optional)"
              placeholderTextColor={colors.mute}
              multiline
              style={[styles.noteInput, { color: colors.ink }]}
            />
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <Calendar size={13} color={colors.mute} />
          <Text style={[styles.sectionLabel, { color: colors.mute }]}>WHEN</Text>
        </View>
        <View style={styles.chipsRow}>
          {(
            [
              { id: 'today', label: t('today_title') },
              { id: 'tomorrow', label: 'Tomorrow' },
              { id: 'dayAfter', label: '+2 Days' },
              { id: 'none', label: 'No Date' },
            ] as const
          ).map((opt) => {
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
          <Pressable
            onPress={() => {
              void triggerSelectionHaptic();
              setDayChoice('custom');
              setCustomDateKey(plus3Key);
            }}
            style={[
              styles.chip,
              {
                backgroundColor:
                  dayChoice === 'custom' && customDateKey === plus3Key ? colors.accent : colors.bg,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color:
                    dayChoice === 'custom' && customDateKey === plus3Key
                      ? colors.onAccent
                      : colors.ink,
                },
              ]}
            >
              +3 Days
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void triggerSelectionHaptic();
              setDayChoice('custom');
              setCustomDateKey(plus7Key);
            }}
            style={[
              styles.chip,
              {
                backgroundColor:
                  dayChoice === 'custom' && customDateKey === plus7Key ? colors.accent : colors.bg,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color:
                    dayChoice === 'custom' && customDateKey === plus7Key
                      ? colors.onAccent
                      : colors.ink,
                },
              ]}
            >
              Next Week
            </Text>
          </Pressable>
          {isCustomExtra && customDateKey ? (
            <Pressable
              onPress={() => setDayChoice('custom')}
              style={[styles.chip, { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.chipText, { color: colors.onAccent }]}>
                {formatDayHeading(customDateKey)}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {dayChoice !== 'none' ? (
          <>
            <View style={styles.timeHeaderRow}>
              <Text style={[styles.sectionLabel, { color: colors.mute }]}>TIME</Text>
              <View style={[styles.stepperWrap, { backgroundColor: colors.bg }]}>
                <Pressable
                  onPress={() => {
                    void triggerSelectionHaptic();
                    setTimeHHMM((prev) => adjustTimeHHMM(prev, -15));
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="15 minutes earlier"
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
                  accessibilityLabel="15 minutes later"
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
                    style={[
                      styles.chip,
                      { backgroundColor: active ? colors.accentTint : colors.bg },
                    ]}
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

        <Text style={[styles.sectionLabel, { color: colors.mute, marginTop: spacing.md }]}>
          REPEAT
        </Text>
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
                  styles.iconChip,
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

        <Text style={[styles.sectionLabel, { color: colors.mute, marginTop: spacing.md }]}>
          PRIORITY
        </Text>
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
                  styles.iconChip,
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
            <Text style={[styles.sectionLabel, { color: colors.mute, marginTop: spacing.md }]}>
              WORKSPACE
            </Text>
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
                      styles.iconChip,
                      { backgroundColor: active ? colors.accent : colors.bg },
                    ]}
                  >
                    <View
                      style={[styles.dot, { backgroundColor: active ? colors.onAccent : ws.color }]}
                    />
                    <Text
                      style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}
                    >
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
              <View style={styles.flexOne}>
                <Text style={[styles.switchTitle, { color: colors.ink }]}>Alarm / Reminder</Text>
                <Text
                  style={[
                    styles.switchSub,
                    { color: alarmOn && permissionStatus !== 'granted' ? colors.sun : colors.mute },
                  ]}
                >
                  {alarmOn && permissionStatus !== 'granted'
                    ? 'Allow notifications so this alarm rings'
                    : 'Exact alert with 10 min snooze'}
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

        {dayChoice !== 'none' && alarmOn && permissionStatus !== 'granted' ? (
          <Pressable
            onPress={() => void requestPermission()}
            style={[
              styles.permWarnPill,
              { backgroundColor: `${colors.sun}1F`, borderColor: colors.sun },
            ]}
          >
            <Bell size={14} color={colors.sun} />
            <Text style={[styles.permWarnText, { color: colors.ink }]}>
              Notifications are blocked — tap to enable alarm alerts
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      {/* Pinned primary action so Save is always one tap away even with keyboard open */}
      <View style={[styles.footerWrap, { borderTopColor: colors.line }]}>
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
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : t('today_add_first')}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

export function AddTaskSheet() {
  const { colors } = useTheme();
  const addSheetOpen = useTasksStore((s) => s.addSheetOpen);
  const addSheetDefaultDay = useTasksStore((s) => s.addSheetDefaultDay);
  const editingTask = useTasksStore((s) => s.editingTask);
  const sheetSession = useTasksStore((s) => s.sheetSession);
  const closeAddSheet = useTasksStore((s) => s.closeAddSheet);

  const handleClose = () => {
    Keyboard.dismiss();
    closeAddSheet();
  };

  return (
    <Modal
      visible={addSheetOpen}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.veil }]}>
        <Pressable style={styles.dismissArea} onPress={handleClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kav}
        >
          <TaskFormBody
            key={sheetSession}
            editingTask={editingTask}
            defaultDay={addSheetDefaultDay}
            onRequestDismiss={handleClose}
          />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  kav: {
    width: '100%',
    maxHeight: '90%',
  },
  sheetCard: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    maxHeight: '100%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 99,
    marginBottom: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginBottom: spacing.xs,
  },
  headerSideBtn: {
    minWidth: 72,
    minHeight: 44,
    justifyContent: 'center',
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  cancelText: {
    ...typography.body,
  },
  saveLinkBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  saveLinkText: {
    ...typography.bodyStrong,
  },
  sheetTitle: {
    ...typography.bodyStrong,
    flex: 1,
    textAlign: 'center',
  },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.caption,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: spacing.md,
  },
  inputWrap: {
    borderRadius: radius.row,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs + 2,
    paddingVertical: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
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
    borderRadius: radius.row,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  noteInput: {
    minHeight: 54,
    ...typography.body,
    fontSize: 15,
    textAlignVertical: 'top',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionLabel: {
    ...typography.section,
    fontSize: 12,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginTop: 4,
  },
  presetsRow: {
    gap: spacing.xs + 2,
    paddingVertical: 4,
    marginTop: 4,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconChip: {
    flexDirection: 'row',
    gap: 5,
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  timeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    padding: 4,
    gap: spacing.xs,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.xs,
  },
  stepperValue: {
    ...typography.bodyStrong,
    fontSize: 14,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  weekdayPill: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayText: {
    ...typography.caption,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingVertical: spacing.xs,
    gap: spacing.md,
  },
  switchLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  },
  footerWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.sm,
  },
  saveBtnWrap: {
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
  },
  permWarnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  permWarnText: {
    ...typography.caption,
    fontWeight: '600',
    flex: 1,
  },
});
