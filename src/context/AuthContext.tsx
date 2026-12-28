import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { BackendMode, UserProfile } from '@/types';
import { backendMode, getSupabaseClient, isSupabaseConfigured } from '@/services/supabaseClient';
import {
  getSandboxCurrentUser,
  sandboxSignIn,
  sandboxSignOut,
  sandboxSignUp,
} from '@/services/sandboxStore';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  mode: BackendMode;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (fullName: string, email: string, password: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setUser(getSandboxCurrentUser());
      setLoading(false);
      return;
    }

    const client = getSupabaseClient()!;
    let active = true;

    client.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          fullName:
            (session.user.user_metadata?.full_name as string) ||
            session.user.email?.split('@')[0] ||
            'Creator',
          timezone: 'Asia/Kolkata',
          createdAt: session.user.created_at,
        });
      }
      setLoading(false);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          fullName:
            (session.user.user_metadata?.full_name as string) ||
            session.user.email?.split('@')[0] ||
            'Creator',
          timezone: 'Asia/Kolkata',
          createdAt: session.user.created_at,
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      const profile = await sandboxSignIn(email, password);
      setUser(profile);
      return profile;
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const profile: UserProfile = {
      id: data.user.id,
      email: data.user.email ?? '',
      fullName:
        (data.user.user_metadata?.full_name as string) ||
        data.user.email?.split('@')[0] ||
        'Creator',
      timezone: 'Asia/Kolkata',
      createdAt: data.user.created_at,
    };
    setUser(profile);
    return profile;
  }, []);

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    if (!isSupabaseConfigured) {
      const profile = await sandboxSignUp(fullName, email, password);
      setUser(profile);
      return profile;
    }
    const client = getSupabaseClient()!;
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw error;
    if (!data.user) throw new Error('Account creation failed. Please try again.');
    const profile: UserProfile = {
      id: data.user.id,
      email: data.user.email ?? '',
      fullName,
      timezone: 'Asia/Kolkata',
      createdAt: data.user.created_at,
    };
    setUser(profile);
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) {
      sandboxSignOut();
      setUser(null);
      return;
    }
    const client = getSupabaseClient()!;
    await client.auth.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, mode: backendMode, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
