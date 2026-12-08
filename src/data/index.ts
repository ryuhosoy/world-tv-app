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

/** Official embed page: always points at the channel's current live stream. */
export function embedUrl(ch: Channel) {
  return `https://globenow.tv/ja/embed/tv/${ch.country}/${ch.slug}`;
}

export function youtubeUrl(ch: Channel) {
  return `https://www.youtube.com/watch?v=${ch.yt}`;
}

export function thumbUrl(ch: Channel) {
  return `https://i.ytimg.com/vi/${ch.yt}/mqdefault.jpg`;
}

const GENRE_JA: Record<string, string> = {
  News: 'ニュース',
  Kids: 'キッズ',
  General: '総合',
  Entertainment: 'エンタメ',
  Religious: '宗教',
  Music: '音楽',
  Animation: 'アニメ',
  Shopping: 'ショッピング',
  Business: 'ビジネス',
  Series: 'ドラマ',
  Comedy: 'コメディ',
  Education: '教育',
  Sports: 'スポーツ',
  Classic: 'クラシック',
  Legislative: '議会',
  Movies: '映画',
  Science: 'サイエンス',
  Lifestyle: 'ライフスタイル',
  Documentary: 'ドキュメンタリー',
  Cooking: '料理',
};

export function genreJa(genre: string) {
  return GENRE_JA[genre] ?? genre;
}
