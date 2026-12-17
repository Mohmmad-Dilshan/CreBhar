import { Bell, BellOff, Check, Clock, Repeat, Trash2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import { extractTimeFromIso, formatTime12h } from '@/core/utils/date';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { formatRepeatLabel, type Task } from '@/features/tasks';

const SWIPE_THRESHOLD = 88;
const SWIPE_MAX = 132;

interface TaskRowProps {
  task: Task;
  onToggleDone: (taskId: number) => void;
  onDelete: (taskId: number) => void;
  onToggleAlarm?: (taskId: number) => void;
  onSnooze?: (taskId: number) => void;
  onPress?: (task: Task) => void;
}

export function TaskRow({
  task,
  onToggleDone,
  onDelete,
  onToggleAlarm,
  onSnooze,
  onPress,
}: TaskRowProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const isDone = task.doneAt !== null;

  const translateX = useSharedValue(0);
  const checkScale = useSharedValue(1);

  useEffect(() => {
    if (isDone && !reducedMotion) {
      checkScale.set(0.68);
      checkScale.set(withSpring(1, { damping: 11, stiffness: 260 }));
    } else {
      checkScale.set(1);
    }
  }, [checkScale, isDone, reducedMotion]);

  const priorityColor =
    task.priority === 2 ? colors.bad : task.priority === 1 ? colors.sun : colors.ok;

  const timeHHMM = extractTimeFromIso(task.dueAt);
  const timeLabel = timeHHMM ? formatTime12h(timeHHMM) : 'Bina time';
  const repeatLabel = formatRepeatLabel(task.repeatRule);

  const handleToggle = () => {
    void triggerLightHaptic();
    onToggleDone(task.id);
  };

  const handleDelete = () => {
    void triggerLightHaptic();
    onDelete(task.id);
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-12, 12])
    .onUpdate((event) => {
      const clamped = Math.max(-SWIPE_MAX, Math.min(SWIPE_MAX, event.translationX));
      translateX.set(clamped);
    })
    .onEnd((event) => {
      const tx = event.translationX;
      if (tx >= SWIPE_THRESHOLD) {
        if (reducedMotion) {
          translateX.set(0);
        } else {
          translateX.set(withSpring(0, { damping: 18, stiffness: 220 }));
        }
        scheduleOnRN(handleToggle);
        return;
      }

      if (tx <= -SWIPE_THRESHOLD) {
        if (reducedMotion) {
          translateX.set(0);
          scheduleOnRN(handleDelete);
        } else {
          translateX.set(
            withTiming(-360, { duration: 190 }, (finished) => {
              if (finished) {
                scheduleOnRN(handleDelete);
              }
            })
          );
        }
        return;
      }

      if (reducedMotion) {
        translateX.set(0);
      } else {
        translateX.set(withSpring(0, { damping: 18, stiffness: 240 }));
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  const doneBgStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [0, 24, SWIPE_THRESHOLD], [0, 0.35, 1]),
  }));

  const deleteBgStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [-SWIPE_THRESHOLD, -24, 0], [1, 0.35, 0]),
  }));

  const checkAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.get() }],
  }));

  return (
    <View style={styles.outerWrap}>
      <Animated.View
        pointerEvents="none"
        style={[styles.actionBg, styles.doneBg, { backgroundColor: colors.ok }, doneBgStyle]}
      >
        <Check size={20} color={colors.onAccent} strokeWidth={2.6} />
        <Text style={[styles.actionLabel, { color: colors.onAccent }]}>
          {isDone ? 'Undo' : 'Done'}
        </Text>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[styles.actionBg, styles.deleteBg, { backgroundColor: colors.bad }, deleteBgStyle]}
      >
        <Text style={[styles.actionLabel, { color: colors.onAccent }]}>Delete</Text>
        <Trash2 size={18} color={colors.onAccent} strokeWidth={2.3} />
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          accessibilityActions={[
            { name: 'toggleDone', label: isDone ? 'Pending mark karo' : 'Done mark karo' },
            { name: 'delete', label: 'Task delete karo' },
          ]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'toggleDone') {
              handleToggle();
            } else if (event.nativeEvent.actionName === 'delete') {
              handleDelete();
            }
          }}
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.line,
            },
            cardStyle,
          ]}
        >
          <Pressable
            onPress={handleToggle}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isDone }}
            accessibilityLabel={`${task.title}, ${isDone ? 'poora hua' : 'baaki'}`}
            style={styles.checkTouchTarget}
          >
            <Animated.View
              style={[
                styles.checkCircle,
                {
                  borderColor: isDone ? colors.ok : colors.mute,
                  backgroundColor: isDone ? colors.ok : 'transparent',
                },
                checkAnimStyle,
              ]}
            >
              {isDone ? <Check size={15} color={colors.onAccent} strokeWidth={2.8} /> : null}
            </Animated.View>
          </Pressable>

          <Pressable
            onPress={() => {
              if (!onPress) return;
              void triggerSelectionHaptic();
              onPress(task);
            }}
            disabled={!onPress}
            style={styles.textColumn}
          >
            <Text
              numberOfLines={2}
              style={[
                styles.title,
                {
                  color: isDone ? colors.mute : colors.ink,
                  textDecorationLine: isDone ? 'line-through' : 'none',
                },
              ]}
            >
              {task.title}
            </Text>

            <View style={styles.metaRow}>
              <Text style={[styles.metaText, { color: colors.mute }]}>{timeLabel}</Text>
              {repeatLabel ? (
                <View style={styles.repeatTag}>
                  <Repeat size={11} color={colors.accent} strokeWidth={2.3} />
                  <Text style={[styles.repeatText, { color: colors.accent }]}>{repeatLabel}</Text>
                </View>
              ) : null}
              {task.notes ? (
                <Text numberOfLines={1} style={[styles.notePreview, { color: colors.mute }]}>
                  · {task.notes}
                </Text>
              ) : null}
            </View>
          </Pressable>

          {!isDone && task.dueAt && onSnooze ? (
            <Pressable
              onPress={() => {
                void triggerSelectionHaptic();
                onSnooze(task.id);
              }}
              accessibilityRole="button"
              accessibilityLabel="10 minute snooze karo"
              style={({ pressed }) => [
                styles.snoozePill,
                { backgroundColor: colors.bg, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Clock size={12} color={colors.mute} />
              <Text style={[styles.snoozeText, { color: colors.mute }]}>+10m</Text>
            </Pressable>
          ) : null}

          {!isDone && task.dueAt && onToggleAlarm ? (
            <Pressable
              onPress={() => {
                void triggerSelectionHaptic();
                onToggleAlarm(task.id);
              }}
              accessibilityRole="switch"
              accessibilityState={{ checked: task.alarmOn }}
              accessibilityLabel={task.alarmOn ? 'Alarm band karo' : 'Alarm chalu karo'}
              style={({ pressed }) => [
                styles.alarmBtn,
                {
                  backgroundColor: task.alarmOn ? colors.accentTint : 'transparent',
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              {task.alarmOn ? (
                <Bell size={16} color={colors.accent} strokeWidth={2.3} />
              ) : (
                <BellOff size={16} color={colors.mute} strokeWidth={2} />
              )}
            </Pressable>
          ) : null}

          <View style={[styles.priorityDot, { backgroundColor: priorityColor }]} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    position: 'relative',
    marginBottom: spacing.sm + 2,
    borderRadius: radius.row,
    overflow: 'hidden',
  },
  actionBg: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.row,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  doneBg: {
    justifyContent: 'flex-start',
  },
  deleteBg: {
    justifyContent: 'flex-end',
  },
  actionLabel: {
    ...typography.caption,
    fontWeight: '700',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.row,
    borderWidth: 1,
    paddingVertical: spacing.sm + 2,
    paddingRight: spacing.lg,
    paddingLeft: spacing.xs + 2,
    gap: spacing.xs,
  },
  checkTouchTarget: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
    gap: 3,
    paddingVertical: 2,
  },
  title: {
    ...typography.bodyStrong,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  metaText: {
    ...typography.caption,
  },
  repeatTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  repeatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  snoozePill: {
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  snoozeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  alarmBtn: {
    width: spacing.minTouchTarget - 6,
    height: spacing.minTouchTarget - 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notePreview: {
    ...typography.caption,
    flex: 1,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    marginLeft: spacing.xs,
  },
});
