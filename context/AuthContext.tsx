'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import api from '@/lib/axios'; // Your configured Axios instance
import { User } from '@/types';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (userData: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => { },
  logout: () => { },
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Check if user is logged in on page load
  useEffect(() => {
    const checkUser = async () => {
      try {
        // You need to ensure you have a route like router.get("/me", ...) in your backend users.js
        // that returns req.user
        const { data } = await api.get('/users/me');
        setUser(data.user);
      } catch (error) {
        setUser(null); // Not logged in
      } finally {
        setLoading(false);
      }
    };
    checkUser();
  }, []);

  const login = (userData: User) => {
    setUser(userData);
    // Trigger "Flash" Message
    toast.success(`Welcome back, ${userData.username || "Traveler"}!`);
  };

  const logout = async () => {
    setUser(null);
    try {
      await api.get('/users/logout');
      toast.success("Logged out successfully");
      router.push('/'); // Force refresh to clear states
    } catch (err) {
      console.error("Logout failed", err);
      toast.error("Logged out (Session cleared)");
      router.push('/');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);