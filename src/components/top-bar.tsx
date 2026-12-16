import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { IconButton } from './ui/primitives';
import { Text } from './ui/text';
import { makeStyles, useColors } from '@/lib/theme';

export function TopBar({ title, right, icon = 'chevron-back', onBack }: { title?: string; right?: ReactNode; icon?: string; onBack?: () => void }) {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  return (
    <View style={styles.bar}>
      <IconButton
        icon={icon}
        label="Back"
        onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace('/'))}
        bg={C.surface2}
      />
      <Text variant="subheading" numberOfLines={1} style={styles.title}>
        {title ?? ''}
      </Text>
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, textAlign: 'center' },
}));
