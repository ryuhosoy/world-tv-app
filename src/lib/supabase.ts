import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function normalizeProjectUrl(raw: string) {
  // supabase-js expects the project root, not /rest/v1
  return raw
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/i, '');
}

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
  ? normalizeProjectUrl(process.env.EXPO_PUBLIC_SUPABASE_URL)
  : '';
const key = (
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(url && key);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, key!)
  : null;
