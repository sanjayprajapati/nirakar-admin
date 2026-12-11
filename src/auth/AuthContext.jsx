import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth.api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAllowedAdmin = (u) => {
    if (!u) return false;
    if (!u.role) return true; // If backend relies on cookie/middleware without returning role field
    return ['admin', 'superadmin', 'staff'].includes(String(u.role).toLowerCase());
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
    const userData = payload?.user || payload;

    if (!isAllowedAdmin(userData)) {
      throw {
        friendlyMessage: 'इस खाते को एडमिन पैनल एक्सेस करने की अनुमति नहीं है (ADMIN role आवश्यक है)।',
      };
    }

    if (token) {
      localStorage.setItem('admin_access_token', token);
    }
    setUser(userData);
    return userData;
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
