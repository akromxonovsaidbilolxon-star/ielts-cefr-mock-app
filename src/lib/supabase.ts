import { createClient } from '@supabase/supabase-js';

// The publishable key is designed for browser use. Row-level security on the
// database is what keeps each driver's data private. Never put the
// service_role key in this file.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? 'https://ghtpspubnlankyzxghaf.supabase.co';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  'sb_publishable_03K0MucR_j97FtMlshCWhQ_wHgwFJTH';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

export const DOCS_BUCKET = 'driver-documents';
