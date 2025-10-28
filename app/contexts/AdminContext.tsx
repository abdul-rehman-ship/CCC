'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  isAdminAuthenticated, 
  getAdminSession, 
  clearAdminSession, 
  createAdminSession,
  verifyAdminKey 
} from '@/app/lib/adminAuth';

interface AdminContextType {
  isAuthenticated: boolean;
  adminKey: string | null;
  login: (key: string) => Promise<boolean>;
  logout: () => void;
  sessionTimeLeft: number;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminKey, setAdminKey] = useState<string | null>(null);
  const [sessionTimeLeft, setSessionTimeLeft] = useState(0);

  useEffect(() => {
    checkAuthStatus();
    const timer = startSessionTimer();
    return () => clearInterval(timer);
  }, []);

  const checkAuthStatus = () => {
    const authenticated = isAdminAuthenticated();
    const session = getAdminSession();
    
    setIsAuthenticated(authenticated);
    setAdminKey(session?.adminKey || null);
    
    if (session) {
      const timeLeft = Math.max(0, session.expiresAt - Date.now());
      setSessionTimeLeft(timeLeft);
    }
  };

  const startSessionTimer = () => {
    const timer = setInterval(() => {
      const session = getAdminSession();
      if (session) {
        const timeLeft = Math.max(0, session.expiresAt - Date.now());
        setSessionTimeLeft(timeLeft);
        
        if (timeLeft === 0) {
          setIsAuthenticated(false);
          setAdminKey(null);
        }
      } else {
        setSessionTimeLeft(0);
      }
    }, 1000);

    return timer;
  };

  const login = async (key: string): Promise<boolean> => {
    try {
      const isValid = await verifyAdminKey(key);
      if (isValid) {
        createAdminSession(key);
        setIsAuthenticated(true);
        setAdminKey(key);
        
        // Set initial session time
        const expiresAt = Date.now() + (30 * 60 * 1000);
        setSessionTimeLeft(expiresAt - Date.now());
        
        return true;
      }
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    clearAdminSession();
    setIsAuthenticated(false);
    setAdminKey(null);
    setSessionTimeLeft(0);
  };

  return (
    <AdminContext.Provider value={{
      isAuthenticated,
      adminKey,
      login,
      logout,
      sessionTimeLeft
    }}>
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (context === undefined) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};