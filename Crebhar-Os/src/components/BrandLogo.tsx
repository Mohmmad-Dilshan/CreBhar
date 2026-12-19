import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

interface BrandLogoProps {
  size?: number;
  variant?: 'accent' | 'light';
}

export function BrandLogo({ size = 88, variant = 'accent' }: BrandLogoProps) {
  const isLight = variant === 'light';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="crebharBgGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={isLight ? '#FFFFFF' : '#1E1B4B'} />
          <Stop offset="1" stopColor={isLight ? '#ECEEFF' : '#0B0C1C'} />
        </LinearGradient>
        <RadialGradient id="crebharGlow" cx="28%" cy="24%" r="72%">
          <Stop
            offset="0"
            stopColor={isLight ? '#C7D2FE' : '#6366F1'}
            stopOpacity={isLight ? 0.45 : 0.72}
          />
          <Stop offset="1" stopColor="#0B0C1C" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100" height="100" rx="24" fill="url(#crebharBgGrad)" />
      <Rect width="100" height="100" rx="24" fill="url(#crebharGlow)" />
      <Path
        d="M68.9 32.9a25.5 25.5 0 1 0 0 34.2"
        fill="none"
        stroke={isLight ? '#312E81' : '#F5F7FF'}
        strokeWidth="9.2"
        strokeLinecap="round"
      />
      <Path
        d="M50.5 37.8C50.5 45.2 55.3 50 62.7 50C55.3 50 50.5 54.8 50.5 62.2C50.5 54.8 45.7 50 38.3 50C45.7 50 50.5 45.2 50.5 37.8Z"
        fill={isLight ? '#4F46E5' : '#9CE5FF'}
      />
      <Circle cx="75.5" cy="50" r="4.8" fill="#FFB347" />
    </Svg>
  );
}
