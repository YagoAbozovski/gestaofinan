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

  const clearCorruptedSession = useCallback(() => {
    // Remove all Supabase auth keys from storage
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('sb-') || key.includes('supabase')) {
        localStorage.removeItem(key);
      }
    });
    Object.keys(sessionStorage).forEach(key => {
      if (key.startsWith('sb-') || key.includes('supabase')) {
        sessionStorage.removeItem(key);
      }
    });
  }, []);

  const forceCleanLogout = useCallback(async () => {
    try { await supabase.auth.signOut(); } catch {}
    clearCorruptedSession();
    if (isMounted.current) {
      setSession(null);
      setUser(null);
      setProfile(null);
    }
  }, [clearCorruptedSession]);

  useEffect(() => {
    isMounted.current = true;
    let hasResolved = false;

    const resolveLoading = () => {
      if (!hasResolved && isMounted.current) {
        hasResolved = true;
        setLoading(false);
      }
    };

    const timeout = setTimeout(() => {
      console.warn('Auth init timeout – forcing loading to false');
      forceCleanLogout().finally(resolveLoading);
    }, 8000);

    const initializeAuth = async () => {
      try {
        const { data: { session: initialSession }, error: sessionError } = await supabase.auth.getSession();
        if (!isMounted.current) return;

        if (sessionError) {
          console.warn('Session restore failed:', sessionError.message);
          await forceCleanLogout();
          resolveLoading();
          clearTimeout(timeout);
          return;
        }

        if (initialSession) {
          const { data: { user: validatedUser }, error: userError } = await supabase.auth.getUser();
          if (!isMounted.current) return;

          if (userError || !validatedUser) {
            console.warn('Session invalid, forcing clean logout:', userError?.message);
            await forceCleanLogout();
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
        if (isMounted.current) await forceCleanLogout();
      } finally {
        resolveLoading();
        clearTimeout(timeout);
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!isMounted.current) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (_event === 'SIGNED_OUT') {
          clearCorruptedSession();
          setProfile(null);
        } else if (newSession?.user) {
          // Fire-and-forget profile fetch
          fetchProfile(newSession.user.id).catch(e =>
            console.error('Profile fetch error on auth change:', e)
          );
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
  }, [fetchProfile, forceCleanLogout, clearCorruptedSession]);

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
      setUser(null);
      setSession(null);
      setProfile(null);
      await supabase.auth.signOut();
      clearCorruptedSession();
    } catch (e) {
      console.error('Sign out error:', e);
      clearCorruptedSession();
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
