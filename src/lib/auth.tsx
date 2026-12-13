// ---------------------------------------------------------------------------
// Auth backed by Supabase Auth. The profile row supplies the role (driver or
// admin). The database enforces access; this context only drives the UI.
// ---------------------------------------------------------------------------

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type Role = 'driver' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  ready: boolean;
  signUp: (email: string, password: string, name: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function loadUser(session: Session | null): Promise<AuthUser | null> {
  if (!session) return null;
  const { data } = await supabase
    .from('profiles')
    .select('full_name, role, email')
    .eq('id', session.user.id)
    .maybeSingle();
  const email = data?.email ?? session.user.email ?? '';
  const name =
    data?.full_name || (session.user.user_metadata?.full_name as string | undefined) || email;
  return {
    id: session.user.id,
    email,
    name,
    role: data?.role === 'admin' ? 'admin' : 'driver',
  };
}

function friendly(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Incorrect email or password.';
  if (/already registered|already been registered/i.test(message))
    return 'An account with that email already exists.';
  if (/password/i.test(message) && /least|short|characters/i.test(message))
    return 'Password is too short. Use at least 8 characters.';
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      const u = await loadUser(data.session);
      if (!active) return;
      setUser(u);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadUser(session).then((u) => {
        if (active) setUser(u);
      });
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, name: string): Promise<AuthResult> => {
      const normalized = email.trim().toLowerCase();
      if (!EMAIL_RE.test(normalized)) return { ok: false, error: 'Please enter a valid email address.' };
      if (password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
      if (!name.trim()) return { ok: false, error: 'Please enter your full name.' };

      const { data, error } = await supabase.auth.signUp({
        email: normalized,
        password,
        options: { data: { full_name: name.trim() } },
      });
      if (error) return { ok: false, error: friendly(error.message) };
      if (!data.session) {
        return { ok: false, error: 'Account created but could not sign in. Please sign in now.' };
      }
      setUser(await loadUser(data.session));
      return { ok: true };
    },
    [],
  );

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { ok: false, error: friendly(error.message) };
    setUser(await loadUser(data.session));
    return { ok: true };
  }, []);

  const signOut = useCallback(() => {
    void supabase.auth.signOut();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, ready, signUp, signIn, signOut }),
    [user, ready, signUp, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
