import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** Whether optional account backup is configured for this deployment. */
export const hasDb = Boolean(url && key);
let client: Promise<SupabaseClient> | undefined;
/** The Supabase client, loaded on first use so guests never download it. */
export function getDb() {
  if (!url || !key) return null;
  client ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(url, key));
  return client;
}
