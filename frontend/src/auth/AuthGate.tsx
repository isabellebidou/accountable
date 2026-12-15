import { useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import SignIn from "../pages/SignIn";
import { supabase } from "./supabase";

const EmailContext = createContext("");

/** The email of the person signed in. */
export const useEmail = () => useContext(EmailContext);

/** Shows the sign-in screen until there is a session, and forgets cached data when it ends. */
export default function AuthGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  if (session === undefined) return null;
  if (session === null) return <SignIn />;
  return (
    <EmailContext.Provider value={session.user.email ?? ""}>
      {children}
    </EmailContext.Provider>
  );
}
