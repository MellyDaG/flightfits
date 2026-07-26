import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { AppTextInput } from '@/components/inputs/AppTextInput';
import { Colors } from '@/constants/colors';
import { Spacing } from '@/constants/spacing';
import { useAuth } from '@/hooks/useAuth';
import { isValidEmail } from '@/utils/validation';

export default function LoginScreen() {
  const { login, signInWithProvider } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!isValidEmail(email)) {
      Alert.alert('Check your email', 'Enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Check your password', 'Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      await login({ email, password });
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert(
        'Unable to log in',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>
          Log in to access your FlightFits account and cloud data.
        </Text>

        <View style={styles.form}>
          <AppTextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <AppTextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            secureTextEntry
          />

          <Pressable onPress={() => router.push('/forgot-password' as never)}>
            <Text style={styles.forgot}>Forgot password?</Text>
          </Pressable>

          <PrimaryButton
            label={loading ? 'Logging in…' : 'Log in'}
            onPress={loading ? () => undefined : handleLogin}
          />
        </View>

        <View style={styles.socialSection}>
          <Text style={styles.orText}>or continue with</Text>
          <View style={styles.socialRow}>
            <Pressable style={styles.socialButton} onPress={() => signInWithProvider('google').catch((error) => Alert.alert('Google sign-in unavailable', error instanceof Error ? error.message : 'Enable Google in Supabase Authentication → Providers.'))}>
              <Text style={styles.socialButtonText}>Google</Text>
            </Pressable>
            <Pressable style={styles.socialButton} onPress={() => signInWithProvider('apple').catch((error) => Alert.alert('Apple sign-in unavailable', error instanceof Error ? error.message : 'Enable Apple in Supabase Authentication → Providers.'))}>
              <Text style={styles.socialButtonText}>Apple</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.link} onPress={() => router.push('/signup')}>
          New to FlightFits? Create an account
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  title: { color: Colors.text, fontSize: 32, fontWeight: '800' },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  form: { gap: Spacing.md },
  forgot: {
    color: Colors.primary,
    fontWeight: '700',
    textAlign: 'right',
  },
  socialSection: { marginTop: Spacing.lg },
  orText: { color: Colors.textMuted, textAlign: 'center', marginBottom: Spacing.sm },
  socialRow: { flexDirection: 'row', gap: Spacing.sm },
  socialButton: { flex: 1, borderWidth: 1, borderColor: '#E5DCD7', borderRadius: 14, paddingVertical: 13, alignItems: 'center', backgroundColor: '#FFFFFF' },
  socialButtonText: { color: Colors.text, fontWeight: '700' },
  link: {
    color: Colors.primary,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
});
