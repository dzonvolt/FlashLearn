import { useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { dataRepository, sessionExpired, ApiError } from '../dataRepository';
import { AuthContext } from './contextObjects';

export interface AuthContextType {
  user: { username: string; createdAt: string } | null;
  isFirstTime: boolean;
  checking: boolean;
  sessionError: unknown;
  refreshProfile: () => Promise<void>;
  retrySession: () => void;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  completeWelcome: () => void;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthContextType['user']>(null);
  const [isFirstTime, setFirstTime] = useState(dataRepository.isFirstTime);
  const [checking, setChecking] = useState(dataRepository.hasToken);
  const [sessionError, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const expire = () => { setUser(null); setError(null); };
    window.addEventListener(sessionExpired, expire);
    return () => window.removeEventListener(sessionExpired, expire);
  }, []);
  useEffect(() => {
    if (!dataRepository.hasToken()) { setChecking(false); return; }
    const controller = new AbortController();
    dataRepository.me(controller.signal).then(me => { if (!controller.signal.aborted) setUser({ username: me.id, createdAt: me.createdAt }); }).catch(error => {
      if (!controller.signal.aborted && !(error instanceof ApiError && error.status === 401)) setError(error);
    }).finally(() => { if (!controller.signal.aborted) setChecking(false); });
    return () => controller.abort();
  }, [attempt]);
  const completeWelcome = () => { dataRepository.completeWelcome(); setFirstTime(false); };
  const login = async (username: string, password: string) => {
    await dataRepository.login(username.trim(), password);
    const me = await dataRepository.me();
    setUser({ username: me.id, createdAt: me.createdAt }); completeWelcome();
  };
  const refreshProfile = useCallback(async () => { const me = await dataRepository.me(); setUser({ username: me.id, createdAt: me.createdAt }); }, []);
  const logout = () => { dataRepository.logout(); setUser(null); setError(null); };
  return <AuthContext.Provider value={{ user, isFirstTime, checking, sessionError, refreshProfile, retrySession: () => {
    setError(null); setChecking(true); setAttempt(n => n + 1);
  }, login, logout, completeWelcome }}>{children}</AuthContext.Provider>;
}
