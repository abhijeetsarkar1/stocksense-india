import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type AppMode = "investing" | "trading" | null;

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  mode: AppMode;
  setMode: (next: AppMode) => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, fullName: string) => Promise<string | null>;
  signInWithGoogle: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setModeState] = useState<AppMode>(null);

  useEffect(() => {
    const savedMode = window.sessionStorage.getItem("stocksense-mode");
    if (savedMode === "investing" || savedMode === "trading") {
      setModeState(savedMode);
    }

    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setModeState(null);
        window.sessionStorage.removeItem("stocksense-mode");
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const setMode = (next: AppMode) => {
    setModeState(next);
    if (next) {
      window.sessionStorage.setItem("stocksense-mode", next);
    } else {
      window.sessionStorage.removeItem("stocksense-mode");
    }
  };

  const signIn = async (email: string, password: string): Promise<string | null> => {
    if (!supabase) return "Supabase keys are missing in .env.";
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  };

  const signUp = async (email: string, password: string, fullName: string): Promise<string | null> => {
    if (!supabase) return "Supabase keys are missing in .env.";
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    return error ? error.message : null;
  };

  const signInWithGoogle = async (): Promise<string | null> => {
    if (!supabase) return "Supabase keys are missing in .env.";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    });
    return error ? error.message : null;
  };

  const signOut = async () => {
    setMode(null);
    if (supabase) await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        loading,
        mode,
        setMode,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}