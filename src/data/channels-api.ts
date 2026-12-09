import { supabase } from '@/lib/supabase';

import { channels as localChannels, type Channel } from './index';

type ChannelRow = {
  country: string;
  slug: string;
  name: string;
  genre: string;
  lang: string;
  yt: string;
};

function toChannel(row: ChannelRow): Channel {
  return {
    country: row.country,
    slug: row.slug,
    name: row.name,
    genre: row.genre || 'General',
    lang: row.lang || '',
    yt: row.yt,
  };
}

function localByCountry(country: string) {
  return localChannels.filter((c) => c.country === country);
}

/** Fetch channels for one country from Supabase (falls back to local JSON). */
export async function fetchChannelsByCountry(country: string): Promise<Channel[]> {
  if (!supabase) return localByCountry(country);

  const { data, error } = await supabase
    .from('channels')
    .select('country,slug,name,genre,lang,yt')
    .eq('country', country)
    .order('name');

  if (error) {
    console.warn('[channels] supabase fetch failed, using local data:', error.message);
    return localByCountry(country);
  }

  return (data as ChannelRow[] | null)?.map(toChannel) ?? [];
}

/** Fetch one channel from Supabase (falls back to local JSON). */
export async function fetchChannel(country: string, slug: string): Promise<Channel | null> {
  if (!supabase) {
    return localChannels.find((c) => c.country === country && c.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from('channels')
    .select('country,slug,name,genre,lang,yt')
    .eq('country', country)
    .eq('slug', slug)
    .maybeSingle();

  if (error) {
    console.warn('[channels] supabase fetch failed, using local data:', error.message);
    return localChannels.find((c) => c.country === country && c.slug === slug) ?? null;
  }

  return data ? toChannel(data as ChannelRow) : null;
}
