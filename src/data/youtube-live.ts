const PLAYER_URL = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';
const CONCURRENCY = 10;

type PlayerResponse = {
  microformat?: {
    playerMicroformatRenderer?: {
      liveBroadcastDetails?: {
        isLiveNow?: boolean;
      };
    };
  };
};

/** Returns true/false when known; null when the check could not run. */
export async function isYouTubeLiveNow(videoId: string): Promise<boolean | null> {
  if (!videoId) return false;

  try {
    const res = await fetch(PLAYER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (world-tv-app)',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20241201.01.00',
          },
        },
        videoId,
      }),
    });

    if (!res.ok) return null;

    const data = (await res.json()) as PlayerResponse;
    const liveNow =
      data.microformat?.playerMicroformatRenderer?.liveBroadcastDetails?.isLiveNow;
    if (typeof liveNow === 'boolean') return liveNow;
    return false;
  } catch {
    return null;
  }
}

/**
 * Keep channels that are live right now.
 * If every YouTube probe fails (e.g. web CORS), fall back to cached `isLive` flags.
 */
export async function filterLiveChannels<T extends { yt: string; isLive?: boolean }>(
  channels: T[],
): Promise<T[]> {
  if (channels.length === 0) return [];

  type Mark = { ch: T; live: boolean | null };
  const marks: Mark[] = [];

  for (let i = 0; i < channels.length; i += CONCURRENCY) {
    const chunk = channels.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      chunk.map(async (ch) => ({ ch, live: await isYouTubeLiveNow(ch.yt) })),
    );
    marks.push(...results);
  }

  const probed = marks.some((m) => m.live !== null);
  if (probed) {
    return marks.filter((m) => m.live === true).map((m) => m.ch);
  }

  const cached = channels.filter((c) => c.isLive === true);
  if (cached.length > 0) return cached;

  console.warn('[channels] live check unavailable; showing unfiltered list');
  return channels;
}
