import { useRef, useState, type ReactNode } from 'react';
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
 * `dockedFooter` (e.g. a primary CTA) floats above the bottom edge until the
 * user scrolls to its place at the end of the content, where it docks.
 */
export function Screen({
  children,
  header,
  dockedFooter,
  scroll = true,
  contentStyle,
  bottomInset = 24,
  topInset = true,
}: {
  children: ReactNode;
  header?: ReactNode | ((scrolled: boolean) => ReactNode);
  dockedFooter?: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  bottomInset?: number;
  topInset?: boolean;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const [floating, setFloating] = useState(!!dockedFooter);
  // geometry for docking: scroll offset, viewport height, and the footer's slot in the content
  const geo = useRef({ y: 0, viewport: 0, slotBottom: Infinity });
  const updateDock = () => {
    const g = geo.current;
    const next = g.slotBottom > g.y + g.viewport + 1;
    if (next !== floating) setFloating(next);
  };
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
    const y = e.nativeEvent.contentOffset.y;
    const next = y > SCROLLED_AT;
    if (next !== scrolled) setScrolled(next);
    geo.current.y = y;
    if (dockedFooter) updateDock();
  };

  return (
    <View style={styles.root}>
      {bar}
      <ScrollView
        style={styles.root}
        contentContainerStyle={[styles.scroll, pad]}
        showsVerticalScrollIndicator={false}
        onScroll={header || dockedFooter ? onScroll : undefined}
        onLayout={(e) => {
          geo.current.viewport = e.nativeEvent.layout.height;
          if (dockedFooter) updateDock();
        }}
        scrollEventThrottle={16}
      >
        <View style={[styles.column, contentStyle]}>
          {children}
          {dockedFooter ? (
            <View
              style={{ opacity: floating ? 0 : 1 }}
              pointerEvents={floating ? 'none' : 'auto'}
              accessibilityElementsHidden={floating}
              importantForAccessibility={floating ? 'no-hide-descendants' : 'auto'}
              onLayout={(e) => {
                const { y, height } = e.nativeEvent.layout;
                // the column starts after the content's top padding; the slot's bottom edge
                // must clear the bottom padding too before it counts as fully in view
                geo.current.slotBottom = pad.paddingTop + y + height + pad.paddingBottom;
                updateDock();
              }}>
              {dockedFooter}
            </View>
          ) : null}
        </View>
      </ScrollView>
      {dockedFooter && floating ? (
        <View style={[styles.float, { paddingBottom: pad.paddingBottom }]} pointerEvents="box-none">
          <View style={styles.floatInner}>{dockedFooter}</View>
        </View>
      ) : null}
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
  float: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: Spacing.three, backgroundColor: C.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border },
  floatInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three },
  headerInner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: Spacing.three },
}));
