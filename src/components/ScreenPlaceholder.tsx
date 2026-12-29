import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontStyle, fontSize, spacing, typography } from '@/src/theme/tokens';

export function ScreenPlaceholder({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  const { colors } = useTheme();

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      edges={['top']}
    >
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing[20], paddingTop: spacing[24] }}>
        <Text style={[typography.title, { color: colors.ink }]}>{title}</Text>
        <View
          style={{
            marginTop: spacing[20],
            borderRadius: 24,
            backgroundColor: colors.surface,
            padding: spacing[20],
          }}
        >
          <Text style={[fontStyle(fontSize.base, 600), { color: colors.ink }]}>
            {subtitle}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
