"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  login as loginRequest,
  register as registerRequest,
  verifyToken,
  type AuthCustomer,
  type LoginResult,
  type RegisterResult,
} from "../lib/auth-api";

const TOKEN_KEY = "stockflow_auth_token";
const CUSTOMER_KEY = "stockflow_auth_customer";

type AuthContextValue = {
  customer: AuthCustomer | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<RegisterResult>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<AuthCustomer | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedToken = window.localStorage.getItem(TOKEN_KEY);
    const storedCustomer = window.localStorage.getItem(CUSTOMER_KEY);

    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    setToken(storedToken);

    if (storedCustomer) {
      try {
        setCustomer(JSON.parse(storedCustomer) as AuthCustomer);
      } catch {
        window.localStorage.removeItem(CUSTOMER_KEY);
      }
    }

    verifyToken(storedToken)
      .catch(() => {
        window.localStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(CUSTOMER_KEY);
        setToken(null);
        setCustomer(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const result = await loginRequest(email, password);

    window.localStorage.setItem(TOKEN_KEY, result.token);
    window.localStorage.setItem(CUSTOMER_KEY, JSON.stringify(result.customer));
    setToken(result.token);
    setCustomer(result.customer);

    return result;
  };

  const register = async (
    name: string,
    email: string,
    password: string,
  ) => {
    return registerRequest(name, email, password);
  };

  const logout = () => {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(CUSTOMER_KEY);
    setToken(null);
    setCustomer(null);
  };

  const value = useMemo(
    () => ({
      customer,
      token,
      isLoading,
      isAuthenticated: Boolean(token),
      login,
      register,
      logout,
    }),
    [customer, token, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}