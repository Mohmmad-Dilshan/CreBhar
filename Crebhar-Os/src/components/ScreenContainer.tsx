import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/core/theme';

interface ScreenContainerProps {
  children: ReactNode;
  scroll?: boolean;
  bottomInsetSpace?: number;
}

export function ScreenContainer({
  children,
  scroll = true,
  bottomInsetSpace = 112,
}: ScreenContainerProps) {
  const { colors } = useTheme();

  if (!scroll) {
    return (
      <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bg }]}>
        <View style={styles.inner}>{children}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInsetSpace }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.inner}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: spacing.md,
    paddingHorizontal: spacing.screenPadding,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: spacing.tabletMaxWidth,
  },
});
