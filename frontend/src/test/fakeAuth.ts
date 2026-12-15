import type { Session } from "@supabase/supabase-js";

export const EMAIL = "ana@example.com";
export const TOKEN = "test-token";

type Listener = (event: string, session: Session | null) => void;

const session = (email: string) =>
  ({ access_token: TOKEN, user: { email } }) as Session;

/** A stand-in for the Supabase client: signed in by default, no network. */
export const state = {
  session: null as Session | null,
  listeners: new Set<Listener>(),
  failure: null as { code: string } | null,
};

function setSession(next: Session | null) {
  state.session = next;
  state.listeners.forEach((listener) => listener("CHANGE", next));
}

export function signInAs(email = EMAIL) {
  state.session = session(email);
  state.failure = null;
}

export function signedOut() {
  state.session = null;
  state.failure = null;
}

export const fakeSupabase = {
  auth: {
    getSession: async () => ({ data: { session: state.session } }),
    onAuthStateChange: (listener: Listener) => {
      state.listeners.add(listener);
      return {
        data: {
          subscription: { unsubscribe: () => state.listeners.delete(listener) },
        },
      };
    },
    signInWithPassword: async ({
      email,
    }: {
      email: string;
      password: string;
    }) => {
      if (state.failure) return { error: state.failure };
      setSession(session(email));
      return { error: null };
    },
    signOut: async () => setSession(null),
  },
};
