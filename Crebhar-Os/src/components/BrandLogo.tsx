import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

interface BrandLogoProps {
  size?: number;
  variant?: 'accent' | 'light';
}

export function BrandLogo({ size = 88, variant = 'accent' }: BrandLogoProps) {
  const isLight = variant === 'light';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="crebharGlassBg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={isLight ? '#FFFFFF' : '#7B6AFF'} />
          <Stop offset="0.55" stopColor={isLight ? '#F1EEFF' : '#5B4BFF'} />
          <Stop offset="1" stopColor={isLight ? '#DFDAFF' : '#3C2DD6'} />
        </LinearGradient>
        <RadialGradient id="crebharGlassGlow" cx="22%" cy="18%" r="72%">
          <Stop
            offset="0"
            stopColor={isLight ? '#C4B5FD' : '#B4AAFF'}
            stopOpacity={isLight ? 0.5 : 0.62}
          />
          <Stop offset="1" stopColor="#5B4BFF" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="crebharGlassPlate" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={isLight ? 0.72 : 0.3} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={isLight ? 0.25 : 0.08} />
        </LinearGradient>
        <LinearGradient id="crebharGlassRim" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={isLight ? 0.95 : 0.78} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={isLight ? 0.4 : 0.2} />
        </LinearGradient>
        <LinearGradient id="crebharCheckGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFC15E" />
          <Stop offset="1" stopColor="#FF8A04" />
        </LinearGradient>
      </Defs>

      <Rect width="100" height="100" rx="24" fill="url(#crebharGlassBg)" />
      <Rect width="100" height="100" rx="24" fill="url(#crebharGlassGlow)" />
      <Rect
        x="8.5"
        y="8.5"
        width="83"
        height="83"
        rx="20"
        fill="url(#crebharGlassPlate)"
        stroke="url(#crebharGlassRim)"
        strokeWidth="1.4"
      />
      <Path
        d="M64.7 32.1a24.5 24.5 0 1 0 0 35.8"
        fill="none"
        stroke={isLight ? '#4636E8' : '#FFFFFF'}
        strokeWidth="13.4"
        strokeLinecap="round"
      />
      <Path
        d="M41.8 50.4 L48.6 57.2 L60.8 44.4"
        fill="none"
        stroke="url(#crebharCheckGrad)"
        strokeWidth="9.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
