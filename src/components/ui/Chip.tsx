import { Text, View } from 'react-native';

import { PressableScale } from '@/src/components/ui/PressableScale';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontStyle, fontSize, geometry, layout, radii, spacing } from '@/src/theme/tokens';

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      hitSlop={{ top: spacing[4], bottom: spacing[4] }}
      style={{
        minHeight: layout.chipHeight,
        minWidth: geometry.touchMin,
        paddingHorizontal: spacing[14],
        borderRadius: radii.pill,
        backgroundColor: active ? colors.ink : colors.borderSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={[fontStyle(fontSize.sm, 600), { color: active ? colors.surface : colors.ink }]}>{label}</Text>
    </PressableScale>
  );
}

export function OptionRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing[8] }}>
      <Text style={[fontStyle(fontSize.sm, 600), { color: colors.inkSoft }]}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[6] }}>
        {options.map((option) => (
          <Chip key={option} label={option} active={option === value} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
}
