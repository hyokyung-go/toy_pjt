import { createClient } from "@supabase/supabase-js";

// A client with no session: the public resume must never depend on auth, and
// it can only call the get_public_resume() function (anon has no table grants).
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
