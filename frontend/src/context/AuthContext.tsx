import { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../services/auth";
import { clearStoredAccessToken, getStoredAccessToken, registerUnauthorizedHandler, storeAccessToken } from "../services/api";

type User = {
  id: number;
  email: string;
  created_at: string;
};

type AuthContextValue = {
  token: string | null;
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredAccessToken());
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = () => {
    clearStoredAccessToken();
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    registerUnauthorizedHandler(logout);
    return () => registerUnauthorizedHandler(null);
  });

  useEffect(() => {
    const boot = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const me = await authApi.me();
        setUser(me);
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };
    void boot();
  }, [token]);

  const login = async (email: string, password: string) => {
    const response = await authApi.login(email, password);
    storeAccessToken(response.access_token);
    setToken(response.access_token);
    const me = await authApi.me();
    setUser(me);
  };

  const signup = async (email: string, password: string) => {
    await authApi.signup(email, password);
    await login(email, password);
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
