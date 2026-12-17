import { Timer } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { ThemeButton } from '@/components/ThemeButton';
import { radius, spacing, typography, useTheme } from '@/core/theme';

const MODES = ['25 min', '50 min', '5 min'] as const;

export default function FocusScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Ek kaam, poora dhyaan</Text>
          <Text style={[styles.title, { color: colors.ink }]}>Focus</Text>
        </View>
        <ThemeButton />
      </View>

      <View style={[styles.timerCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <View style={[styles.ringPreview, { borderColor: colors.sun }]}>
          <Timer size={28} color={colors.sun} />
          <Text style={[styles.clock, { color: colors.ink }]}>25:00</Text>
          <Text style={[styles.status, { color: colors.mute }]}>Foundation preview</Text>
        </View>

        <View style={styles.chipsRow}>
          {MODES.map((item, idx) => (
            <View
              key={item}
              style={[
                styles.chip,
                {
                  backgroundColor: idx === 0 ? colors.accent : colors.bg,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: idx === 0 ? colors.onAccent : colors.ink }]}>
                {item}
              </Text>
            </View>
          ))}
        </View>

        <Text style={[styles.note, { color: colors.mute }]}>
          Background timer, end-session alarm, aur Study/Task linking roadmap ke hisaab se add
          honge.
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
  timerCard: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xl,
  },
  ringPreview: {
    width: 196,
    height: 196,
    borderRadius: radius.pill,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  clock: {
    fontSize: 40,
    fontWeight: '300',
    letterSpacing: -1,
  },
  status: {
    ...typography.caption,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  chip: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
  },
  note: {
    ...typography.caption,
    textAlign: 'center',
  },
});
