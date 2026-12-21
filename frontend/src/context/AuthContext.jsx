import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY, getErrorMessage } from '../services/api';
import { authService } from '../services/authService';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const { toastSuccess, toastInfo } = useToast();

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const data = await authService.getMe();
        if (active) {
          setUser(data.user);
          setToken(savedToken);
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    verifySession();

    const handleUnauthorized = () => {
      clearSession();
      toastInfo('Your session expired. Please sign in again.');
    };

    window.addEventListener('taskflow:unauthorized', handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener('taskflow:unauthorized', handleUnauthorized);
    };
  }, [clearSession, toastInfo]);

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload);
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      toastSuccess(`Welcome to TaskFlow, ${data.user.name.split(' ')[0]}!`);
      return data;
    },
    [toastSuccess]
  );

  const login = useCallback(
    async (payload) => {
      const data = await authService.login(payload);
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      toastSuccess(`Welcome back, ${data.user.name.split(' ')[0]}!`);
      return data;
    },
    [toastSuccess]
  );

  const logout = useCallback(() => {
    clearSession();
    toastInfo('You have been logged out.');
  }, [clearSession, toastInfo]);

  const updateProfile = useCallback(
    async (payload) => {
      const data = await authService.updateProfile(payload);
      setUser(data.user);
      toastSuccess('Profile updated successfully.');
      return data;
    },
    [toastSuccess]
  );

  const changePassword = useCallback(
    async (payload) => {
      const data = await authService.changePassword(payload);
      toastSuccess('Password updated successfully.');
      return data;
    },
    [toastSuccess]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      register,
      login,
      logout,
      updateProfile,
      changePassword,
      getErrorMessage,
    }),
    [user, token, loading, register, login, logout, updateProfile, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
