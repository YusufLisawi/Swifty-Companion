// Our small UI kit. Screens only build with these pieces, so the look stays the same everywhere.
import { ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';

import { colors, font, radius, space } from './theme';

export { colors, font, radius, space };

type TextVariant = 'hero' | 'title' | 'body' | 'label' | 'muted' | 'caption';

export function Txt({
  variant = 'body',
  style,
  numberOfLines,
  children,
}: {
  variant?: TextVariant;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  children: ReactNode;
}) {
  return (
    <Text style={[text[variant], style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

export function Card({
  title,
  right,
  style,
  children,
}: {
  title?: string;
  right?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <View style={[styles.card, style]}>
      {title !== undefined && (
        <View style={styles.cardHead}>
          <Txt variant="label">{title}</Txt>
          {right !== undefined && <Txt variant="caption">{right}</Txt>}
        </View>
      )}
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  loading = false,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        (pressed || loading) && styles.buttonPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.surface} />
      ) : (
        <Text style={styles.buttonText}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[styles.field, focused && styles.fieldFocused, props.style]}
    />
  );
}

export function Bar({ percent, height = 6 }: { percent: number; height?: number }) {
  const width = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View style={[styles.fill, { width: `${width}%`, borderRadius: height / 2 }]} />
    </View>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Txt variant="title" numberOfLines={1}>
        {value}
      </Txt>
      <Txt variant="caption">{label}</Txt>
    </View>
  );
}

export function Pill({ text: label, tone }: { text: string; tone: 'good' | 'bad' }) {
  const good = tone === 'good';
  return (
    <View style={[styles.pill, { backgroundColor: good ? colors.accentSoft : colors.dangerSoft }]}>
      <Text style={[styles.pillText, { color: good ? colors.accent : colors.danger }]}>
        {label}
      </Text>
    </View>
  );
}

export function Row({
  label,
  value,
  right,
  last = false,
}: {
  label: string;
  value?: string;
  right?: ReactNode;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowLine]}>
      {/* With a value: the label keeps its size and the value takes the rest. */}
      <Txt style={value === undefined ? styles.flex : styles.noShrink} numberOfLines={1}>
        {label}
      </Txt>
      {value !== undefined && (
        <Txt variant="muted" numberOfLines={1} style={[styles.flex, styles.right]}>
          {value}
        </Txt>
      )}
      {right}
    </View>
  );
}

export function Avatar({
  uri,
  name,
  headers,
  size = 96,
}: {
  uri: string;
  name: string;
  headers?: Record<string, string>;
  size?: number;
}) {
  // Result of the last download, remembered with the url it belongs to.
  const [loaded, setLoaded] = useState<{ uri: string; data: string | null } | null>(null);
  const [badImage, setBadImage] = useState(false);
  const box = { width: size, height: size, borderRadius: size / 2 };
  const authorization = headers?.Authorization;

  // The 42 CDN answers 403 without the token, and the Android <Image> does not send
  // custom headers. So we download the picture with fetch (which does send them)
  // and show it as a data URI.
  useEffect(() => {
    let cancelled = false;
    if (uri === '') {
      return;
    }
    (async () => {
      try {
        const response = await fetch(uri, {
          headers: authorization ? { Authorization: authorization } : {},
        });
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        const blob = await response.blob();
        const dataUri = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        if (!cancelled) {
          setLoaded({ uri, data: dataUri });
        }
      } catch (error) {
        console.log('Could not load the picture:', error);
        if (!cancelled) {
          setLoaded({ uri, data: null });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uri, authorization]);

  const current = loaded !== null && loaded.uri === uri ? loaded : null;
  const failed = badImage || (current !== null && current.data === null);
  const source = current !== null ? current.data : null;

  if (uri === '' || failed) {
    const initials = name
      .split(' ')
      .filter((part) => part.length > 0)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
    return (
      <View style={[styles.avatarEmpty, box]}>
        <Text style={[styles.avatarText, { fontSize: size / 2.8 }]}>{initials || '?'}</Text>
      </View>
    );
  }
  if (source === null) {
    return (
      <View style={[styles.avatarEmpty, box]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  return <Image style={box} source={{ uri: source }} onError={() => setBadImage(true)} />;
}

const text = StyleSheet.create({
  hero: { fontSize: font.hero, fontWeight: '800', color: colors.text, letterSpacing: -0.8 },
  title: { fontSize: font.title, fontWeight: '700', color: colors.text, letterSpacing: -0.3 },
  body: { fontSize: font.body, color: colors.text },
  label: { fontSize: font.body, fontWeight: '600', color: colors.text },
  muted: { fontSize: font.body, color: colors.muted },
  caption: { fontSize: font.small, color: colors.muted },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.md,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.sm,
  },
  button: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.text,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.75 },
  buttonText: { color: colors.surface, fontSize: font.body, fontWeight: '600' },
  field: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    fontSize: font.body,
    color: colors.text,
  },
  fieldFocused: { borderColor: colors.accent },
  track: { alignSelf: 'stretch', backgroundColor: colors.track, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.accent },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: space.lg,
    paddingHorizontal: space.md,
    alignItems: 'center',
    gap: 2,
  },
  pill: {
    minWidth: 44,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignItems: 'center',
  },
  pillText: { fontSize: font.small, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    gap: space.md,
  },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  flex: { flex: 1, minWidth: 0 },
  noShrink: { flexShrink: 0 },
  right: { textAlign: 'right' },
  avatarEmpty: {
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: colors.accent, fontWeight: '700' },
});
