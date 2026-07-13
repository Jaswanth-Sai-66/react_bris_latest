import React, { createContext, useContext, useState, useEffect } from 'react';
import { App } from 'antd';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { message } = App.useApp();

  // Check if user is logged in on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        // Set default auth header
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      } catch (error) {
        console.error('[AuthContext] Error parsing user from localStorage:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
      }
    }
    setLoading(false);
  }, []);

  // Login function (supports email or username)
  const login = async (login, password) => {
    try {
      const response = await api.post('/auth/login', { login, password });
      
      // Backend returns: { success: true, message: '...', data: { token, user, refreshToken } }
      // So we need to extract from response.data.data
      const { token, user, refreshToken } = response.data.data;
      
      if (!token) {
        console.error('[AuthContext] Token is missing from response!');
        message.error('Token not received from server');
        return false;
      }
      
      // Store token and user in localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('refreshToken', refreshToken || '');
      
      // Set default auth header for all future requests
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      setUser(user);
      message.success('Login successful!');
      return true;
    } catch (error) {
      console.error('[AuthContext] Login error:', error);
      console.error('[AuthContext] Error response:', error.response?.data);
      
      // Show user-friendly error message
      if (error.response?.status === 401) {
        message.error('Invalid credentials. Please check your username and password.');
      } else {
        const errorMessage = error.response?.data?.error?.message || error.response?.data?.message || 'Login failed';
        message.error(errorMessage);
      }
      return false;
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      message.success('Registration successful! Please login.');
      return true;
    } catch (error) {
      const errorMessage = error.response?.data?.error?.message || error.response?.data?.message || 'Registration failed';
      message.error(errorMessage);
      return false;
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('refreshToken');
    delete api.defaults.headers.common['Authorization'];
    setUser(null);
    message.info('Logged out successfully');
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;