import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { CheckCircle2, Plus, ShieldCheck, Sparkles } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProgressRing } from '@/components/ProgressRing';
import { ScreenContainer } from '@/components/ScreenContainer';
import { ThemeButton } from '@/components/ThemeButton';
import { radius, spacing, THEME_LABELS, typography, useTheme } from '@/core/theme';
import { formatHeaderDate, getCurrentRoutineBlock, getGreeting } from '@/core/utils/date';
import { triggerLightHaptic } from '@/core/utils/haptics';

const ROUTINE_BLOCKS = ['Subah', 'Dopahar', 'Shaam', 'Raat'] as const;

export default function TodayScreen() {
  const { mode, colors } = useTheme();
  const router = useRouter();
  const activeBlock = getCurrentRoutineBlock();
  const dateLabel = formatHeaderDate();
  const greeting = getGreeting();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.dateText, { color: colors.mute }]}>
            {dateLabel} · {greeting}
          </Text>
          <Text style={[styles.title, { color: colors.ink }]}>Aaj</Text>
          <Text style={[styles.subtitle, { color: colors.mute }]}>
            0 baaki · Theme: {THEME_LABELS[mode].title}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <ThemeButton />
          <ProgressRing progress={0} />
        </View>
      </View>

      <LinearGradient
        colors={[colors.accentGradientStart, colors.accentGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroRow}>
          <Sparkles size={18} color={colors.onAccent} />
          <Text style={[styles.heroBadge, { color: colors.onAccent }]}>v0.1 Foundation Ready</Text>
        </View>
        <Text style={[styles.heroTitle, { color: colors.onAccent }]}>
          Crebhar Life OS taiyaar hai
        </Text>
        <Text style={[styles.heroBody, { color: colors.onAccent }]}>
          Light, Dark, Auto aur Cream themes live hain. Agle version (v0.2) me SQLite tasks aur
          swipe actions judenge.
        </Text>
      </LinearGradient>

      <Text style={[styles.sectionTitle, { color: colors.mute }]}>Din ke blocks</Text>
      <View style={styles.blockRow}>
        {ROUTINE_BLOCKS.map((block) => {
          const isCurrent = block === activeBlock;
          return (
            <View
              key={block}
              style={[
                styles.blockChip,
                {
                  backgroundColor: isCurrent ? colors.accentTint : colors.card,
                  borderColor: isCurrent ? colors.accent : colors.line,
                },
              ]}
            >
              <Text
                style={[styles.blockText, { color: isCurrent ? colors.accent : colors.ink }]}
                numberOfLines={1}
              >
                {block}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <CheckCircle2 size={28} color={colors.ok} />
        <Text style={[styles.emptyTitle, { color: colors.ink }]}>Sab saaf hai</Text>
        <Text style={[styles.emptySub, { color: colors.mute }]}>
          Neeche + dabake Quick Add placeholder sheet kholo ya upar se theme switch test karo.
        </Text>

        <Pressable
          onPress={() => {
            void triggerLightHaptic();
            router.push('/add');
          }}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.ctaButton,
            { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Plus size={18} color={colors.onAccent} strokeWidth={2.4} />
          <Text style={[styles.ctaText, { color: colors.onAccent }]}>Quick Add kholo</Text>
        </Pressable>
      </View>

      <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <ShieldCheck size={20} color={colors.ok} />
        <View style={styles.statusTextWrap}>
          <Text style={[styles.statusTitle, { color: colors.ink }]}>Local-first & Offline</Text>
          <Text style={[styles.statusSub, { color: colors.mute }]}>
            Koi cloud account nahi, koi hardcoded color nahi — sirf clean foundation.
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  dateText: {
    ...typography.caption,
  },
  title: {
    ...typography.largeTitle,
    marginTop: 2,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroCard: {
    borderRadius: radius.card,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  heroBadge: {
    ...typography.caption,
    fontWeight: '700',
  },
  heroTitle: {
    ...typography.title2,
  },
  heroBody: {
    ...typography.body,
    opacity: 0.92,
  },
  sectionTitle: {
    ...typography.section,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  blockRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  blockChip: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockText: {
    ...typography.caption,
    fontWeight: '600',
  },
  emptyCard: {
    marginTop: spacing.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.title2,
    marginTop: spacing.xs,
  },
  emptySub: {
    ...typography.body,
    textAlign: 'center',
  },
  ctaButton: {
    marginTop: spacing.sm,
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaText: {
    ...typography.bodyStrong,
  },
  statusCard: {
    marginTop: spacing.md,
    borderRadius: radius.row,
    borderWidth: 1,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  statusTextWrap: {
    flex: 1,
  },
  statusTitle: {
    ...typography.bodyStrong,
  },
  statusSub: {
    ...typography.caption,
    marginTop: 2,
  },
});
