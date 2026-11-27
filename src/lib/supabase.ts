import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Support both old (VITE_SUPABASE_ANON_KEY) and new (VITE_SUPABASE_PUBLISHABLE_KEY) naming
let rawUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://hnqbofbvehrtiqjjhkvj.supabase.co';
let rawKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_OBCLnnty0geOMTSbbUAjyQ_OgDnbbJc';

// Safeguard if a prefix slipped in: "VITE_SUPABASE_URL=..."
if (rawUrl.includes('=')) {
  rawUrl = rawUrl.split('=').pop() || rawUrl;
}
if (rawKey.includes('=')) {
  rawKey = rawKey.split('=').pop() || rawKey;
}

const supabaseUrl = rawUrl.trim();
const supabaseAnonKey = rawKey.trim();

// Fallback dummy client so app NEVER crashes on startup even if keys are missing
let client: SupabaseClient;
try {
  client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
} catch (err) {
  console.error('[KisanSethu] Supabase client init fallback:', err);
  client = createClient(
    'https://hnqbofbvehrtiqjjhkvj.supabase.co',
    'sb_publishable_OBCLnnty0geOMTSbbUAjyQ_OgDnbbJc'
  );
}

export const supabase = client;

/** Returns true if Supabase is configured (URL & key are present) */
export const isSupabaseConfigured = (): boolean =>
  Boolean(supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('your-project-id'));

/** Project URL — useful for constructing storage/function URLs */
export const SUPABASE_URL = supabaseUrl;

