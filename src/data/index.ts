import channelData from './channels.json';
import worldMap from './world-map.json';

export type Country = { slug: string; nameJa: string; nameEn: string; count: number };
export type Channel = {
  country: string;
  slug: string;
  name: string;
  genre: string;
  lang: string;
  /** YouTube video id captured when the data was scraped (live ids can rotate). */
  yt: string;
  /** Cached live flag from DB when present; list views re-check YouTube. */
  isLive?: boolean;
};
export type MapCountry = { slug: string; name: string; d: string; cx: number; cy: number };

export const countries: Country[] = channelData.countries;
export const channels: Channel[] = channelData.channels;
export const map: { width: number; height: number; countries: MapCountry[] } = worldMap;

export const countryBySlug = new Map(countries.map((c) => [c.slug, c]));

export function channelsOf(country: string) {
  return channels.filter((c) => c.country === country);
}

export function findChannel(country: string, slug: string) {
  return channels.find((c) => c.country === country && c.slug === slug);
}

export function youtubeUrl(ch: Channel) {
  return `https://www.youtube.com/watch?v=${ch.yt}`;
}

export function thumbUrl(ch: Channel) {
  return `https://i.ytimg.com/vi/${ch.yt}/mqdefault.jpg`;
}
