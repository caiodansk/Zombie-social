import { createContext, useEffect, useState, type PropsWithChildren } from 'react';
import { axiosClient } from '../services/service';

export interface AuthUser {
  id?: string;
  email?: string;
  [key: string]: unknown;
}

interface SignInCredentials {
  email: string;
  senha: string;
}

interface SignInResponse {
  error?: string;
  accessToken: string;
  user: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  signed: boolean;
  signIn: (credentials: SignInCredentials) => Promise<void>;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  signed: false,
  signIn: async () => undefined,
  signOut: () => undefined,
});

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('@Auth:user');
    const storedToken = localStorage.getItem('@Auth:token');

    if (!storedUser || !storedToken) return;

    try {
      setUser(JSON.parse(storedUser) as AuthUser);
      axiosClient.defaults.headers.common.Authorization = `Bearer ${storedToken}`;
    } catch {
      localStorage.removeItem('@Auth:user');
      localStorage.removeItem('@Auth:token');
    }
  }, []);

  const signIn = async ({ email, senha }: SignInCredentials) => {
    const response = await axiosClient.post<SignInResponse>('/login', { email, senha });
    const { accessToken, user: authenticatedUser, error } = response.data;

    if (error) throw new Error(error);
    if (!accessToken || !authenticatedUser) {
      throw new Error('A resposta de autenticação está incompleta.');
    }

    setUser(authenticatedUser);
    axiosClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
    localStorage.setItem('@Auth:user', JSON.stringify(authenticatedUser));
    localStorage.setItem('@Auth:token', accessToken);
  };

  const signOut = () => {
    localStorage.removeItem('@Auth:user');
    localStorage.removeItem('@Auth:token');
    delete axiosClient.defaults.headers.common.Authorization;
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, signIn, signOut, signed: Boolean(user) }}>
      {children}
    </AuthContext.Provider>
  );
};
