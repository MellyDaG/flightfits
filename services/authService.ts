import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type {
  AuthSession,
  AuthUser,
  LoginInput,
  SignUpInput,
  SignUpResult,
} from '@/types/auth';

const GUEST_SESSION_KEY = '@flightfits/auth/guest-session';

const SIGNED_OUT_SESSION: AuthSession = {
  mode: 'signed-out',
  user: null,
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function getAuthCallbackUrl(next?: string) {
  if (Platform.OS === 'web') {
    return Linking.createURL('/auth/callback', { queryParams: next ? { next } : undefined });
  }
  const query = next ? `?next=${encodeURIComponent(next)}` : '';
  return `flightfits://auth/callback${query}`;
}

export async function signInWithProvider(provider: 'google' | 'apple'): Promise<void> {
  const redirectTo = getAuthCallbackUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw new Error(error.message);
  if (!data.url) throw new Error(`No ${provider} sign-in URL was returned.`);
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return;
  const parsed = Linking.parse(result.url);
  const code = parsed.queryParams?.code;
  if (typeof code === 'string') await exchangeAuthCode(code);
}

function toAuthUser(user: User): AuthUser {
  const metadataName = user.user_metadata?.display_name;
  const emailName = user.email?.split('@')[0] ?? 'Traveler';

  return {
    id: user.id,
    name:
      typeof metadataName === 'string' && metadataName.trim()
        ? metadataName.trim()
        : emailName,
    email: user.email ?? '',
    createdAt: user.created_at,
  };
}

export function toAuthSession(session: Session | null): AuthSession {
  if (!session?.user) {
    return SIGNED_OUT_SESSION;
  }

  return {
    mode: 'authenticated',
    user: toAuthUser(session.user),
  };
}

async function clearGuestSession() {
  await AsyncStorage.removeItem(GUEST_SESSION_KEY);
}

export async function isGuestSessionStored(): Promise<boolean> {
  return (await AsyncStorage.getItem(GUEST_SESSION_KEY)) === 'true';
}

/**
 * The database trigger included with this patch creates profiles securely.
 * This client-side update is intentionally best-effort and must never block login.
 */
export async function refreshProfileMetadata(user: User): Promise<void> {
  const displayName = toAuthUser(user).name;

  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: displayName,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id);

  if (error) {
    console.warn('Profile metadata could not be refreshed:', error.message);
  }
}

export async function getStoredSession(): Promise<AuthSession> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw new Error(error.message);
  }

  if (session) {
    await clearGuestSession();
    void refreshProfileMetadata(session.user);
    return toAuthSession(session);
  }

  if (await isGuestSessionStored()) {
    return { mode: 'guest', user: null };
  }

  return SIGNED_OUT_SESSION;
}

export async function signUp(input: SignUpInput): Promise<SignUpResult> {
  await clearGuestSession();

  const { data, error } = await supabase.auth.signUp({
    email: normalizeEmail(input.email),
    password: input.password,
    options: {
      emailRedirectTo: getAuthCallbackUrl(),
      data: {
        display_name: input.name.trim(),
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  // A SECURITY DEFINER database trigger creates the profile row.
  // Do not insert into profiles here; doing so can race the auth session and RLS.
  if (data.session?.user) {
    void refreshProfileMetadata(data.session.user);
  }

  return {
    emailConfirmationRequired: !data.session,
  };
}

export async function login(input: LoginInput): Promise<AuthSession> {
  await clearGuestSession();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizeEmail(input.email),
    password: input.password,
  });

  if (error) {
    throw new Error(error.message);
  }

  void refreshProfileMetadata(data.user);
  return toAuthSession(data.session);
}

export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizeEmail(email),
    options: {
      emailRedirectTo: getAuthCallbackUrl(),
    },
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function continueAsGuest(): Promise<AuthSession> {
  await supabase.auth.signOut();
  await AsyncStorage.setItem(GUEST_SESSION_KEY, 'true');

  return {
    mode: 'guest',
    user: null,
  };
}

export async function logout(): Promise<AuthSession> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(error.message);
  }

  await clearGuestSession();
  return SIGNED_OUT_SESSION;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(
    normalizeEmail(email),
    {
      redirectTo: getAuthCallbackUrl('/update-password'),
    },
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function exchangeAuthCode(code: string): Promise<AuthSession> {
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    throw new Error(error.message);
  }

  await clearGuestSession();
  if (data.user) {
    void refreshProfileMetadata(data.user);
  }

  return toAuthSession(data.session);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    throw new Error(error.message);
  }
}
