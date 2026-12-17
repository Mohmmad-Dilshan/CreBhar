import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface BrandLogoProps {
  size?: number;
  variant?: 'accent' | 'light';
}

export function BrandLogo({ size = 88, variant = 'accent' }: BrandLogoProps) {
  const isLight = variant === 'light';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="crebharLogoGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={isLight ? '#FFFFFF' : '#7B6CFF'} />
          <Stop offset="1" stopColor={isLight ? '#E4E0FF' : '#4636E8'} />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" rx="26" fill="url(#crebharLogoGrad)" />
      <Path
        d="M70 34a26 26 0 1 0 0 32"
        fill="none"
        stroke={isLight ? '#4636E8' : '#FFFFFF'}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <Path
        d="M41 51l7 7 13-14"
        fill="none"
        stroke="#FF9F1C"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
