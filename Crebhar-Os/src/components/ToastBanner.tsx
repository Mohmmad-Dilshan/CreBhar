import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';
import { useTasksStore } from '@/features/tasks';

export function ToastBanner() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useTasksStore((s) => s.toast);
  const clearToast = useTasksStore((s) => s.clearToast);
  const undoDelete = useTasksStore((s) => s.undoDelete);

  useEffect(() => {
    if (!toast) return;
    const ms = toast.undoAvailable ? 3800 : 2000;
    const timer = setTimeout(() => {
      clearToast();
    }, ms);
    return () => clearTimeout(timer);
  }, [clearToast, toast]);

  if (!toast) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { bottom: Math.max(insets.bottom, spacing.sm) + 84 }]}
    >
      <View style={[styles.pill, { backgroundColor: colors.ink }]}>
        <Text style={[styles.message, { color: colors.bg }]} numberOfLines={1}>
          {toast.message}
        </Text>
        {toast.undoAvailable ? (
          <Pressable
            onPress={() => {
              void triggerLightHaptic();
              void undoDelete();
            }}
            accessibilityRole="button"
            style={styles.undoBtn}
          >
            <Text style={[styles.undoText, { color: colors.sun }]}>Undo</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    alignItems: 'center',
    zIndex: 30,
  },
  pill: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
  },
  message: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '600',
  },
  undoBtn: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  undoText: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '700',
  },
});
