import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, Clock, Minus, Plus, StickyNote, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import { adjustTimeHHMM, formatTime12h } from '@/core/utils/date';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { useRemindersStore } from '@/features/reminders';
import { useTasksStore, type DayChipChoice, type TaskPriority } from '@/features/tasks';

const DAY_OPTIONS: { id: DayChipChoice; label: string }[] = [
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

export function AddTaskSheet() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheetModal>(null);

  const addSheetOpen = useTasksStore((s) => s.addSheetOpen);
  const addSheetDefaultDay = useTasksStore((s) => s.addSheetDefaultDay);
  const closeAddSheet = useTasksStore((s) => s.closeAddSheet);
  const addTask = useTasksStore((s) => s.addTask);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [dayOverride, setDayOverride] = useState<DayChipChoice | null>(null);
  const [timeHHMM, setTimeHHMM] = useState('18:00');
  const [priority, setPriority] = useState<TaskPriority>(1);
  const [alarmOn, setAlarmOn] = useState(true);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dayChoice = dayOverride ?? addSheetDefaultDay;

  useEffect(() => {
    if (addSheetOpen) {
      sheetRef.current?.present();
    } else {
      sheetRef.current?.dismiss();
    }
  }, [addSheetOpen]);

  const handleDismiss = useCallback(() => {
    Keyboard.dismiss();
    setDayOverride(null);
    setValidationMsg(null);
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

  const resetForm = () => {
    setTitle('');
    setNotes('');
    setShowNotes(false);
    setDayOverride(null);
    setTimeHHMM('18:00');
    setPriority(1);
    setAlarmOn(true);
    setValidationMsg(null);
  };

  const handleSave = async () => {
    if (submitting) return;
    const cleaned = title.trim();
    if (!cleaned) {
      setValidationMsg('Pehle task ka naam likho');
      return;
    }

    setSubmitting(true);
    const created = await addTask({
      title: cleaned,
      notes: notes.trim() || null,
      dayChoice,
      timeHHMM,
      priority,
      alarmOn: dayChoice === 'none' ? false : alarmOn,
    });
    setSubmitting(false);

    if (created) {
      void triggerLightHaptic();
      const hadAlarm = created.alarmOn;
      resetForm();
      closeAddSheet();
      if (hadAlarm) {
        void useRemindersStore.getState().promptIfNeeded();
      }
    } else {
      setValidationMsg('Task save nahi ho paya, dobara try karo');
    }
  };

  const getPriorityDotColor = (level: TaskPriority) =>
    level === 2 ? colors.bad : level === 1 ? colors.sun : colors.ok;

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
      <BottomSheetView
        style={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.md },
        ]}
      >
        <View style={styles.topRow}>
          <Text style={[styles.sheetTitle, { color: colors.ink }]}>Naya kaam</Text>
          <Pressable
            onPress={() => sheetRef.current?.dismiss()}
            accessibilityRole="button"
            accessibilityLabel="Band karo"
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: colors.bg, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <X size={18} color={colors.ink} />
          </Pressable>
        </View>

        <View style={[styles.inputWrap, { backgroundColor: colors.bg }]}>
          <BottomSheetTextInput
            value={title}
            onChangeText={(txt) => {
              setTitle(txt);
              if (validationMsg) setValidationMsg(null);
            }}
            placeholder="Kya karna hai? (e.g. Bijli bill bharo)"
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
                  setDayOverride(opt.id);
                }}
                style={[styles.chip, { backgroundColor: active ? colors.accent : colors.bg }]}
              >
                <Text style={[styles.chipText, { color: active ? colors.onAccent : colors.ink }]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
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
              {submitting ? 'Save ho raha hai...' : 'Add task'}
            </Text>
          </LinearGradient>
        </Pressable>
      </BottomSheetView>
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
  sheetTitle: {
    ...typography.title2,
  },
  closeButton: {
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
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    marginLeft: 2,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: spacing.minTouchTarget - 4,
    paddingHorizontal: spacing.lg,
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
    fontSize: 14,
  },
  timeHeaderRow: {
    marginTop: spacing.lg,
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
    width: 36,
    height: 36,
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
    marginTop: spacing.lg,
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
    marginTop: spacing.xl,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  saveBtn: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    ...typography.bodyStrong,
    fontSize: 17,
  },
});
