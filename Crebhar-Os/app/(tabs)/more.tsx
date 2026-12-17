import { useRouter } from 'expo-router';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  FileText,
  Flame,
  Home,
  LayoutDashboard,
  Lightbulb,
  Plane,
  Settings,
  Shield,
  Sparkles,
  Target,
  Timer,
  User,
  Wallet,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/ScreenContainer';
import { ThemeButton } from '@/components/ThemeButton';
import { useModuleTogglesStore, type OptionalModuleId } from '@/core/storage/moduleToggles';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic } from '@/core/utils/haptics';

type LiveRoute =
  | '/dashboard'
  | '/settings'
  | '/profile'
  | '/vault'
  | '/money'
  | '/goals'
  | '/ideas'
  | '/notes'
  | '/checklists'
  | '/focus'
  | '/habits'
  | '/stats'
  | '/study'
  | '/work'
  | '/travel'
  | '/home'
  | '/(tabs)/agent';

interface HubTile {
  id: string;
  toggleKey?: OptionalModuleId;
  title: string;
  subtitle: string;
  badge: string;
  route?: LiveRoute;
  renderIcon: (color: string) => ReactNode;
}

const TILES: HubTile[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    subtitle: 'Workspace overview & alerts',
    badge: 'Live in v1.0',
    route: '/dashboard',
    renderIcon: (c) => <LayoutDashboard size={20} color={c} />,
  },
  {
    id: 'vault',
    title: 'Document Vault',
    subtitle: 'Docs, biometric lock, timeline',
    badge: 'Live in v0.5',
    route: '/vault',
    renderIcon: (c) => <Shield size={20} color={c} />,
  },
  {
    id: 'profile',
    title: 'Profile',
    subtitle: 'Photo, info, quick share',
    badge: 'Live in v0.5',
    route: '/profile',
    renderIcon: (c) => <User size={20} color={c} />,
  },
  {
    id: 'settings',
    title: 'Settings',
    subtitle: 'Theme, alarm, security',
    badge: 'Live',
    route: '/settings',
    renderIcon: (c) => <Settings size={20} color={c} />,
  },
  {
    id: 'money',
    toggleKey: 'money',
    title: 'Money',
    subtitle: 'Workspaces, ledger, bills',
    badge: 'Live in v0.7',
    route: '/money',
    renderIcon: (c) => <Wallet size={20} color={c} />,
  },
  {
    id: 'goals',
    toggleKey: 'goals',
    title: 'Goals & Milestones',
    subtitle: 'Targets, milestones, tasks',
    badge: 'Live in v0.8',
    route: '/goals',
    renderIcon: (c) => <Target size={20} color={c} />,
  },
  {
    id: 'ideas',
    toggleKey: 'ideas',
    title: 'Idea Bank',
    subtitle: 'Score formula, convert',
    badge: 'Live in v0.9',
    route: '/ideas',
    renderIcon: (c) => <Lightbulb size={20} color={c} />,
  },
  {
    id: 'notes',
    toggleKey: 'notes',
    title: 'Notes Vault',
    subtitle: 'Folders, tags, private lock',
    badge: 'Live in v0.9',
    route: '/notes',
    renderIcon: (c) => <FileText size={20} color={c} />,
  },
  {
    id: 'checklists',
    toggleKey: 'checklists',
    title: 'Doc Checklists',
    subtitle: 'Job, KYC, Travel, Print',
    badge: 'Live in v0.9',
    route: '/checklists',
    renderIcon: (c) => <ClipboardCheck size={20} color={c} />,
  },
  {
    id: 'focus',
    title: 'Focus Timer',
    subtitle: '25 / 50 / 5 Pomodoro + alarm',
    badge: 'Live in v1.1',
    route: '/focus',
    renderIcon: (c) => <Timer size={20} color={c} />,
  },
  {
    id: 'habits',
    toggleKey: 'habits',
    title: 'Habits',
    subtitle: 'Streaks, daily check-offs',
    badge: 'Live in v1.2',
    route: '/habits',
    renderIcon: (c) => <Flame size={20} color={c} />,
  },
  {
    id: 'stats',
    toggleKey: 'habits',
    title: 'Stats & Review',
    subtitle: 'Weekly charts, night review',
    badge: 'Live in v1.2',
    route: '/stats',
    renderIcon: (c) => <BarChart3 size={20} color={c} />,
  },
  {
    id: 'study',
    toggleKey: 'study',
    title: 'Study & Career',
    subtitle: 'Subjects, exams, certs',
    badge: 'Live in v1.3',
    route: '/study',
    renderIcon: (c) => <BookOpen size={20} color={c} />,
  },
  {
    id: 'work',
    toggleKey: 'work',
    title: 'Work & Projects',
    subtitle: 'Kanban, timer, work logs',
    badge: 'Live in v1.4',
    route: '/work',
    renderIcon: (c) => <Briefcase size={20} color={c} />,
  },
  {
    id: 'travel',
    toggleKey: 'travel',
    title: 'Travel',
    subtitle: 'Trips, packing, tickets',
    badge: 'Live in v1.5',
    route: '/travel',
    renderIcon: (c) => <Plane size={20} color={c} />,
  },
  {
    id: 'home',
    toggleKey: 'home',
    title: 'Personal & Home',
    subtitle: 'Grocery, chores, warranties',
    badge: 'Live in v1.6',
    route: '/home',
    renderIcon: (c) => <Home size={20} color={c} />,
  },
  {
    id: 'agent',
    toggleKey: 'agent',
    title: 'Personal Agent',
    subtitle: 'Offline rules + optional LLM',
    badge: 'Live in v2.0–2.1',
    route: '/(tabs)/agent',
    renderIcon: (c) => <Sparkles size={20} color={c} />,
  },
];

export default function MoreScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const toggles = useModuleTogglesStore((s) => s.toggles);
  const visibleTiles = TILES.filter((t) => !t.toggleKey || toggles[t.toggleKey]);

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
        {visibleTiles.map((tile) => {
          const isActive = Boolean(tile.route);
          return (
            <Pressable
              key={tile.id}
              disabled={!tile.route}
              onPress={() => {
                if (!tile.route) return;
                void triggerLightHaptic();
                router.push(tile.route);
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.tile,
                {
                  backgroundColor: colors.card,
                  borderColor: isActive ? colors.accent : colors.line,
                  opacity: isActive ? (pressed ? 0.8 : 1) : 0.72,
                },
              ]}
            >
              <View style={styles.tileTop}>
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: isActive ? colors.accentTint : colors.bg },
                  ]}
                >
                  {tile.renderIcon(isActive ? colors.accent : colors.mute)}
                </View>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: isActive ? colors.accentTint : colors.bg },
                  ]}
                >
                  <Text
                    style={[styles.badgeText, { color: isActive ? colors.accent : colors.mute }]}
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
          );
        })}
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
