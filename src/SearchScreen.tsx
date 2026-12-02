import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ApiError, ApiService } from './api';
import { RootStackParamList } from './navigation';
import { Button, colors, Field, font, radius, space, Txt } from './ui';

type Props = NativeStackScreenProps<RootStackParamList, 'Search'> & {
  api: ApiService;
};

// View 1: type a login, we load the user, then open the Profile screen.

// A 42 login only uses lowercase letters, digits, "-" and "_".
// Checking it first avoids sending a bad URL to the API.
export function isValidLogin(login: string): boolean {
  const allowed = 'abcdefghijklmnopqrstuvwxyz0123456789-_';
  if (login.length === 0) {
    return false;
  }
  for (let i = 0; i < login.length; i++) {
    if (!allowed.includes(login[i])) {
      return false;
    }
  }
  return true;
}

export default function SearchScreen({ navigation, api }: Props) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Runs on the Search button or the keyboard "search" key.
  async function search() {
    if (loading) {
      return;
    }
    const login = text.trim().toLowerCase();

    if (login === '') {
      setError('Please type a login.');
      return;
    }
    if (!isValidLogin(login)) {
      setError('A login only has letters, digits, "-" and "_".');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const user = await api.getUser(login);
      setLoading(false);
      navigation.navigate('Profile', { user: user });
    } catch (e) {
      setLoading(false);
      if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.center}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          <View style={styles.badge}>
            <Txt style={styles.badgeText}>42</Txt>
          </View>
          <Txt variant="hero">Swifty Companion</Txt>
          <Txt variant="muted" style={styles.subtitle}>
            Look up any 42 student by login.
          </Txt>

          <Field
            value={text}
            onChangeText={(value) => {
              setText(value);
              setError('');
            }}
            placeholder="Login, e.g. norminet"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            returnKeyType="search"
            onSubmitEditing={search}
          />
          <View style={styles.gap} />
          <Button title="Search" onPress={search} loading={loading} />

          {error !== '' && (
            <Txt variant="caption" style={styles.error}>
              {error}
            </Txt>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flexGrow: 1, justifyContent: 'center', padding: space.xl },
  form: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  badge: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.text,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: space.xl,
  },
  badgeText: { color: colors.surface, fontSize: font.title, fontWeight: '800' },
  subtitle: { marginTop: space.xs, marginBottom: space.xxl },
  gap: { height: space.md },
  error: { color: colors.danger, marginTop: space.md, textAlign: 'center' },
});
