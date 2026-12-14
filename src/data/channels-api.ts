import { supabase } from '@/lib/supabase';

import { channels as localChannels, type Channel } from './index';
import { filterLiveChannels } from './youtube-live';

type ChannelRow = {
  country: string;
  slug: string;
  name: string;
  genre: string;
  lang: string;
  yt: string;
  is_live?: boolean | null;
};

function toChannel(row: ChannelRow): Channel {
  return {
    country: row.country,
    slug: row.slug,
    name: row.name,
    genre: row.genre || 'General',
    lang: row.lang || '',
    yt: row.yt,
    isLive: row.is_live === true,
  };
}

function localByCountry(country: string): Channel[] {
  return localChannels
    .filter((c) => c.country === country)
    .map((c) => ({ ...c, isLive: c.isLive === true }));
}

/** Fetch currently-live channels for one country (falls back to local JSON). */
export async function fetchChannelsByCountry(country: string): Promise<Channel[]> {
  let rows: Channel[];

  if (!supabase) {
    rows = localByCountry(country);
  } else {
    const withLive = await supabase
      .from('channels')
      .select('country,slug,name,genre,lang,yt,is_live')
      .eq('country', country)
      .order('name');

    if (!withLive.error) {
      rows = (withLive.data as ChannelRow[] | null)?.map(toChannel) ?? [];
    } else {
      // Column may be missing before schema migration — retry without is_live
      const legacy = await supabase
        .from('channels')
        .select('country,slug,name,genre,lang,yt')
        .eq('country', country)
        .order('name');

      if (legacy.error) {
        console.warn('[channels] supabase fetch failed, using local data:', legacy.error.message);
        rows = localByCountry(country);
      } else {
        rows = (legacy.data as ChannelRow[] | null)?.map(toChannel) ?? [];
      }
    }
  }

  // Re-check YouTube so the list only includes streams that are live right now.
  return filterLiveChannels(rows);
}

/** Fetch one channel from Supabase (falls back to local JSON). Does not require live. */
export async function fetchChannel(country: string, slug: string): Promise<Channel | null> {
  if (!supabase) {
    return localChannels.find((c) => c.country === country && c.slug === slug) ?? null;
  }

  const withLive = await supabase
    .from('channels')
    .select('country,slug,name,genre,lang,yt,is_live')
    .eq('country', country)
    .eq('slug', slug)
    .maybeSingle();

  if (!withLive.error) {
    return withLive.data ? toChannel(withLive.data as ChannelRow) : null;
  }

  const legacy = await supabase
    .from('channels')
    .select('country,slug,name,genre,lang,yt')
    .eq('country', country)
    .eq('slug', slug)
    .maybeSingle();

  if (legacy.error) {
    console.warn('[channels] supabase fetch failed, using local data:', legacy.error.message);
    return localChannels.find((c) => c.country === country && c.slug === slug) ?? null;
  }

  return legacy.data ? toChannel(legacy.data as ChannelRow) : null;
}
