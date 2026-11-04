import { createClient } from '@supabase/supabase-js';

// Support both old (VITE_SUPABASE_ANON_KEY) and new (VITE_SUPABASE_PUBLISHABLE_KEY) naming
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[KisanSethu] Supabase credentials not configured.\n' +
    'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.\n' +
    'App will run with localStorage fallback until keys are added.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

/** Returns true if Supabase is configured (URL & key are present) */
export const isSupabaseConfigured = (): boolean =>
  Boolean(supabaseUrl && supabaseAnonKey);

/** Project URL — useful for constructing storage/function URLs */
export const SUPABASE_URL = supabaseUrl;

