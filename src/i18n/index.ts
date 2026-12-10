import { I18n } from 'i18n-js';

import type { Country } from '@/data';

import { LANG_JA_TO_EN } from './lang-en';
import en from './locales/en';
import ja from './locales/ja';

function localeFromIntl() {
  const tag =
    (typeof Intl !== 'undefined' && Intl.DateTimeFormat().resolvedOptions().locale) || 'en';
  return String(tag).split(/[-_]/)[0]?.toLowerCase() || 'en';
}

/** Prefer expo-localization when the native module exists; otherwise Intl. */
function getDeviceLanguageCode() {
  try {
    // Lazy require: a static import crashes if ExpoLocalization isn't in the binary yet.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { getLocales } = require('expo-localization') as typeof import('expo-localization');
    return getLocales()[0]?.languageCode?.toLowerCase() || localeFromIntl();
  } catch {
    return localeFromIntl();
  }
}

const i18n = new I18n({ en, ja });

i18n.locale = getDeviceLanguageCode();
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

export function t(key: string, options?: Record<string, string | number>) {
  return i18n.t(key, options);
}

export function isJapanese() {
  return (i18n.locale || 'en').toLowerCase().startsWith('ja');
}

/** Prefer Japanese or English country name based on device language. */
export function countryName(country: Pick<Country, 'nameJa' | 'nameEn'>) {
  return isJapanese() ? country.nameJa : country.nameEn;
}

/** Localized genre label; falls back to the raw genre key. */
export function genreLabel(genre: string) {
  return i18n.t(`genres.${genre}`, { defaultValue: genre });
}

/** Localize scraped Japanese language labels (e.g. フィリピノ語 → Filipino). */
export function langLabel(lang: string) {
  if (!lang) return '';
  if (isJapanese()) return lang;
  return lang
    .split('、')
    .map((part) => LANG_JA_TO_EN[part.trim()] ?? part.trim())
    .filter(Boolean)
    .join(', ');
}

export { i18n };
