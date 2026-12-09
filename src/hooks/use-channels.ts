import { useEffect, useState } from 'react';

import { fetchChannel, fetchChannelsByCountry } from '@/data/channels-api';
import type { Channel } from '@/data';

export function useChannelsByCountry(country: string | undefined) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(Boolean(country));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!country) {
      setChannels([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchChannelsByCountry(country)
      .then((rows) => {
        if (!cancelled) setChannels(rows);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setChannels([]);
          setError(err instanceof Error ? err.message : 'チャンネルの取得に失敗しました');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [country]);

  return { channels, loading, error };
}

export function useChannel(country: string | undefined, slug: string | undefined) {
  const [channel, setChannel] = useState<Channel | null>(null);
  const [loading, setLoading] = useState(Boolean(country && slug));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!country || !slug) {
      setChannel(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchChannel(country, slug)
      .then((row) => {
        if (!cancelled) setChannel(row);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setChannel(null);
          setError(err instanceof Error ? err.message : 'チャンネルの取得に失敗しました');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [country, slug]);

  return { channel, loading, error };
}
