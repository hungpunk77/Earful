import type { AppLanguage } from '../types/podcast';

export const WORLDWIDE_COUNTRY_CODE = 'worldwide';

export interface CountryMetadata {
  langs: string[];
  itunesLang?: string;
  tlds: string[];
  fallbackName: string;
}

export const COUNTRY_METADATA: Record<string, CountryMetadata> = {
  ae: { langs: ['ar', 'en'], tlds: ['.ae'], fallbackName: 'United Arab Emirates' },
  ar: { langs: ['es', 'spa'], itunesLang: 'es_ar', tlds: ['.ar'], fallbackName: 'Argentina' },
  at: { langs: ['de', 'deu', 'ger'], itunesLang: 'de_de', tlds: ['.at'], fallbackName: 'Austria' },
  au: { langs: ['en', 'eng'], itunesLang: 'en_au', tlds: ['.au'], fallbackName: 'Australia' },
  be: { langs: ['nl', 'fr', 'de'], tlds: ['.be'], fallbackName: 'Belgium' },
  br: { langs: ['pt', 'por'], itunesLang: 'pt_br', tlds: ['.br'], fallbackName: 'Brazil' },
  ca: { langs: ['en', 'fr'], itunesLang: 'en_ca', tlds: ['.ca'], fallbackName: 'Canada' },
  ch: { langs: ['de', 'fr', 'it'], tlds: ['.ch'], fallbackName: 'Switzerland' },
  cl: { langs: ['es', 'spa'], tlds: ['.cl'], fallbackName: 'Chile' },
  co: { langs: ['es', 'spa'], tlds: ['.co'], fallbackName: 'Colombia' },
  cz: { langs: ['cs', 'ces', 'cze'], tlds: ['.cz'], fallbackName: 'Czechia' },
  de: { langs: ['de', 'deu', 'ger'], itunesLang: 'de_de', tlds: ['.de'], fallbackName: 'Germany' },
  dk: { langs: ['da', 'dan'], tlds: ['.dk'], fallbackName: 'Denmark' },
  eg: { langs: ['ar', 'ara'], tlds: ['.eg'], fallbackName: 'Egypt' },
  es: { langs: ['es', 'spa'], itunesLang: 'es_es', tlds: ['.es'], fallbackName: 'Spain' },
  fi: { langs: ['fi', 'fin', 'sv'], tlds: ['.fi'], fallbackName: 'Finland' },
  fr: { langs: ['fr', 'fra', 'fre'], itunesLang: 'fr_fr', tlds: ['.fr'], fallbackName: 'France' },
  gb: { langs: ['en', 'eng'], itunesLang: 'en_gb', tlds: ['.uk', '.co.uk'], fallbackName: 'United Kingdom' },
  gr: { langs: ['el', 'ell', 'gre'], tlds: ['.gr'], fallbackName: 'Greece' },
  hk: { langs: ['zh', 'en'], tlds: ['.hk'], fallbackName: 'Hong Kong' },
  hr: { langs: ['hr', 'hrv'], tlds: ['.hr'], fallbackName: 'Croatia' },
  hu: { langs: ['hu', 'hun'], itunesLang: 'hu_hu', tlds: ['.hu'], fallbackName: 'Hungary' },
  id: { langs: ['id', 'ind'], tlds: ['.id'], fallbackName: 'Indonesia' },
  ie: { langs: ['en', 'ga'], tlds: ['.ie'], fallbackName: 'Ireland' },
  il: { langs: ['he', 'iw', 'heb'], tlds: ['.il'], fallbackName: 'Israel' },
  in: { langs: ['en', 'hi'], tlds: ['.in'], fallbackName: 'India' },
  it: { langs: ['it', 'ita'], itunesLang: 'it_it', tlds: ['.it'], fallbackName: 'Italy' },
  jp: { langs: ['ja', 'jpn'], itunesLang: 'ja_jp', tlds: ['.jp'], fallbackName: 'Japan' },
  kr: { langs: ['ko', 'kor'], itunesLang: 'ko_kr', tlds: ['.kr'], fallbackName: 'South Korea' },
  mx: { langs: ['es', 'spa'], itunesLang: 'es_mx', tlds: ['.mx'], fallbackName: 'Mexico' },
  nl: { langs: ['nl', 'nld', 'dut'], itunesLang: 'nl_nl', tlds: ['.nl'], fallbackName: 'Netherlands' },
  no: { langs: ['no', 'nb', 'nn', 'nor'], tlds: ['.no'], fallbackName: 'Norway' },
  nz: { langs: ['en', 'eng'], tlds: ['.nz'], fallbackName: 'New Zealand' },
  pl: { langs: ['pl', 'pol'], itunesLang: 'pl_pl', tlds: ['.pl'], fallbackName: 'Poland' },
  pt: { langs: ['pt', 'por'], itunesLang: 'pt_pt', tlds: ['.pt'], fallbackName: 'Portugal' },
  ro: { langs: ['ro', 'ron', 'rum'], tlds: ['.ro'], fallbackName: 'Romania' },
  ru: { langs: ['ru', 'rus'], itunesLang: 'ru_ru', tlds: ['.ru'], fallbackName: 'Russia' },
  sa: { langs: ['ar', 'ara'], tlds: ['.sa'], fallbackName: 'Saudi Arabia' },
  se: { langs: ['sv', 'swe'], itunesLang: 'sv_se', tlds: ['.se'], fallbackName: 'Sweden' },
  sg: { langs: ['en', 'zh', 'ms'], tlds: ['.sg'], fallbackName: 'Singapore' },
  sk: { langs: ['sk', 'slk', 'slo'], tlds: ['.sk'], fallbackName: 'Slovakia' },
  th: { langs: ['th', 'tha'], tlds: ['.th'], fallbackName: 'Thailand' },
  tr: { langs: ['tr', 'tur'], itunesLang: 'tr_tr', tlds: ['.tr'], fallbackName: 'Turkey' },
  tw: { langs: ['zh', 'zho'], tlds: ['.tw'], fallbackName: 'Taiwan' },
  ua: { langs: ['uk', 'ukr'], tlds: ['.ua'], fallbackName: 'Ukraine' },
  us: { langs: ['en', 'eng'], itunesLang: 'en_us', tlds: ['.us'], fallbackName: 'United States' },
  za: { langs: ['en', 'af'], tlds: ['.za'], fallbackName: 'South Africa' },
};

