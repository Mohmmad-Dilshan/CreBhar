import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '@/core/theme';

import { BrandLogo } from './BrandLogo';

export function SplashOverlay() {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [laidOut, setLaidOut] = useState(false);

  const logoScale = useSharedValue(reducedMotion ? 1 : 0.45);
  const logoRotate = useSharedValue(reducedMotion ? 0 : -18);
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);

  useEffect(() => {
    // Hard safety net: never leave the splash overlay blocking touches on any device
    const safetyTimer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
      setVisible(false);
    }, 1900);
    return () => clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    if (!laidOut) return;

    if (reducedMotion) {
      const timer = setTimeout(() => setVisible(false), 320);
      return () => clearTimeout(timer);
    }

    logoScale.set(withSpring(1, { damping: 12, stiffness: 150 }));
    logoRotate.set(withSpring(0, { damping: 14, stiffness: 140 }));

    const dismissDelay = 900;
    overlayOpacity.set(
      withDelay(
        dismissDelay,
        withTiming(0, { duration: 400, easing: Easing.out(Easing.cubic) }, (finished) => {
          'worklet';
          if (finished) {
            scheduleOnRN(setVisible, false);
          }
        })
      )
    );
    overlayScale.set(
      withDelay(dismissDelay, withTiming(1.12, { duration: 400, easing: Easing.out(Easing.cubic) }))
    );
  }, [laidOut, logoRotate, logoScale, overlayOpacity, overlayScale, reducedMotion]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.get(),
    transform: [{ scale: overlayScale.get() }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.get() }, { rotate: `${logoRotate.get()}deg` }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="auto"
      style={[StyleSheet.absoluteFill, styles.root, containerStyle]}
      onLayout={() => {
        if (!laidOut) {
          SplashScreen.hideAsync().catch(() => {});
          setLaidOut(true);
        }
      }}
    >
      <LinearGradient
        colors={[colors.accentGradientStart, colors.accentGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.center}>
        <Animated.View style={logoStyle}>
          <BrandLogo size={112} variant="light" />
        </Animated.View>
        <Animated.Text
          entering={reducedMotion ? undefined : FadeInUp.delay(220).duration(380)}
          style={[styles.brandName, { color: colors.onAccent }]}
        >
          Crebhar
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 16,
  },
  brandName: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
});
