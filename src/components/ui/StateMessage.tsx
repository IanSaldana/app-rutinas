import { Text, View } from 'react-native';

import { PressableScale } from '@/src/components/ui/PressableScale';
import { useTheme } from '@/src/theme/ThemeProvider';
import { geometry, layout, radii, spacing, typography } from '@/src/theme/tokens';

export function StateMessage({
  message,
  actionLabel,
  onAction,
  alert = false,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  alert?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View style={{ alignItems: 'center', gap: spacing[16], paddingVertical: spacing[24] }}>
      <Text
        accessibilityRole={alert ? 'alert' : 'text'}
        style={[typography.body, { color: colors.ink, textAlign: 'center', lineHeight: layout.bodyLineHeight }]}
      >
        {message}
      </Text>
      {actionLabel && onAction && (
        <PressableScale
          onPress={onAction}
          accessibilityRole="button"
          style={{
            minHeight: geometry.touchMin,
            paddingHorizontal: spacing[24],
            borderRadius: radii.pill,
            backgroundColor: colors.ink,
            justifyContent: 'center',
          }}
        >
          <Text style={[typography.bodyBold, { color: colors.surface }]}>{actionLabel}</Text>
        </PressableScale>
      )}
    </View>
  );
}
