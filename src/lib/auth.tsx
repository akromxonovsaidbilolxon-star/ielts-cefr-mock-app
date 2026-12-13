// ---------------------------------------------------------------------------
// Local auth provider. Creates accounts in localStorage, stores a salted
// SHA-256 of the password, and keeps the current session in localStorage so a
// driver stays signed in across reloads.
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
import {
  addAccount,
  findAccountByEmail,
  getAccountById,
  getApplication,
  getSessionUserId,
  saveApplication,
  setSessionUserId,
} from './db';
import { sha256, uid } from './format';
import { emptyApplication, type Account } from './types';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = getSessionUserId();
    if (id) {
      const account = getAccountById(id);
      if (account) {
        setUser({ id: account.id, email: account.email, name: account.name });
      } else {
        setSessionUserId(null);
      }
    }
    setReady(true);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, name: string): Promise<AuthResult> => {
      const normalized = email.trim().toLowerCase();
      if (!EMAIL_RE.test(normalized)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (password.length < 8) {
        return { ok: false, error: 'Password must be at least 8 characters.' };
      }
      if (!name.trim()) {
        return { ok: false, error: 'Please enter your full name.' };
      }
      if (findAccountByEmail(normalized)) {
        return { ok: false, error: 'An account with that email already exists.' };
      }
      const account: Account = {
        id: uid(),
        email: normalized,
        name: name.trim(),
        passwordHash: await sha256(password),
        createdAt: new Date().toISOString(),
      };
      addAccount(account);
      // Provision an empty onboarding application for the new driver.
      saveApplication(emptyApplication(account.id));
      setSessionUserId(account.id);
      setUser({ id: account.id, email: account.email, name: account.name });
      return { ok: true };
    },
    [],
  );

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const normalized = email.trim().toLowerCase();
    const account = findAccountByEmail(normalized);
    if (!account) {
      return { ok: false, error: 'No account found with that email.' };
    }
    const hash = await sha256(password);
    if (hash !== account.passwordHash) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    // Make sure an application record exists.
    getApplication(account.id);
    setSessionUserId(account.id);
    setUser({ id: account.id, email: account.email, name: account.name });
    return { ok: true };
  }, []);

  const signOut = useCallback(() => {
    setSessionUserId(null);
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
