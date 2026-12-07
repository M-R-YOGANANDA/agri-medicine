import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../../services/api';

export type UserRole = 'farmer' | 'laboratory' | 'admin' | 'staff' | 'shopkeeper';

export interface User {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  role: UserRole;
  account_status: string;
  verification_status?: string;
  assigned_shop_id?: string;
  assigned_laboratory_id?: string;
}

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (role: UserRole, credentials: { email?: string; phone?: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('agri_access_token');
      if (!token) {
        setUser(null);
        setRole(null);
        setIsLoading(false);
        return;
      }
      const res = await api.get('/auth/me');
      setUser(res.data);
      setRole(res.data.role);
    } catch (e) {
      setUser(null);
      setRole(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (selectedRole: UserRole, credentials: { email?: string; phone?: string; password: string }) => {
    const res = await api.post(`/auth/login/${selectedRole}`, {
      ...credentials,
      role: selectedRole,
    });
    localStorage.setItem('agri_access_token', res.data.access_token);
    localStorage.setItem('agri_refresh_token', res.data.refresh_token);
    await refreshUser();
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore error during logout
    } finally {
      localStorage.removeItem('agri_access_token');
      localStorage.removeItem('agri_refresh_token');
      setUser(null);
      setRole(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