export const SUPPORTED_COUNTRY_CODES = Object.keys(COUNTRY_METADATA);

export function normalizeCountryCode(raw: string | undefined | null): string {
  const clean = (raw || '').trim().toLowerCase();
  if (!clean || clean === WORLDWIDE_COUNTRY_CODE) {
    return WORLDWIDE_COUNTRY_CODE;
  }
  if (clean in COUNTRY_METADATA) {
    return clean;
  }
  return WORLDWIDE_COUNTRY_CODE;
}

export interface CountryOption {
  code: string;
  name: string;
}

export function getCountryDisplayName(
  code: string,
  appLang: AppLanguage,
  worldwideLabel: string
): string {
  const norm = normalizeCountryCode(code);
  if (norm === WORLDWIDE_COUNTRY_CODE) {
    return worldwideLabel;
  }
  const meta = COUNTRY_METADATA[norm];
  try {
    const displayNames = new Intl.DisplayNames([appLang], { type: 'region' });
    const localized = displayNames.of(norm.toUpperCase());
    if (localized) return localized;
  } catch {
    // fallback below
  }
  return meta?.fallbackName || norm.toUpperCase();
}

export function getSortedCountryOptions(appLang: AppLanguage): CountryOption[] {
  let displayNames: Intl.DisplayNames | null = null;
  try {
    displayNames = new Intl.DisplayNames([appLang], { type: 'region' });
  } catch {
    displayNames = null;
  }

  return SUPPORTED_COUNTRY_CODES.map((code) => ({
    code,
    name:
      (displayNames ? displayNames.of(code.toUpperCase()) : undefined) ||
      COUNTRY_METADATA[code]?.fallbackName ||
      code.toUpperCase(),
  })).sort((a, b) => a.name.localeCompare(b.name, appLang));
}
