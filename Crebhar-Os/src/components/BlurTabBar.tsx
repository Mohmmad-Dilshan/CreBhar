import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router';
import { Calendar, LayoutGrid, Plus, Sparkles, Sun } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useI18n } from '@/core/i18n';
import { radius, spacing, typography, useTheme } from '@/core/theme';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/core/utils/haptics';
import { useTasksStore } from '@/features/tasks';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_LABEL_KEYS = {
  index: 'tab_today',
  plan: 'tab_plan',
  agent: 'tab_agent',
  more: 'tab_more',
} as const;

function TabIcon({ name, color }: { name: string; color: string }) {
  if (name === 'index') return <Sun size={21} color={color} strokeWidth={2.1} />;
  if (name === 'plan') return <Calendar size={21} color={color} strokeWidth={2.1} />;
  if (name === 'agent') return <Sparkles size={21} color={color} strokeWidth={2.1} />;
  return <LayoutGrid size={21} color={color} strokeWidth={2.1} />;
}

export function BlurTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const { colors, resolved } = useTheme();
  const { t } = useI18n();
  const openAddSheet = useTasksStore((s) => s.openAddSheet);
  const reducedMotion = useReducedMotion();
  const fabScale = useSharedValue(1);

  const fabAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.get() }],
  }));

  const routes = state.routes;
  const activeRouteName = routes[state.index]?.name;
  const leftRoutes = routes.slice(0, 2);
  const rightRoutes = routes.slice(2, 4);

  const renderTab = (route: (typeof routes)[number], index: number) => {
    const isFocused = state.index === index;
    const descriptor = descriptors[route.key];
    const labelKey = TAB_LABEL_KEYS[route.name as keyof typeof TAB_LABEL_KEYS];
    const label = labelKey ? t(labelKey) : (descriptor?.options.title ?? route.name);
    const color = isFocused ? colors.accent : colors.mute;

    const onPress = () => {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        void triggerSelectionHaptic();
        navigateToTab(route.key);
      }
    };

    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={label}
        style={({ pressed }) => [styles.tabItem, { opacity: pressed ? 0.72 : 1 }]}
      >
        <TabIcon name={route.name} color={color} />
        <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  };

  const handleFabPress = () => {
    void triggerLightHaptic();
    openAddSheet(activeRouteName === 'plan' ? 'tomorrow' : 'today');
  };

  const handleFabPressIn = () => {
    if (reducedMotion) return;
    fabScale.set(withSpring(0.9, { damping: 14, stiffness: 260 }));
  };

  const handleFabPressOut = () => {
    if (reducedMotion) return;
    fabScale.set(withSpring(1, { damping: 12, stiffness: 200 }));
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          borderTopColor: colors.line,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      {Platform.OS === 'web' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.tabBarBg }]} />
      ) : (
        <BlurView
          intensity={75}
          tint={resolved === 'dark' || resolved === 'midnight' ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.tabBarBg, opacity: Platform.OS === 'web' ? 0 : 0.72 },
        ]}
      />

      <View style={styles.row}>
        {leftRoutes.map((route, idx) => renderTab(route, idx))}

        <View style={styles.fabSlot}>
          <Animated.View style={fabAnimStyle}>
            <Pressable
              onPress={handleFabPress}
              onPressIn={handleFabPressIn}
              onPressOut={handleFabPressOut}
              accessibilityRole="button"
              accessibilityLabel={t('today_add_first')}
              style={styles.fabTouchable}
            >
              <LinearGradient
                colors={[colors.accentGradientStart, colors.accentGradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.fabGradient}
              >
                <Plus size={28} color={colors.onAccent} strokeWidth={2.4} />
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </View>

        {rightRoutes.map((route, idx) => renderTab(route, idx + 2))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'visible',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    minHeight: 56,
  },
  tabItem: {
    flex: 1,
    minHeight: spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    ...typography.tabLabel,
  },
  fabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
  },
  fabTouchable: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  fabGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
