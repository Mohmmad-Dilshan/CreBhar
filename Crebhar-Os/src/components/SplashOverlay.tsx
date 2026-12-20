import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Single seamless hand-off from native Android/iOS splash screen.
 * No double logo spin or heavy delay — fades out cleanly once JS lays out.
 */
export function SplashOverlay() {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [laidOut, setLaidOut] = useState(false);
  const opacity = useSharedValue(1);

  useEffect(() => {
    // Hard safety net: never block touches on any device
    const safetyTimer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
      setVisible(false);
    }, 850);
    return () => clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    if (!laidOut) return;
    if (reducedMotion) {
      const t = setTimeout(() => setVisible(false), 0);
      return () => clearTimeout(t);
    }
    opacity.set(
      withTiming(0, { duration: 240, easing: Easing.out(Easing.cubic) }, (finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })
    );
  }, [laidOut, opacity, reducedMotion]);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.root, fadeStyle]}
      onLayout={() => {
        if (!laidOut) {
          SplashScreen.hideAsync().catch(() => {});
          setLaidOut(true);
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 50,
    backgroundColor: '#141736',
  },
});
