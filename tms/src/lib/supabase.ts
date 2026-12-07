import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * The app runs in two modes:
 *  - `supabase`: env vars present and the client initialised → real database.
 *  - `demo`: no env vars → an in-browser dataset, so the prototype is always
 *    usable (and previewable) without any setup.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? (() => {
        try {
          return createClient(url, anonKey, { auth: { persistSession: true } })
        } catch (error) {
          console.warn('[manifest] Supabase client could not be created:', error)
          return null
        }
      })()
    : null

export const supabaseConfigured = supabase !== null
