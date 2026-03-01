// ─── supabase.js ─────────────────────────────────────────────────────────────
// Supabase client configuration. The URL and anon key are read from
// environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) so they
// can be swapped without touching source code. Defaults are provided based on
// the values the user supplied in the workspace conversation.

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ||
  'https://qfclthshdqngpjixzjlz.supabase.co'
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmY2x0aHNoZHFuZ3BqaXh6amx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIwMDkyNzIsImV4cCI6MjA4NzU4NTI3Mn0.eauPhAsfm3sbnW6uj_opQPxBy6fN4szJIXpJV-tRq4g'

// If either variable is missing we'll still create a client (supabase-js
// tolerates empty strings) but we'll treat it as "no database" later.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
