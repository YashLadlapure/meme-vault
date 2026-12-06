import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler } from '../lib/api';
import type { User } from '../types';
import { useToast } from './ToastContext';

interface AuthState {
  user: User | null;
  // 'loading' until the first /auth/me answer, so protected pages don't flash a redirect
  status: 'loading' | 'ready';
  isAuthenticated: boolean;
  signIn: (user: User) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthState['status']>('loading');

  useEffect(() => {
    // earlier versions kept the session token in localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    const ctrl = new AbortController();
    api.auth
      .me(ctrl.signal)
      .then((res) => setUser(res.user))
      .catch(() => setUser(null))
      .finally(() => {
        if (!ctrl.signal.aborted) setStatus('ready');
      });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser((current) => {
        if (current) toast.info('Your session ended. Sign in again to continue.');
        return null;
      });
    });
  }, [toast]);

  const signIn = useCallback((next: User) => setUser(next), []);

  const signOut = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, status, isAuthenticated: user !== null, signIn, signOut }),
    [user, status, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
