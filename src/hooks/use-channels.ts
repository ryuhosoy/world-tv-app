import { useEffect, useState } from 'react';

import { fetchChannel, fetchChannelsByCountry } from '@/data/channels-api';
import type { Channel } from '@/data';
import { t } from '@/i18n';

export function useChannelsByCountry(country: string | undefined) {
  const [data, setData] = useState<{
    key: string;
    channels: Channel[];
    error: string | null;
  }>({ key: '', channels: [], error: null });

  useEffect(() => {
    if (!country) return;

    const key = country;
    let cancelled = false;

    fetchChannelsByCountry(country)
      .then((rows) => {
        if (!cancelled) setData({ key, channels: rows, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setData({
            key,
            channels: [],
            error: err instanceof Error ? err.message : t('channelsLoadFailed'),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [country]);

  if (!country) {
    return { channels: [] as Channel[], loading: false, error: null as string | null };
  }

  const loading = data.key !== country;
  return {
    channels: loading ? [] : data.channels,
    loading,
    error: loading ? null : data.error,
  };
}

export function useChannel(country: string | undefined, slug: string | undefined) {
  const key = country && slug ? `${country}/${slug}` : '';
  const [data, setData] = useState<{
    key: string;
    channel: Channel | null;
    error: string | null;
  }>({ key: '', channel: null, error: null });

  useEffect(() => {
    if (!country || !slug) return;

    const nextKey = `${country}/${slug}`;
    let cancelled = false;

    fetchChannel(country, slug)
      .then((row) => {
        if (!cancelled) setData({ key: nextKey, channel: row, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setData({
            key: nextKey,
            channel: null,
            error: err instanceof Error ? err.message : t('channelsLoadFailed'),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [country, slug]);

  if (!key) {
    return { channel: null as Channel | null, loading: false, error: null as string | null };
  }

  const loading = data.key !== key;
  return {
    channel: loading ? null : data.channel,
    loading,
    error: loading ? null : data.error,
  };
}
