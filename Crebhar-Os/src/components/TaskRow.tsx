import { Bell, Check, Trash2 } from 'lucide-react-native';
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
import { triggerLightHaptic } from '@/core/utils/haptics';
import type { Task } from '@/features/tasks';

const SWIPE_THRESHOLD = 88;
const SWIPE_MAX = 132;

interface TaskRowProps {
  task: Task;
  onToggleDone: (taskId: number) => void;
  onDelete: (taskId: number) => void;
}

export function TaskRow({ task, onToggleDone, onDelete }: TaskRowProps) {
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

          <View style={styles.textColumn}>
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
              {task.alarmOn ? (
                <View style={styles.alarmTag}>
                  <Bell size={12} color={colors.accent} strokeWidth={2.3} />
                </View>
              ) : null}
              {task.notes ? (
                <Text numberOfLines={1} style={[styles.notePreview, { color: colors.mute }]}>
                  · {task.notes}
                </Text>
              ) : null}
            </View>
          </View>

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
  alarmTag: {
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
