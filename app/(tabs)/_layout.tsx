import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabBarIcon } from '@/src/components/TabBarIcon';
import type { TabIconName } from '@/src/components/TabBarIcon';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontSize, fontStyle, geometry, layout, spacing } from '@/src/theme/tokens';

const tabs: { name: string; label: string; icon: TabIconName }[] = [
  { name: 'index', label: 'Rutinas', icon: 'rutinas' },
  { name: 'ejercicios', label: 'Ejercicios', icon: 'ejercicios' },
  { name: 'historial', label: 'Historial', icon: 'historial' },
  { name: 'ajustes', label: 'Ajustes', icon: 'ajustes' },
];

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const paddingBottom = Math.max(insets.bottom, spacing[12]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.canvas },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarStyle: {
          height: geometry.tabBarContentHeight + paddingBottom,
          paddingTop: spacing[8],
          paddingBottom,
          paddingHorizontal: spacing[8],
          backgroundColor: colors.surface,
          borderTopWidth: 0,
        },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            tabBarLabel: ({ focused, color }) => (
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={layout.tabLabelMaxScale}
                style={[
                  fontStyle(fontSize.xs, focused ? 700 : 400),
                  { color, textAlign: 'center' },
                ]}
              >
                {tab.label}
              </Text>
            ),
            tabBarIcon: ({ color }) => (
              <TabBarIcon
                name={tab.icon}
                color={typeof color === 'string' ? color : colors.ink}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
