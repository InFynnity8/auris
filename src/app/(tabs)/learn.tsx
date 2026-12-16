import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Gradient } from '@/components/ui/gradient';
import { Icon } from '@/components/ui/primitives';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, Tones } from '@/constants/theme';
import { GUIDES } from '@/lib/learn/guides';
import { makeStyles, useColors } from '@/lib/theme';

export default function LearnScreen() {
  const C = useColors();
  const styles = useStyles();
  const router = useRouter();
  const [first, ...rest] = GUIDES;
  const ft = Tones[first.tone];
  const open = (slug: string) => router.push({ pathname: '/guide/[slug]', params: { slug } });

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Text variant="title">Learn</Text>
        <Text variant="body">Theory and training methods, with every example playable.</Text>
      </View>

      <Pressable onPress={() => open(first.slug)} testID={`guide-${first.slug}`}>
        <Gradient colors={ft.gradient} style={styles.feature}>
          <Icon name={first.icon} size={30} color={ft.ink} />
          <Text variant="overline" color={ft.inkDim}>
            Start here · {first.minutes} min
          </Text>
          <Text variant="title" color={ft.ink}>
            {first.title}
          </Text>
          <Text variant="bodyStrong" color={ft.ink}>
            {first.subtitle}
          </Text>
        </Gradient>
      </Pressable>

      <View style={styles.grid}>
        {rest.map((g) => (
          <Pressable key={g.slug} testID={`guide-${g.slug}`} onPress={() => open(g.slug)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
            <Gradient colors={Tones[g.tone].gradient} style={styles.icon}>
              <Icon name={g.icon} size={20} color={Tones[g.tone].ink} />
            </Gradient>
            <Text variant="subheading">{g.title}</Text>
            <Text variant="caption" numberOfLines={2}>
              {g.subtitle}
            </Text>
            <Text variant="caption" color={C.textDim}>
              {g.minutes} min
            </Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  feature: { borderRadius: Radius.xl, padding: Spacing.four, gap: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: { flexGrow: 1, flexBasis: '45%', backgroundColor: C.surface, borderRadius: Radius.lg, padding: Spacing.three, gap: 6, borderWidth: 1, borderColor: C.border },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
}));
