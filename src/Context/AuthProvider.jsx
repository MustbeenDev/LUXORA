import { useCallback, useEffect, useMemo, useState } from 'react';
import { setSignedOutHandler } from '../services/api';
import * as authService from '../services/authService';
import { getStartupData, waitForSession } from '../services/startup';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
  // Who is signed in was asked before the site opened (src/services/startup.js; the login cookie is sent automatically).
  const [user, setUser] = useState(() => getStartupData().user);

  // If the server was too slow to answer then, the site opened as a guest; sign the user in when the answer arrives.
  useEffect(() => {
    if (getStartupData().sessionKnown) return undefined;
    let active = true;
    waitForSession().then((sessionUser) => {
      if (active && sessionUser) setUser((current) => current ?? sessionUser);
    });
    return () => {
      active = false;
    };
  }, []);

  // The server ended the login (password changed elsewhere, account removed…).
  useEffect(() => {
    setSignedOutHandler(() => setUser(null));
  }, []);

  const register = useCallback(async (details) => {
    const nextUser = await authService.register(details);
    setUser(nextUser);
    return nextUser;
  }, []);

  const login = useCallback(async (credentials) => {
    const nextUser = await authService.login(credentials);
    setUser(nextUser);
    return nextUser;
  }, []);

  const adminLogin = useCallback(async (credentials) => {
    const nextUser = await authService.adminLogin(credentials);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (changes) => {
    const nextUser = await authService.updateProfile(changes);
    setUser(nextUser);
    return nextUser;
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const nextUser = await authService.changePassword(currentPassword, newPassword);
    setUser(nextUser);
    return nextUser;
  }, []);

  /** The new password from the emailed reset link; signs the user in. */
  const resetPassword = useCallback(async (token, password) => {
    const nextUser = await authService.resetPassword(token, password);
    setUser(nextUser);
    return nextUser;
  }, []);

  const saveAddresses = useCallback(async (addresses) => {
    const nextUser = await authService.saveAddresses(addresses);
    setUser(nextUser);
    return nextUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoggedIn: Boolean(user),
      isAdmin: user?.role === 'admin',
      register,
      login,
      adminLogin,
      logout,
      requestPasswordReset: authService.requestPasswordReset,
      resetPassword,
      updateProfile,
      changePassword,
      saveAddresses,
    }),
    [user, register, login, adminLogin, logout, resetPassword, updateProfile, changePassword, saveAddresses],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}