import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  adminLogin,
  adminLogout,
  supabase,
} from "../lib/supabase";

const ADMIN_USER_ID = "610dabc5-31de-4291-aa8e-21d3ecf6802f";

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const isAuthorized = session?.user.id === ADMIN_USER_ID;
      setIsAuthenticated(isAuthorized);
      setIsLoading(false);

      if (session && !isAuthorized && event !== "SIGNED_IN") {
        window.setTimeout(() => {
          void adminLogout();
        }, 0);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const result = await adminLogin(email, password);
    if (result.error) return result.error;
    if (!result.data) return "Supabase did not return an authenticated session.";

    if (result.data.user.id !== ADMIN_USER_ID) {
      const logoutResult = await adminLogout();
      setIsAuthenticated(false);
      return logoutResult.error
        ? `This account is not authorized to access the admin panel. ${logoutResult.error}`
        : "This account is not authorized to access the admin panel.";
    }

    setIsAuthenticated(true);
    return null;
  };

  const logout = async () => {
    const result = await adminLogout();
    if (!result.error) setIsAuthenticated(false);
    return result.error;
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
