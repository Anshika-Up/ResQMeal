import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Configure Axios defaults when application mounts or token changes
  const setAuthToken = (token) => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('resqmeal_token', token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('resqmeal_token');
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('resqmeal_token');
      if (token) {
        setAuthToken(token);
        try {
          // Verify token against backend profile endpoint
          const res = await axios.get('/api/auth/me');
          setUser(res.data.user);
        } catch (error) {
          console.error('Failed to verify token:', error);
          setUser(null);
          setAuthToken(null);
        }
      }
      setLoading(false);
    };

    loadUser();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      const { token, ...userData } = res.data;
      setAuthToken(token);
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      console.error('Login error:', error);
      const errMsg = error.response?.data?.message || 'Login failed';
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/register', userData);
      const { token, ...registeredUser } = res.data;
      setAuthToken(token);
      setUser(registeredUser);
      return { success: true, user: registeredUser };
    } catch (error) {
      console.error('Registration error:', error);
      const errMsg = error.response?.data?.message || 'Registration failed';
      return { success: false, error: errMsg };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        setUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
