import React, { createContext, useContext, useState, useEffect } from 'react';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: 'dealer' | 'user';
  image?: string;
  title: string;
  token?: string;
}

interface AuthContextType {
  user: UserSession | null;
  sessionToken: string | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  switchRole: (role: 'dealer' | 'user') => Promise<void>;
  demoLogin: (role: 'dealer' | 'user') => Promise<boolean>;
  login: (email: string, password?: string) => Promise<boolean>;
  register: (name: string, email: string, password?: string, role?: 'dealer' | 'user') => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(() => {
    return localStorage.getItem('better_auth_token') || null;
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const fetchSession = async (tokenToCheck?: string) => {
    const token = tokenToCheck || sessionToken || localStorage.getItem('better_auth_token');
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/auth/session?session_token=${encodeURIComponent(token)}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser({
          id: data.user.user_id || data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
          image: data.user.image,
          title: data.user.role === 'dealer' ? 'Verified Fleet Member' : 'Verified Vehicle Buyer',
          token: data.session_token || token
        });
        setSessionToken(data.session_token || token);
        localStorage.setItem('better_auth_token', data.session_token || token);
      } else {
        setUser(null);
        setSessionToken(null);
        localStorage.removeItem('better_auth_token');
      }
    } catch (err) {
      console.error('Failed to verify Better-Auth session:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, []);

  const demoLogin = async (role: 'dealer' | 'user'): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'demo_login', role }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        setSessionToken(data.session_token);
        localStorage.setItem('better_auth_token', data.session_token);
        setIsAuthModalOpen(false);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Demo login failed:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const switchRole = async (role: 'dealer' | 'user') => {
    await demoLogin(role);
  };

  const login = async (email: string, password?: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', email, password }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        setSessionToken(data.session_token);
        localStorage.setItem('better_auth_token', data.session_token);
        setIsAuthModalOpen(false);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Login failed:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, password?: string, role: 'dealer' | 'user' = 'user'): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', name, email, password, role }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        setSessionToken(data.session_token);
        localStorage.setItem('better_auth_token', data.session_token);
        setIsAuthModalOpen(false);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Registration failed:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      setUser(null);
      setSessionToken(null);
      localStorage.removeItem('better_auth_token');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        sessionToken,
        isLoading,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        switchRole,
        demoLogin,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
