import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface Profile {
  id: string;
  name: string;
  email: string | null;
  account_id: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const isMounted = useRef(true);

  const fetchProfile = useCallback(async (userId: string) => {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (isMounted.current && data) setProfile(data as Profile);
    } catch (e) {
      console.error('Profile fetch error:', e);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id);
  }, [user, fetchProfile]);

  useEffect(() => {
    isMounted.current = true;
    let hasResolved = false;

    const resolveLoading = () => {
      if (!hasResolved && isMounted.current) {
        hasResolved = true;
        setLoading(false);
      }
    };

    // Failsafe: never stay loading longer than 8 seconds
    const timeout = setTimeout(() => {
      console.warn('Auth init timeout – forcing loading to false');
      resolveLoading();
    }, 8000);

    const initializeAuth = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!isMounted.current) return;

        if (initialSession) {
          // Validate session by checking with the server
          const { data: { user: validatedUser }, error: userError } = await supabase.auth.getUser();
          if (!isMounted.current) return;

          if (userError || !validatedUser) {
            // Session is stale/invalid — force logout
            console.warn('Session invalid, forcing sign out:', userError?.message);
            await supabase.auth.signOut();
            setSession(null);
            setUser(null);
            setProfile(null);
          } else {
            setSession(initialSession);
            setUser(validatedUser);
            try {
              await fetchProfile(validatedUser.id);
            } catch (profileErr) {
              console.error('Profile fetch failed during init:', profileErr);
            }
          }
        } else {
          setSession(null);
          setUser(null);
          setProfile(null);
        }
      } catch (e) {
        console.error('Auth init error:', e);
        if (isMounted.current) {
          try { await supabase.auth.signOut(); } catch {}
          setSession(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        resolveLoading();
        clearTimeout(timeout);
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        if (!isMounted.current) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (newSession?.user) {
          try {
            await fetchProfile(newSession.user.id);
          } catch (e) {
            console.error('Profile fetch error on auth change:', e);
          }
        } else {
          setProfile(null);
        }
      }
    );

    return () => {
      isMounted.current = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signUp = async (email: string, password: string, name: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    try {
      // Clear state first so UI reacts immediately
      setUser(null);
      setSession(null);
      setProfile(null);
      await supabase.auth.signOut();
    } catch (e) {
      console.error('Sign out error:', e);
      // Even if signOut fails, state is already cleared so user sees Login
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signUp, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
