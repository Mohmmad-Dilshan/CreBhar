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

import { ScreenContainer } from '@/components/ScreenContainer';
import { ThemeButton } from '@/components/ThemeButton';
import { AppHeader, GroupedSection, ListRow } from '@/components/ui';
import { useI18n, type TranslationKey } from '@/core/i18n';
import { useModuleTogglesStore, type OptionalModuleId } from '@/core/storage/moduleToggles';
import { useTheme } from '@/core/theme';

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

type TintTone = 'accent' | 'ok' | 'sun' | 'bad' | 'mute';

interface HubItem {
  id: string;
  toggleKey?: OptionalModuleId;
  titleKey: TranslationKey;
  subKey: TranslationKey;
  tone: TintTone;
  route: LiveRoute;
  renderIcon: (color: string) => ReactNode;
}

interface HubGroup {
  id: string;
  titleKey: TranslationKey;
  items: HubItem[];
}

const HUB_GROUPS: HubGroup[] = [
  {
    id: 'overview',
    titleKey: 'more_section_overview',
    items: [
      {
        id: 'dashboard',
        titleKey: 'mod_dashboard_title',
        subKey: 'mod_dashboard_sub',
        tone: 'accent',
        route: '/dashboard',
        renderIcon: (c) => <LayoutDashboard size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'stats',
        toggleKey: 'habits',
        titleKey: 'mod_stats_title',
        subKey: 'mod_stats_sub',
        tone: 'ok',
        route: '/stats',
        renderIcon: (c) => <BarChart3 size={18} color={c} strokeWidth={2.2} />,
      },
    ],
  },
  {
    id: 'finance',
    titleKey: 'more_section_finance',
    items: [
      {
        id: 'money',
        toggleKey: 'money',
        titleKey: 'mod_money_title',
        subKey: 'mod_money_sub',
        tone: 'ok',
        route: '/money',
        renderIcon: (c) => <Wallet size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'work',
        toggleKey: 'work',
        titleKey: 'mod_work_title',
        subKey: 'mod_work_sub',
        tone: 'accent',
        route: '/work',
        renderIcon: (c) => <Briefcase size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'study',
        toggleKey: 'study',
        titleKey: 'mod_study_title',
        subKey: 'mod_study_sub',
        tone: 'sun',
        route: '/study',
        renderIcon: (c) => <BookOpen size={18} color={c} strokeWidth={2.2} />,
      },
    ],
  },
  {
    id: 'life',
    titleKey: 'more_section_life',
    items: [
      {
        id: 'goals',
        toggleKey: 'goals',
        titleKey: 'mod_goals_title',
        subKey: 'mod_goals_sub',
        tone: 'accent',
        route: '/goals',
        renderIcon: (c) => <Target size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'habits',
        toggleKey: 'habits',
        titleKey: 'mod_habits_title',
        subKey: 'mod_habits_sub',
        tone: 'sun',
        route: '/habits',
        renderIcon: (c) => <Flame size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'focus',
        titleKey: 'mod_focus_title',
        subKey: 'mod_focus_sub',
        tone: 'bad',
        route: '/focus',
        renderIcon: (c) => <Timer size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'ideas',
        toggleKey: 'ideas',
        titleKey: 'mod_ideas_title',
        subKey: 'mod_ideas_sub',
        tone: 'sun',
        route: '/ideas',
        renderIcon: (c) => <Lightbulb size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'notes',
        toggleKey: 'notes',
        titleKey: 'mod_notes_title',
        subKey: 'mod_notes_sub',
        tone: 'accent',
        route: '/notes',
        renderIcon: (c) => <FileText size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'travel',
        toggleKey: 'travel',
        titleKey: 'mod_travel_title',
        subKey: 'mod_travel_sub',
        tone: 'ok',
        route: '/travel',
        renderIcon: (c) => <Plane size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'home',
        toggleKey: 'home',
        titleKey: 'mod_home_title',
        subKey: 'mod_home_sub',
        tone: 'sun',
        route: '/home',
        renderIcon: (c) => <Home size={18} color={c} strokeWidth={2.2} />,
      },
    ],
  },
  {
    id: 'vault',
    titleKey: 'more_section_vault',
    items: [
      {
        id: 'vault',
        titleKey: 'mod_vault_title',
        subKey: 'mod_vault_sub',
        tone: 'accent',
        route: '/vault',
        renderIcon: (c) => <Shield size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'checklists',
        toggleKey: 'checklists',
        titleKey: 'mod_checklists_title',
        subKey: 'mod_checklists_sub',
        tone: 'ok',
        route: '/checklists',
        renderIcon: (c) => <ClipboardCheck size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'profile',
        titleKey: 'mod_profile_title',
        subKey: 'mod_profile_sub',
        tone: 'mute',
        route: '/profile',
        renderIcon: (c) => <User size={18} color={c} strokeWidth={2.2} />,
      },
    ],
  },
  {
    id: 'system',
    titleKey: 'more_section_system',
    items: [
      {
        id: 'agent',
        toggleKey: 'agent',
        titleKey: 'tab_agent',
        subKey: 'agent_empty_body',
        tone: 'accent',
        route: '/(tabs)/agent',
        renderIcon: (c) => <Sparkles size={18} color={c} strokeWidth={2.2} />,
      },
      {
        id: 'settings',
        titleKey: 'mod_settings_title',
        subKey: 'mod_settings_sub',
        tone: 'mute',
        route: '/settings',
        renderIcon: (c) => <Settings size={18} color={c} strokeWidth={2.2} />,
      },
    ],
  },
];

export default function MoreScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const toggles = useModuleTogglesStore((s) => s.toggles);

  const toneColor = (tone: TintTone) => {
    if (tone === 'ok') return colors.ok;
    if (tone === 'sun') return colors.sun;
    if (tone === 'bad') return colors.bad;
    if (tone === 'mute') return colors.ink;
    return colors.accent;
  };

  const toneBg = (tone: TintTone) => {
    if (tone === 'ok') return `${colors.ok}1F`;
    if (tone === 'sun') return `${colors.sun}1F`;
    if (tone === 'bad') return `${colors.bad}1F`;
    if (tone === 'mute') return colors.line;
    return colors.accentTint;
  };

  return (
    <ScreenContainer withTabBar>
      <AppHeader
        showBack={false}
        subtitle={t('more_eyebrow')}
        title={t('more_title')}
        rightSlot={<ThemeButton />}
      />

      {HUB_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.toggleKey || toggles[item.toggleKey]
        );
        if (visibleItems.length === 0) return null;

        return (
          <GroupedSection key={group.id} title={t(group.titleKey)}>
            {visibleItems.map((item, idx) => {
              const fg = toneColor(item.tone);
              return (
                <ListRow
                  key={item.id}
                  icon={item.renderIcon(fg)}
                  iconBg={toneBg(item.tone)}
                  title={t(item.titleKey)}
                  subtitle={item.id === 'agent' ? t('agent_mode_offline') : t(item.subKey)}
                  showChevron
                  showDivider={idx < visibleItems.length - 1}
                  onPress={() => router.push(item.route)}
                />
              );
            })}
          </GroupedSection>
        );
      })}
    </ScreenContainer>
  );
}
