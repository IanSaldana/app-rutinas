import type { ReactNode } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, geometry, layout, stroke } from '@/src/theme/tokens';

function IconBase({
  size,
  children,
}: {
  size: number;
  children: ReactNode;
}) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      {children}
    </Svg>
  );
}

export function PlusIcon({ color, size = layout.addIcon }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" aria-hidden>
      <Path
        d="M11 3v16M3 11h16"
        stroke={color}
        strokeWidth={stroke.icon}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function PlayIcon({ color }: { color: string }) {
  return (
    <Svg
      width={layout.playIconWidth}
      height={layout.playIconHeight}
      viewBox="0 0 16 18"
      aria-hidden
    >
      <Path
        d="M2 2l12 7-12 7z"
        fill={color}
        stroke={color}
        strokeWidth={stroke.play}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CheckIcon({ color }: { color: string }) {
  return (
    <Svg
      width={layout.libraryCheckIcon}
      height={layout.libraryCheckIcon}
      viewBox="0 0 14 12"
      aria-hidden
    >
      <Path
        d="M2 6l3.5 4L12 2"
        fill="none"
        stroke={color}
        strokeWidth={stroke.icon}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MinusIcon({ color }: { color: string }) {
  return (
    <IconBase size={geometry.touchMin / 2}>
      <Path d="M3 9h12" stroke={color} strokeWidth={stroke.icon} strokeLinecap="round" />
    </IconBase>
  );
}

export function PlusSmallIcon({ color }: { color: string }) {
  return (
    <IconBase size={geometry.touchMin / 2}>
      <Path
        d="M3 9h12M9 3v12"
        stroke={color}
        strokeWidth={stroke.icon}
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function DragIcon({ color }: { color: string }) {
  return (
    <IconBase size={geometry.touchMin / 2}>
      <Path
        d="M3 6h12M3 12h12"
        stroke={color}
        strokeWidth={stroke.drag}
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function ChevronLeftIcon({ color }: { color: string }) {
  return (
    <Svg width={layout.addIcon} height={layout.addIcon} viewBox="0 0 22 22" aria-hidden>
      <Path
        d="M14 4l-7 7 7 7"
        fill="none"
        stroke={color}
        strokeWidth={stroke.tabHistory}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MoreIcon({ color }: { color: string }) {
  return (
    <IconBase size={geometry.touchMin / 2}>
      <Circle cx="4" cy="9" r="1.6" fill={color} />
      <Circle cx="9" cy="9" r="1.6" fill={color} />
      <Circle cx="14" cy="9" r="1.6" fill={color} />
    </IconBase>
  );
}

export function SearchIcon({ color }: { color: string }) {
  return (
    <IconBase size={geometry.touchMin / 2}>
      <Circle cx="8" cy="8" r="5" fill="none" stroke={color} strokeWidth={stroke.drag} />
      <Path d="M12 12l4 4" stroke={color} strokeWidth={stroke.drag} strokeLinecap="round" />
    </IconBase>
  );
}

export const ICON_COLORS = {
  white: colors.surface,
  ink: colors.ink,
  muted: colors.inkMuted,
} as const;
