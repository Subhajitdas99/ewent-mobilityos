import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../lib/api";
import type { AuthState } from "../types/auth";

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const INITIAL_STATE: AuthState = {
  user: null,
  is_authenticated: false,
  is_loading: true,
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(INITIAL_STATE);

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const restored = await api.restoreSession();
        if (!restored) {
          if (!cancelled) {
            setState({ user: null, is_authenticated: false, is_loading: false });
          }
          return;
        }

        const user = await api.getCurrentUser();
        if (!cancelled) {
          setState({ user, is_authenticated: true, is_loading: false });
        }
      } catch {
        api.clearAccessToken();
        if (!cancelled) {
          setState({ user: null, is_authenticated: false, is_loading: false });
        }
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await api.login({ email: email.trim(), password });
    try {
      const user = await api.getCurrentUser();
      setState({ user, is_authenticated: true, is_loading: false });
    } catch (error) {
      api.clearAccessToken();
      setState({ user: null, is_authenticated: false, is_loading: false });
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setState({ user: null, is_authenticated: false, is_loading: false });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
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
