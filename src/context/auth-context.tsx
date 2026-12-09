import { Session, User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { supabase } from '@/lib/supabase';

type AuthValue = {
  user: User | null;
  loading: boolean; // still checking for a saved login
  signedIn: boolean; // fully signed in (password, plus the code if 2FA is on)
  needsCode: boolean; // password was right, but the 6-digit code is still required
  isGuest: boolean; // chose "Browse as a guest" on the welcome screen
  continueAsGuest: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  // null = not known yet, true = still needs the 6-digit code, false = all good
  const [mfaRequired, setMfaRequired] = useState<boolean | null>(null);

  // 1) Load any saved session on startup, then listen for sign-in / sign-out / token refresh.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionChecked(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      // Never leave one person's orders cached on the phone for the next person.
      if (event === 'SIGNED_OUT') queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  // 2) Whenever the session changes, ask: has this person finished every step they owe us?
  //    "aal1" = password only. "aal2" = password plus authenticator code.
  useEffect(() => {
    if (!session) {
      setMfaRequired(null);
      return;
    }
    let cancelled = false;
    supabase.auth.mfa.getAuthenticatorAssuranceLevel().then(({ data }) => {
      if (cancelled) return;
      // If the check fails, play it safe and don't treat the user as fully signed in.
      setMfaRequired(data ? data.nextLevel === 'aal2' && data.currentLevel !== 'aal2' : true);
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      loading: !sessionChecked || (!!session && mfaRequired === null),
      signedIn: !!session && mfaRequired === false,
      needsCode: !!session && mfaRequired === true,
      isGuest,
      continueAsGuest: () => setIsGuest(true),
      signOut: async () => {
        setIsGuest(false); // signing out sends people back to the welcome screen
        await supabase.auth.signOut();
      },
    }),
    [session, sessionChecked, mfaRequired, isGuest],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
