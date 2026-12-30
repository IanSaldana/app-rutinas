import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, Text, View } from 'react-native';

import { MinusIcon, PlusSmallIcon } from '@/src/components/ui/Icons';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  fontStyle,
  fontSize,
  geometry,
  layout,
  spacing,
  tabular,
} from '@/src/theme/tokens';

export function StepperRow({
  label,
  displayValue,
  onDecrease,
  onIncrease,
}: {
  label: string;
  displayValue: string;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  const { colors } = useTheme();
  const previous = useRef(displayValue);

  useEffect(() => {
    if (previous.current === displayValue) return;
    previous.current = displayValue;
    AccessibilityInfo.announceForAccessibility(`${label}: ${displayValue}`);
  }, [displayValue, label]);

  return (
    <View
      style={{
        minHeight: layout.editorStepperHeight,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Text style={[fontStyle(fontSize.base, 600), { flex: 1, color: colors.ink }]}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          onPress={onDecrease}
          accessibilityRole="button"
          accessibilityLabel={`Menos ${label.toLowerCase()}`}
          hitSlop={spacing[4]}
          style={{
            width: geometry.touchMin,
            height: geometry.touchMin,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MinusIcon color={colors.ink} />
        </Pressable>
        <Text
          style={[
            fontStyle(fontSize.xl, 700),
            tabular,
            { width: layout.editorStepperValueWidth, textAlign: 'center', color: colors.ink },
          ]}
        >
          {displayValue}
        </Text>
        <Pressable
          onPress={onIncrease}
          accessibilityRole="button"
          accessibilityLabel={`Más ${label.toLowerCase()}`}
          hitSlop={spacing[4]}
          style={{
            width: geometry.touchMin,
            height: geometry.touchMin,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <PlusSmallIcon color={colors.ink} />
        </Pressable>
      </View>
    </View>
  );
}
