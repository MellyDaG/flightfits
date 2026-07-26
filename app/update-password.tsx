import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton } from '@/components/buttons/PrimaryButton';
import { AppTextInput } from '@/components/inputs/AppTextInput';
import { Colors } from '@/constants/colors';
import { Spacing } from '@/constants/spacing';
import { useAuth } from '@/hooks/useAuth';

export default function UpdatePasswordScreen() {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleUpdatePassword() {
    if (password.length < 8) {
      Alert.alert('Use a stronger password', 'Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmation) {
      Alert.alert('Passwords do not match', 'Enter the same password twice.');
      return;
    }

    try {
      setLoading(true);
      await updatePassword(password);
      Alert.alert('Password updated', 'Your new password is ready to use.', [
        { text: 'Continue', onPress: () => router.replace('/(tabs)') },
      ]);
    } catch (error) {
      Alert.alert(
        'Unable to update password',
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
        <Text style={styles.title}>Create a new password</Text>
        <Text style={styles.subtitle}>
          Choose a password you have not used for this account before.
        </Text>

        <View style={styles.form}>
          <AppTextInput
            label="New password"
            value={password}
            onChangeText={setPassword}
            placeholder="At least 8 characters"
            secureTextEntry
          />
          <AppTextInput
            label="Confirm password"
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder="Enter it again"
            secureTextEntry
          />
          <PrimaryButton
            label={loading ? 'Updating…' : 'Update password'}
            onPress={loading ? () => undefined : handleUpdatePassword}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.background,
  },
  title: { color: Colors.text, fontSize: 32, fontWeight: '800' },
  subtitle: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
    color: Colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
  },
  form: { gap: Spacing.md },
});
