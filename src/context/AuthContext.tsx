import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { login, register } from '../services/authService';

const API_URL = 'https://space-conquest-online.osc-fr1.scalingo.io/api';

type User = {
  id: number;
  name: string;
  email: string;
};

type AuthContextType = {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string, passwordConfirmation: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadToken() {
      const savedToken = await SecureStore.getItemAsync('access_token');
      if (savedToken) {
        setToken(savedToken);
        await loadProfile(savedToken);
      }
      setIsLoading(false);
    }
    loadToken();
  }, []);

  async function loadProfile(accessToken: string) {
    try {
      const response = await fetch(`${API_URL}/profile`, {
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      });
      const data = await response.json();
      if (response.ok) setUser(data);
    } catch (e) {
      console.log('Erreur chargement profil', e);
    }
  }

  async function signIn(email: string, password: string) {
    const data = await login(email, password);
    await SecureStore.setItemAsync('access_token', data.access_token);
    setToken(data.access_token);
    await loadProfile(data.access_token);
  }

  async function signUp(name: string, email: string, password: string, passwordConfirmation: string) {
    const data = await register(name, email, password, passwordConfirmation);
    await SecureStore.setItemAsync('access_token', data.access_token);
    setToken(data.access_token);
    await loadProfile(data.access_token);
  }

  async function signOut() {
    await SecureStore.deleteItemAsync('access_token');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
}
