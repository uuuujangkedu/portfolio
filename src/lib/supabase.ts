import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Clear any legacy persistent Supabase auth tokens left in localStorage
// before migrating admin sessions to per-tab sessionStorage.
if (typeof window !== "undefined") {
  try {
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (key && /^sb-.*-auth-token/.test(key)) {
        window.localStorage.removeItem(key);
      }
    }
    window.localStorage.removeItem("portfolio:admin-session");
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
}

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage:
            typeof window !== "undefined" ? window.sessionStorage : undefined,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export const isRemote = () => supabase !== null;
