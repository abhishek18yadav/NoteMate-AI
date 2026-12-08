// Holds the signed-in user. The session is restored on refresh via GET /auth/me.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import useSWR, { mutate as globalMutate } from 'swr';
import api, { fetcher, TOKEN_KEY, UNAUTHORIZED_EVENT } from '../services/api.js';

const AuthContext = createContext(null);

const clearCache = () => globalMutate(() => true, undefined, { revalidate: false });

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const { data, isLoading, mutate } = useSWR(token ? ['/auth/me', token] : null, ([url]) => fetcher(url), {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  // The API interceptor fires this when a token is rejected.
  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      clearCache();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const startSession = useCallback(
    async ({ token: newToken, user }) => {
      await clearCache();
      localStorage.setItem(TOKEN_KEY, newToken);
      setToken(newToken);
      mutate({ user }, { revalidate: false });
    },
    [mutate],
  );

  const signin = useCallback(
    async (credentials) => startSession((await api.post('/auth/signin', credentials)).data),
    [startSession],
  );

  const signup = useCallback(
    async (details) => startSession((await api.post('/auth/signup', details)).data),
    [startSession],
  );

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    clearCache();
  }, []);

  const value = useMemo(
    () => ({
      user: token ? (data?.user ?? null) : null,
      loading: Boolean(token) && isLoading,
      signin,
      signup,
      logout,
    }),
    [token, data, isLoading, signin, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
