import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/primitives';
import { Font } from '@/constants/theme';
import { useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';

const TABS: { name: string; title: string; icon: string; iconActive: string }[] = [
  { name: 'index', title: 'Today', icon: 'sunny-outline', iconActive: 'sunny' },
  { name: 'train', title: 'Train', icon: 'barbell-outline', iconActive: 'barbell' },
  { name: 'pitch', title: 'Pitch Lab', icon: 'color-palette-outline', iconActive: 'color-palette' },
  { name: 'learn', title: 'Learn', icon: 'book-outline', iconActive: 'book' },
  { name: 'progress', title: 'Progress', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
];

export default function TabLayout() {
  const C = useColors();
  const onboarded = useStore((s) => s.onboarded);
  const insets = useSafeAreaInsets();
  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: C.textMute,
        tabBarLabelStyle: { fontFamily: Font.bodyMedium, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: C.bgRaised,
          borderTopColor: C.border,
          height: 68 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 10),
        },
        tabBarItemStyle: { paddingVertical: 2 },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarButtonTestID: `tab-${t.name}`,
            tabBarIcon: ({ focused, color }) => <Icon name={focused ? t.iconActive : t.icon} size={22} color={focused ? C.accent : (color as string)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
