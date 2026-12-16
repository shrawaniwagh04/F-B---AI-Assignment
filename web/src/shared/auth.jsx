// Auth context: holds the session token and the signed-in user ({ id, role, name, app }).
// MOD-01 IAM supplies the endpoints (POST /auth/otp, /auth/signup, /auth/login,
// /auth/logout, GET /me) and the login screens (IAM-T-17) that call signIn().

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthenticatedHandler, tokenStore } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStore.get());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const clear = useCallback(() => {
    tokenStore.set(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => setUnauthenticatedHandler(clear), [clear]);

  // Load the user for a stored token.
  useEffect(() => {
    if (!token || user) return void setLoading(false);
    let live = true;
    setLoading(true);
    api
      .get('/me')
      .then((me) => live && setUser(me))
      .catch(() => live && clear())
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [token, user, clear]);

  const signIn = useCallback((sessionToken, me) => {
    tokenStore.set(sessionToken);
    setToken(sessionToken);
    setUser(me ?? null);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ending the local session matters more than the server's reply.
    }
    clear();
  }, [clear]);

  const value = useMemo(() => ({ token, user, loading, signIn, signOut }), [token, user, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
