import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/core/theme';

interface ScreenContainerProps {
  children: ReactNode;
  scroll?: boolean;
  bottomInsetSpace?: number;
  withTabBar?: boolean;
}

export function ScreenContainer({
  children,
  scroll = true,
  bottomInsetSpace,
  withTabBar = false,
}: ScreenContainerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const resolvedBottom =
    bottomInsetSpace ??
    (withTabBar ? 112 + Math.max(0, insets.bottom - 12) : Math.max(28, insets.bottom + 20));

  if (!scroll) {
    return (
      <SafeAreaView
        edges={withTabBar ? ['top', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
        style={[styles.safe, { backgroundColor: colors.bg }]}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.innerWrap}>
            <View style={styles.inner}>{children}</View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={withTabBar ? ['top', 'left', 'right'] : ['top', 'left', 'right']}
      style={[styles.safe, { backgroundColor: colors.bg }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: resolvedBottom }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inner}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  innerWrap: {
    flex: 1,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.screenPadding,
    alignItems: 'center',
  },
  scrollContent: {
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.screenPadding,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: spacing.tabletMaxWidth,
  },
});
