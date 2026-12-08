const ISO2: Record<string, string> = {
  'united-states': 'US', india: 'IN', turkiye: 'TR', 'united-kingdom': 'GB', 'south-korea': 'KR',
  japan: 'JP', taiwan: 'TW', france: 'FR', argentina: 'AR', pakistan: 'PK', mexico: 'MX',
  canada: 'CA', brazil: 'BR', germany: 'DE', ukraine: 'UA', poland: 'PL',
  'united-arab-emirates': 'AE', indonesia: 'ID', bangladesh: 'BD', spain: 'ES',
  'saudi-arabia': 'SA', austria: 'AT', 'south-africa': 'ZA', china: 'CN', 'sri-lanka': 'LK',
  singapore: 'SG', russia: 'RU', qatar: 'QA', nigeria: 'NG', netherlands: 'NL', malaysia: 'MY',
  lithuania: 'LT', italy: 'IT', colombia: 'CO', chile: 'CL', romania: 'RO', philippines: 'PH',
  peru: 'PE', kenya: 'KE', iraq: 'IQ', greenland: 'GL', greece: 'GR', ghana: 'GH', egypt: 'EG',
  australia: 'AU', vietnam: 'VN', uzbekistan: 'UZ', syria: 'SY', slovenia: 'SI', slovakia: 'SK',
  senegal: 'SN', panama: 'PA', kazakhstan: 'KZ', jordan: 'JO', jamaica: 'JM', 'hong-kong': 'HK',
  finland: 'FI', djibouti: 'DJ', denmark: 'DK', czechia: 'CZ', belarus: 'BY', andorra: 'AD',
  algeria: 'DZ', albania: 'AL',
};

export function flagOf(slug: string) {
  const code = ISO2[slug];
  if (!code) return '🌐';
  return String.fromCodePoint(...[...code].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}
