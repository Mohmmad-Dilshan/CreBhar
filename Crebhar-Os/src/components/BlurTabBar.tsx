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

function TabIcon({ name, color, focused }: { name: string; color: string; focused: boolean }) {
  const sw = focused ? 2.4 : 1.95;
  if (name === 'index') return <Sun size={20} color={color} strokeWidth={sw} />;
  if (name === 'plan') return <Calendar size={20} color={color} strokeWidth={sw} />;
  if (name === 'agent') return <Sparkles size={20} color={color} strokeWidth={sw} />;
  return <LayoutGrid size={20} color={color} strokeWidth={sw} />;
}

function TabButtonItem({
  name,
  label,
  isFocused,
  onPress,
}: {
  name: string;
  label: string;
  isFocused: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const pressScale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }));

  const color = isFocused ? colors.accent : colors.mute;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (!reducedMotion) pressScale.set(withSpring(0.9, { damping: 16, stiffness: 320 }));
      }}
      onPressOut={() => {
        if (!reducedMotion) pressScale.set(withSpring(1, { damping: 14, stiffness: 260 }));
      }}
      accessibilityRole="tab"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={label}
      style={styles.tabItem}
    >
      <Animated.View style={[styles.tabInner, animStyle]}>
        <View
          style={[styles.iconPill, isFocused ? { backgroundColor: colors.accentTint } : undefined]}
        >
          <TabIcon name={name} color={color} focused={isFocused} />
        </View>
        <Text
          style={[styles.tabLabel, { color, fontWeight: isFocused ? '700' : '500' }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function BlurTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const { colors, resolved } = useTheme();
  const { t } = useI18n();
  const openAddSheet = useTasksStore((s) => s.openAddSheet);
  const reducedMotion = useReducedMotion();
  const fabScale = useSharedValue(1);
  const fabRotate = useSharedValue(0);

  const fabAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.get() }, { rotate: `${fabRotate.get()}deg` }],
  }));

  const routes = state.routes;
  const activeRouteName = routes[state.index]?.name;
  const leftRoutes = routes.slice(0, 2);
  const rightRoutes = routes.slice(2, 4);
  const bottomPad = Math.max(insets.bottom, spacing.sm);
  const barHeight = 62 + bottomPad;

  const renderTab = (route: (typeof routes)[number], index: number) => {
    const isFocused = state.index === index;
    const descriptor = descriptors[route.key];
    const labelKey = TAB_LABEL_KEYS[route.name as keyof typeof TAB_LABEL_KEYS];
    const label = labelKey ? t(labelKey) : (descriptor?.options.title ?? route.name);

    const onPress = () => {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    return (
      <TabButtonItem
        key={route.key}
        name={route.name}
        label={label}
        isFocused={isFocused}
        onPress={onPress}
      />
    );
  };

  const handleFabPress = () => {
    openAddSheet(activeRouteName === 'plan' ? 'tomorrow' : 'today');
  };

  const handleFabPressIn = () => {
    if (reducedMotion) return;
    fabScale.set(withSpring(0.9, { damping: 14, stiffness: 280 }));
    fabRotate.set(withSpring(45, { damping: 14, stiffness: 260 }));
  };

  const handleFabPressOut = () => {
    if (reducedMotion) return;
    fabScale.set(withSpring(1, { damping: 12, stiffness: 220 }));
    fabRotate.set(withSpring(0, { damping: 14, stiffness: 220 }));
  };

  return (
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
            intensity={82}
            tint={resolved === 'dark' || resolved === 'midnight' ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.tabBarBg, opacity: Platform.OS === 'web' ? 0 : 0.78 },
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
            bottom: bottomPad + 24,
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
            style={[styles.fabTouchable, { borderColor: 'rgba(255,255,255,0.45)' }]}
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
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radius.pill,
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
    shadowColor: '#4338CA',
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
