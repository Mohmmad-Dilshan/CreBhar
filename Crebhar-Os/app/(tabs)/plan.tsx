import { CalendarDays } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { ThemeButton } from '@/components/ThemeButton';
import { radius, spacing, typography, useTheme } from '@/core/theme';

export default function PlanScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Aage ka plan</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Plan</Text>
        </View>
        <ThemeButton />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={[styles.iconBox, { backgroundColor: colors.accentTint }]}>
          <CalendarDays size={24} color={colors.accent} />
        </View>
        <Text style={[styles.cardTitle, { color: colors.ink }]}>Upcoming & Calendar</Text>
        <Text style={[styles.cardBody, { color: colors.mute }]}>
          v0.2 me Kal / Parso grouped task list aayegi aur v0.8 me full Month Grid, Important Days
          aur Monthly Goals add honge.
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.xl,
  },
  headerLeft: {
    flex: 1,
  },
  eyebrow: {
    ...typography.caption,
  },
  title: {
    ...typography.largeTitle,
    marginTop: 2,
  },
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    ...typography.title2,
  },
  cardBody: {
    ...typography.body,
  },
});
