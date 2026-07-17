import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { generatePseudonym } from '@/lib/pseudonym';
import { supabase } from '@/lib/supabase';

export type Profile = {
  pseudonym: string;
  aura: [string, string];
};

type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  isReady: boolean;
  error: string | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Supabase errors carry more than .message — Postgres errors (from table
// queries) have .code/.details/.hint, auth errors have .status. Logging the
// whole thing is the difference between "could not sign in" and actually
// knowing why.
function logSupabaseError(step: string, error: unknown) {
  console.error(`[auth] ${step} failed`, JSON.stringify(error, null, 2), error);
}

// If this user has never signed in on this device before, create their
// profiles row now — a fresh pseudonym and aura, generated once and then
// reused for every post they ever make. Either way, return it, so the rest
// of the app knows who to post as.
async function ensureProfile(userId: string): Promise<Profile> {
  const { data: existing, error: lookupError } = await supabase
    .from('profiles')
    .select('pseudonym, aura_start, aura_end')
    .eq('id', userId)
    .maybeSingle();

  if (lookupError) {
    logSupabaseError('profiles select (checking for existing profile)', lookupError);
    throw lookupError;
  }
  if (existing) {
    console.log('[auth] profile already exists for', userId, existing.pseudonym);
    return { pseudonym: existing.pseudonym, aura: [existing.aura_start, existing.aura_end] };
  }

  const { pseudonym, aura } = generatePseudonym();
  console.log('[auth] creating profile for', userId, pseudonym);

  const { error: insertError } = await supabase.from('profiles').insert({
    id: userId,
    pseudonym,
    aura_start: aura[0],
    aura_end: aura[1],
  });

  if (insertError) {
    logSupabaseError('profiles insert', insertError);
    throw insertError;
  }

  console.log('[auth] profile created');
  return { pseudonym, aura };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const setUp = async () => {
      try {
        const { data: sessionData, error: getSessionError } = await supabase.auth.getSession();
        if (getSessionError) {
          logSupabaseError('getSession', getSessionError);
          throw getSessionError;
        }

        let activeSession = sessionData.session;
        console.log('[auth] existing session on device:', activeSession ? activeSession.user.id : 'none');

        if (!activeSession) {
          console.log('[auth] signing in anonymously…');
          const { data, error: signInError } = await supabase.auth.signInAnonymously();
          if (signInError) {
            logSupabaseError('signInAnonymously', signInError);
            throw signInError;
          }
          activeSession = data.session;
          console.log('[auth] signed in as', activeSession?.user.id);
        }

        let activeProfile: Profile | null = null;
        if (activeSession) {
          activeProfile = await ensureProfile(activeSession.user.id);
        }

        if (isMounted) {
          setSession(activeSession);
          setProfile(activeProfile);
          setIsReady(true);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Could not sign in.');
          setIsReady(true);
        }
      }
    };

    setUp();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (isMounted) setSession(newSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ session, profile, isReady, error }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
