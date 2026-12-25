import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAllowedAdmin = (u) => {
    return !!u && Array.isArray(u.role) && u.role.includes('ADMIN') && u.verified === true && u.userStatus === 'ACTIVE';
  };

  const loadUser = async () => {
    const token = localStorage.getItem('admin_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.getMe();
      const userData = res.data?.data || res.data?.user || res.data;
      if (isAllowedAdmin(userData)) {
        setUser(userData);
      } else {
        localStorage.removeItem('admin_access_token');
        setUser(null);
      }
    } catch {
      localStorage.removeItem('admin_access_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const payload = res.data?.data || res.data;
    const token = payload?.token || payload?.accessToken || res.data?.token;
    if (!token) throw {friendlyMessage: 'Missing access token'};
    localStorage.setItem('admin_access_token', token);
    try {
      const session = await authApi.getMe();
      const userData = session.data?.user;
      if (!isAllowedAdmin(userData)) throw {friendlyMessage: 'Active verified ADMIN required'};
      setUser(userData);
      return userData;
    } catch (error) {
      localStorage.removeItem('admin_access_token');
      setUser(null);
      throw error;
    }
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('admin_access_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
