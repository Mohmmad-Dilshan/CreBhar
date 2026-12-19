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

const FAB_SIZE = 58;
const FAB_OVERHANG = 24;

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
  const bottomPad = Math.max(insets.bottom, spacing.sm);
  const barHeight = 60 + bottomPad;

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
    fabScale.set(withSpring(0.92, { damping: 14, stiffness: 260 }));
  };

  const handleFabPressOut = () => {
    if (reducedMotion) return;
    fabScale.set(withSpring(1, { damping: 12, stiffness: 200 }));
  };

  return (
    // Outer wrapper includes the protruding FAB area so Android ViewGroup never clips touches.
    <View pointerEvents="box-none" style={[styles.outer, { height: barHeight + FAB_OVERHANG }]}>
      <View
        style={[
          styles.barSurface,
          {
            height: barHeight,
            borderTopColor: colors.line,
          },
        ]}
      >
        {Platform.OS === 'web' ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.tabBarBg }]} />
        ) : (
          <BlurView
            intensity={78}
            tint={resolved === 'dark' || resolved === 'midnight' ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.tabBarBg, opacity: Platform.OS === 'web' ? 0 : 0.74 },
          ]}
        />
      </View>

      <View
        pointerEvents="box-none"
        style={[
          styles.tabsRow,
          {
            height: barHeight,
            paddingBottom: bottomPad,
          },
        ]}
      >
        {leftRoutes.map((route, idx) => renderTab(route, idx))}
        <View pointerEvents="none" style={styles.fabSpacer} />
        {rightRoutes.map((route, idx) => renderTab(route, idx + 2))}
      </View>

      <View
        pointerEvents="box-none"
        style={[
          styles.fabWrap,
          {
            bottom: bottomPad + 22,
          },
        ]}
      >
        <Animated.View style={fabAnimStyle}>
          <Pressable
            onPress={handleFabPress}
            onPressIn={handleFabPressIn}
            onPressOut={handleFabPressOut}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('today_add_first')}
            style={({ pressed }) => [
              styles.fabTouchable,
              {
                borderColor: 'rgba(255,255,255,0.45)',
                opacity: pressed ? 0.92 : 1,
              },
            ]}
          >
            <LinearGradient
              colors={[colors.accentGradientStart, colors.accentGradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.fabGradient}
            >
              <Plus size={28} color={colors.onAccent} strokeWidth={2.5} />
            </LinearGradient>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  barSurface: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  tabsRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.sm,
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
  fabSpacer: {
    width: FAB_SIZE + 14,
  },
  fabWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 25,
  },
  fabTouchable: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#4636E8',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 14,
  },
  fabGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
