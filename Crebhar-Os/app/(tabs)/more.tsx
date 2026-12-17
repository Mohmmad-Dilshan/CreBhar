import { useRouter } from 'expo-router';
import {
  BookOpen,
  Briefcase,
  Plane,
  Settings,
  Shield,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { ThemeButton } from '@/components/ThemeButton';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';

interface HubTile {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  active?: boolean;
  renderIcon: (color: string) => ReactNode;
}

const TILES: HubTile[] = [
  {
    id: 'settings',
    title: 'Settings',
    subtitle: 'Theme, security status',
    badge: 'Live in v0.1',
    active: true,
    renderIcon: (c) => <Settings size={20} color={c} />,
  },
  {
    id: 'vault',
    title: 'Document Vault',
    subtitle: 'Docs, biometric lock, PDF',
    badge: 'v0.5',
    renderIcon: (c) => <Shield size={20} color={c} />,
  },
  {
    id: 'money',
    title: 'Money',
    subtitle: 'Workspaces, ledger, bills',
    badge: 'v0.7',
    renderIcon: (c) => <Wallet size={20} color={c} />,
  },
  {
    id: 'goals',
    title: 'Goals & Ideas',
    subtitle: 'Milestones, idea score',
    badge: 'v0.8–v0.9',
    renderIcon: (c) => <Target size={20} color={c} />,
  },
  {
    id: 'study',
    title: 'Study & Career',
    subtitle: 'Subjects, exams, certs',
    badge: 'v1.3',
    renderIcon: (c) => <BookOpen size={20} color={c} />,
  },
  {
    id: 'work',
    title: 'Work & Projects',
    subtitle: 'Board, time tracker',
    badge: 'v1.4',
    renderIcon: (c) => <Briefcase size={20} color={c} />,
  },
  {
    id: 'travel',
    title: 'Travel',
    subtitle: 'Trips, packing, tickets',
    badge: 'v1.5',
    renderIcon: (c) => <Plane size={20} color={c} />,
  },
  {
    id: 'agent',
    title: 'Personal Agent',
    subtitle: 'Offline Hinglish commands',
    badge: 'v2.0',
    renderIcon: (c) => <Sparkles size={20} color={c} />,
  },
];

export default function MoreScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.eyebrow, { color: colors.mute }]}>Life OS modules</Text>
          <Text style={[styles.title, { color: colors.ink }]}>More</Text>
        </View>
        <ThemeButton />
      </View>

      <View style={styles.grid}>
        {TILES.map((tile) => (
          <Pressable
            key={tile.id}
            disabled={!tile.active}
            onPress={() => {
              if (!tile.active) return;
              void triggerLightHaptic();
              router.push('/settings');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: colors.card,
                borderColor: tile.active ? colors.accent : colors.line,
                opacity: tile.active ? (pressed ? 0.8 : 1) : 0.72,
              },
            ]}
          >
            <View style={styles.tileTop}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: tile.active ? colors.accentTint : colors.bg },
                ]}
              >
                {tile.renderIcon(tile.active ? colors.accent : colors.mute)}
              </View>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: tile.active ? colors.accentTint : colors.bg },
                ]}
              >
                <Text
                  style={[styles.badgeText, { color: tile.active ? colors.accent : colors.mute }]}
                >
                  {tile.badge}
                </Text>
              </View>
            </View>

            <View>
              <Text style={[styles.tileTitle, { color: colors.ink }]}>{tile.title}</Text>
              <Text style={[styles.tileSub, { color: colors.mute }]}>{tile.subtitle}</Text>
            </View>
          </Pressable>
        ))}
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  tile: {
    width: '48%',
    flexGrow: 1,
    minWidth: 148,
    minHeight: 126,
    borderRadius: radius.cardLg,
    borderWidth: 1,
    padding: spacing.lg,
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tileTitle: {
    ...typography.bodyStrong,
  },
  tileSub: {
    ...typography.caption,
    marginTop: 2,
  },
});
