import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { makeStyles } from '@/lib/theme';

/** How far content must scroll before a pinned header counts as "scrolled" (shows its title + hairline). */
const SCROLLED_AT = 96;

/**
 * Page shell: safe-area padding, a centred max-width column, and an optional
 * pinned `header` that stays put while the content scrolls underneath it.
 * `header` may be a function of `scrolled` so it can reveal a compact title.
 */
export function Screen({
  children,
  header,
  scroll = true,
  contentStyle,
  bottomInset = 24,
  topInset = true,
}: {
  children: ReactNode;
  header?: ReactNode | ((scrolled: boolean) => ReactNode);
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  bottomInset?: number;
  topInset?: boolean;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const top = topInset ? insets.top : 0;

  const bar = header ? (
    <View style={[styles.header, { paddingTop: top + Spacing.two }, scrolled && styles.headerScrolled]}>
      <View style={styles.headerInner}>{typeof header === 'function' ? header(scrolled) : header}</View>
    </View>
  ) : null;

  // with a pinned header the safe-area top is already taken by the bar
  const pad = { paddingTop: header ? Spacing.two : top + Spacing.three, paddingBottom: insets.bottom + bottomInset };

  if (!scroll) {
    return (
      <View style={styles.root}>
        {bar}
        <View style={[styles.column, pad, { flex: 1 }, contentStyle]}>{children}</View>
      </View>
    );
  }

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = e.nativeEvent.contentOffset.y > SCROLLED_AT;
    if (next !== scrolled) setScrolled(next);
  };

  return (
    <View style={styles.root}>
      {bar}
      <ScrollView
        style={styles.root}
        contentContainerStyle={[styles.scroll, pad]}
        showsVerticalScrollIndicator={false}
        onScroll={header ? onScroll : undefined}
        scrollEventThrottle={32}
      >
        <View style={[styles.column, contentStyle]}>{children}</View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((C) => ({
  root: { flex: 1, backgroundColor: C.bg },
  scroll: { alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three, gap: Spacing.four },
  header: {
    backgroundColor: C.bg,
    paddingBottom: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
    zIndex: 10,
  },
  headerScrolled: { borderBottomColor: C.borderStrong },
  headerInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three },
}));
