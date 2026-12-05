import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionStorage.getItem('khalil_api_token')));

  const clearAuth = useCallback(() => {
    sessionStorage.removeItem('khalil_api_token');
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const unauthenticated = () => clearAuth();
    window.addEventListener('khalil:unauthenticated', unauthenticated);

    if (sessionStorage.getItem('khalil_api_token')) {
      api.get('/auth/me')
        .then(({ data }) => setUser(data.user))
        .catch(clearAuth)
        .finally(() => setLoading(false));
    }

    return () => window.removeEventListener('khalil:unauthenticated', unauthenticated);
  }, [clearAuth]);

  const setToken = useCallback((token, authenticatedUser) => {
    sessionStorage.setItem('khalil_api_token', token);
    setUser(authenticatedUser);
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    setToken(data.token, data.user);
    window.dispatchEvent(new Event('khalil:cart-refresh'));
    return data;
  }, [setToken]);

  const loginWithToken = useCallback((data) => {
    setToken(data.token, data.user);
    window.dispatchEvent(new Event('khalil:cart-refresh'));
  }, [setToken]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearAuth();
      window.dispatchEvent(new Event('khalil:cart-refresh'));
    }
  }, [clearAuth]);

  const value = useMemo(() => ({ user, loading, login, loginWithToken, logout }), [user, loading, login, loginWithToken, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
