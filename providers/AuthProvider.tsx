import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { supabase } from '@/lib/supabase';
import {
  continueAsGuest as continueAsGuestService,
  exchangeAuthCode,
  getStoredSession,
  isGuestSessionStored,
  login as loginService,
  logout as logoutService,
  requestPasswordReset,
  resendConfirmation,
  signUp as signUpService,
  toAuthSession,
  updatePassword as updatePasswordService,
  signInWithProvider as signInWithProviderService,
} from '@/services/authService';
import { migrateGuestDataToCloud } from '@/services/cloudSyncService';
import type {
  AuthSession,
  LoginInput,
  SignUpInput,
  SignUpResult,
} from '@/types/auth';

interface AuthContextValue extends AuthSession {
  loading: boolean;
  isGuest: boolean;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  continueAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resendConfirmation: (email: string) => Promise<void>;
  completeAuthCallback: (code: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signInWithProvider: (provider: 'google' | 'apple') => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const INITIAL_SESSION: AuthSession = {
  mode: 'signed-out',
  user: null,
};

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession>(INITIAL_SESSION);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getStoredSession()
      .then((storedSession) => {
        if (active) {
          setSession(storedSession);
        }
      })
      .catch(() => {
        if (active) {
          setSession(INITIAL_SESSION);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void (async () => {
        if (!active) {
          return;
        }

        if (nextSession?.user) {
          setSession(toAuthSession(nextSession));
          void migrateGuestDataToCloud();
          setLoading(false);
          return;
        }

        const guest = await isGuestSessionStored();
        if (active) {
          setSession(guest ? { mode: 'guest', user: null } : INITIAL_SESSION);
          setLoading(false);
        }
      })();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    setSession(await loginService(input));
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    return signUpService(input);
  }, []);

  const continueAsGuest = useCallback(async () => {
    setSession(await continueAsGuestService());
  }, []);

  const logout = useCallback(async () => {
    setSession(await logoutService());
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    await requestPasswordReset(email);
  }, []);

  const resend = useCallback(async (email: string) => {
    await resendConfirmation(email);
  }, []);

  const completeAuthCallback = useCallback(async (code: string) => {
    setSession(await exchangeAuthCode(code));
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    await updatePasswordService(password);
  }, []);

  const signInWithProvider = useCallback(async (provider: 'google' | 'apple') => {
    await signInWithProviderService(provider);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...session,
      loading,
      isGuest: session.mode === 'guest',
      isAuthenticated: session.mode === 'authenticated',
      login,
      signUp,
      continueAsGuest,
      logout,
      forgotPassword,
      resendConfirmation: resend,
      completeAuthCallback,
      updatePassword,
      signInWithProvider,
    }),
    [
      session,
      loading,
      login,
      signUp,
      continueAsGuest,
      logout,
      forgotPassword,
      resend,
      completeAuthCallback,
      updatePassword,
      signInWithProvider,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
