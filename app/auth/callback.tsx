import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { Spacing } from '@/constants/spacing';
import { useAuth } from '@/hooks/useAuth';

export default function AuthCallbackScreen() {
  const { code, next, error, error_description: errorDescription } =
    useLocalSearchParams<{
      code?: string;
      next?: string;
      error?: string;
      error_description?: string;
    }>();
  const { completeAuthCallback } = useAuth();
  const handled = useRef(false);
  const [message, setMessage] = useState('Finishing authentication…');

  useEffect(() => {
    if (handled.current) {
      return;
    }
    handled.current = true;

    if (error || errorDescription) {
      setMessage(errorDescription ?? error ?? 'The authentication link is invalid.');
      return;
    }

    if (!code) {
      setMessage('This authentication link is missing its confirmation code.');
      return;
    }

    void completeAuthCallback(code)
      .then(() => {
        const destination =
          typeof next === 'string' && next.startsWith('/')
            ? next
            : '/(tabs)';
        router.replace(destination as never);
      })
      .catch((callbackError: unknown) => {
        setMessage(
          callbackError instanceof Error
            ? callbackError.message
            : 'Unable to finish authentication.',
        );
      });
  }, [code, next, error, errorDescription, completeAuthCallback]);

  const isWorking = message === 'Finishing authentication…';

  return (
    <View style={styles.container}>
      {isWorking ? <ActivityIndicator size="large" color={Colors.primary} /> : null}
      <Text style={styles.title}>{isWorking ? 'Almost there' : 'Link problem'}</Text>
      <Text style={styles.message}>{message}</Text>
      {!isWorking ? (
        <Text style={styles.link} onPress={() => router.replace('/login')}>
          Return to login
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: Colors.background,
  },
  title: {
    marginTop: Spacing.lg,
    color: Colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  message: {
    marginTop: Spacing.sm,
    color: Colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  link: {
    marginTop: Spacing.xl,
    color: Colors.primary,
    fontWeight: '700',
  },
});