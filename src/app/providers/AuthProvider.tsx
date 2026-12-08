import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/shared/lib/supabase';
import { DEV_DEMO_EVENT, getDevDemoSession } from '@/shared/lib/devDemoAuth';

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
};

const AuthContext = createContext<AuthContextValue>({ session: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(() => getDevDemoSession());
  const [loading, setLoading] = useState(() => !getDevDemoSession());

  useEffect(() => {
    const syncDemoSession = () => {
      const demo = getDevDemoSession();
      setSession(demo);
      setLoading(false);
      queryClient.clear();
    };

    if (import.meta.env.DEV) {
      window.addEventListener(DEV_DEMO_EVENT, syncDemoSession);
    }

    if (!getDevDemoSession()) {
      supabase.auth.getSession().then(({ data }) => {
        if (!getDevDemoSession()) {
          setSession(data.session);
          setLoading(false);
        }
      });
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (getDevDemoSession()) return;
      setSession(newSession);
    });

    return () => {
      listener.subscription.unsubscribe();
      if (import.meta.env.DEV) {
        window.removeEventListener(DEV_DEMO_EVENT, syncDemoSession);
      }
    };
  }, [queryClient]);

  return <AuthContext.Provider value={{ session, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
