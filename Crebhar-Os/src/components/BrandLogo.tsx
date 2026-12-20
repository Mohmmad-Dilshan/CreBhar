import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { CrebharMascot, type MascotMood } from './CrebharMascot';

interface BrandLogoProps {
  size?: number;
  variant?: 'accent' | 'light';
  mood?: MascotMood;
}

export function BrandLogo({ size = 88, variant = 'accent', mood = 'idle' }: BrandLogoProps) {
  const isLight = variant === 'light';
  const radius = Math.round(size * 0.26);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <LinearGradient
        colors={isLight ? ['#2A2E66', '#141736'] : ['#4E46E5', '#1B1D42']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CrebharMascot size={Math.round(size * 0.88)} mood={mood} animated={false} />
      </LinearGradient>
    </View>
  );
}
