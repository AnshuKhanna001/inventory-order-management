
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

// Share concurrent verification requests (React Strict Mode).
let verificationPromise: Promise<AuthCustomer> | null = null;
let verificationToken: string | null = null;

function verifyTokenOnce(token: string): Promise<AuthCustomer> {
  if (verificationPromise && verificationToken === token) {
    return verificationPromise;
  }

  verificationToken = token;

  verificationPromise = verifyToken(token).finally(() => {
    verificationPromise = null;
    verificationToken = null;
  });

  return verificationPromise;
}

type AuthContextValue = {
  customer: AuthCustomer | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<LoginResult>;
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

  // Restore authentication when the application loads.
  useEffect(() => {
    const storedToken = window.localStorage.getItem(TOKEN_KEY);

    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    setToken(storedToken);

    verifyTokenOnce(storedToken)
      .then((verifiedCustomer) => {
        // Prevent an older verification response from restoring
        // a session that has already been logged out.
        if (
          window.localStorage.getItem(TOKEN_KEY) !== storedToken
        ) {
          return;
        }

        setCustomer(verifiedCustomer);

        window.localStorage.setItem(
          CUSTOMER_KEY,
          JSON.stringify(verifiedCustomer),
        );
      })
      .catch(() => {
        if (
          window.localStorage.getItem(TOKEN_KEY) === storedToken
        ) {
          window.localStorage.removeItem(TOKEN_KEY);
          window.localStorage.removeItem(CUSTOMER_KEY);

          setToken(null);
          setCustomer(null);
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Login and retrieve the complete customer profile.
  const login = async (email: string, password: string) => {
    const result = await loginRequest(email, password);

    // Login response does not contain role.
    // Fetch the profile using the newly received token.
    const verifiedCustomer = await verifyToken(result.token);

    window.localStorage.setItem(TOKEN_KEY, result.token);

    window.localStorage.setItem(
      CUSTOMER_KEY,
      JSON.stringify(verifiedCustomer),
    );

    setToken(result.token);
    setCustomer(verifiedCustomer);

    return {
      ...result,
      customer: verifiedCustomer,
    };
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

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
