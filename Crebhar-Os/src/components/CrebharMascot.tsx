import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type MascotMood = 'idle' | 'happy' | 'thinking' | 'sleepy' | 'alert';

interface CrebharMascotProps {
  size?: number;
  mood?: MascotMood;
  animated?: boolean;
}

/**
 * Original minimal glowing companion spirit for Crebhar OS.
 * Supports 5 friendly moods and respects OS Reduce Motion.
 */
export function CrebharMascot({ size = 56, mood = 'idle', animated = true }: CrebharMascotProps) {
  const reducedMotion = useReducedMotion();
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (!animated || reducedMotion) {
      floatY.set(0);
      return;
    }
    floatY.set(
      withRepeat(
        withSequence(
          withTiming(-3.5, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
  }, [animated, floatY, reducedMotion]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.get() }],
  }));

  const sparkColor =
    mood === 'alert'
      ? '#FF6B6B'
      : mood === 'happy'
        ? '#FFD166'
        : mood === 'sleepy'
          ? '#94A3B8'
          : '#FFC857';

  return (
    <Animated.View style={[{ width: size, height: size }, animStyle]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="cbMascotShell" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#F8FAFF" />
            <Stop offset="0.55" stopColor="#DDD9FF" />
            <Stop offset="1" stopColor="#9C95FF" />
          </LinearGradient>
          <LinearGradient id="cbMascotVisor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1E224A" />
            <Stop offset="1" stopColor="#0E1028" />
          </LinearGradient>
          <LinearGradient id="cbMascotEye" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#C4F6FF" />
            <Stop offset="1" stopColor="#60DCFF" />
          </LinearGradient>
        </Defs>

        {/* Floating golden spark */}
        <Path
          d="M50 10 C50 16 53 19 59 19 C53 19 50 22 50 28 C50 22 47 19 41 19 C47 19 50 16 50 10 Z"
          fill={sparkColor}
        />

        {/* Soft rounded nubs */}
        <Circle cx="34" cy="34" r="9.5" fill="url(#cbMascotShell)" />
        <Circle cx="66" cy="34" r="9.5" fill="url(#cbMascotShell)" />

        {/* Friendly pebble head/body */}
        <Rect x="20" y="29" width="60" height="52" rx="23" fill="url(#cbMascotShell)" />

        {/* Dark glass visor */}
        <Rect x="28.5" y="41" width="43" height="28" rx="12" fill="url(#cbMascotVisor)" />

        {/* Subtle cheeks */}
        <Ellipse cx="34.5" cy="60.5" rx="3.4" ry="2.1" fill="#FF8AB2" opacity={0.42} />
        <Ellipse cx="65.5" cy="60.5" rx="3.4" ry="2.1" fill="#FF8AB2" opacity={0.42} />

        {/* Mood-reactive eyes */}
        {mood === 'happy' ? (
          <>
            <Path
              d="M36.5 56 Q41.5 49.5 46.5 56"
              fill="none"
              stroke="url(#cbMascotEye)"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <Path
              d="M53.5 56 Q58.5 49.5 63.5 56"
              fill="none"
              stroke="url(#cbMascotEye)"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
          </>
        ) : mood === 'sleepy' ? (
          <>
            <Path
              d="M37 55.5 Q41.5 58 46 55.5"
              fill="none"
              stroke="#9CE5FF"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <Path
              d="M54 55.5 Q58.5 58 63 55.5"
              fill="none"
              stroke="#9CE5FF"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
          </>
        ) : mood === 'thinking' ? (
          <>
            <Rect x="38" y="49.5" width="7" height="10" rx="3.5" fill="url(#cbMascotEye)" />
            <Rect x="55" y="52.5" width="7" height="5.5" rx="2.75" fill="url(#cbMascotEye)" />
            <Circle cx="40.2" cy="51.8" r="1.4" fill="#FFFFFF" />
          </>
        ) : mood === 'alert' ? (
          <>
            <Circle cx="41.5" cy="54.5" r="5" fill="#FFD166" />
            <Circle cx="58.5" cy="54.5" r="5" fill="#FFD166" />
            <Circle cx="40" cy="52.8" r="1.6" fill="#FFFFFF" />
            <Circle cx="57" cy="52.8" r="1.6" fill="#FFFFFF" />
          </>
        ) : (
          <>
            <Rect x="38" y="49" width="7" height="11" rx="3.5" fill="url(#cbMascotEye)" />
            <Rect x="55" y="49" width="7" height="11" rx="3.5" fill="url(#cbMascotEye)" />
            <Circle cx="40.3" cy="51.7" r="1.5" fill="#FFFFFF" />
            <Circle cx="57.3" cy="51.7" r="1.5" fill="#FFFFFF" />
          </>
        )}
      </Svg>
    </Animated.View>
  );
}
