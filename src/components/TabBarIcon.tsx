import Svg, { Circle, Path } from 'react-native-svg';

import { geometry, stroke } from '@/src/theme/tokens';

export type TabIconName = 'rutinas' | 'ejercicios' | 'historial' | 'ajustes';

export function TabBarIcon({ name, color }: { name: TabIconName; color: string }) {
  return (
    <Svg width={geometry.tabIcon} height={geometry.tabIcon} viewBox="0 0 26 26" aria-hidden>
      {name === 'rutinas' && (
        <Path
          d="M4 7h18M4 13h18M4 19h11"
          stroke={color}
          strokeWidth={stroke.tabActive}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {name === 'ejercicios' && (
        <Path
          d="M8 7v12M18 7v12M4 10v6M22 10v6M8 13h10"
          stroke={color}
          strokeWidth={stroke.tabInactive}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {name === 'historial' && (
        <Path
          d="M5 21v-6M13 21V5M21 21V11"
          stroke={color}
          strokeWidth={stroke.tabHistory}
          strokeLinecap="round"
          fill="none"
        />
      )}
      {name === 'ajustes' && (
        <>
          <Path
            d="M4 8h6M16 8h6M4 18h10M20 18h2"
            stroke={color}
            strokeWidth={stroke.tabInactive}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={13} cy={8} r={3} fill="none" stroke={color} strokeWidth={stroke.tabInactive} />
          <Circle cx={17} cy={18} r={3} fill="none" stroke={color} strokeWidth={stroke.tabInactive} />
        </>
      )}
    </Svg>
  );
}
