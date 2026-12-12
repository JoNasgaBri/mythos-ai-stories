import type { LanguageId } from '../types/game';

export const SUPPORTED_LANGUAGES: Array<{
  id: LanguageId;
  short: string;
  label: string;
}> = [
  { id: 'pt-BR', short: 'PT', label: 'Português' },
  { id: 'en', short: 'EN', label: 'English' },
  { id: 'fr', short: 'FR', label: 'Français' },
];

export function getLocale(lang: LanguageId): string {
  switch (lang) {
    case 'en':
      return 'en-US';
    case 'fr':
      return 'fr-FR';
    default:
      return 'pt-BR';
  }
}

export function pickLang<T>(lang: LanguageId, pt: T, en: T, fr: T): T {
  if (lang === 'en') return en;
  if (lang === 'fr') return fr;
  return pt;
}

export const L = pickLang;

export function fmtNumberForLang(n: number, lang: LanguageId): string {
  return n.toLocaleString(getLocale(lang));
}

export function fmtDateForLang(
  ts: number | Date,
  lang: LanguageId,
  opts?: Intl.DateTimeFormatOptions,
): string {
  const date = ts instanceof Date ? ts : new Date(ts);
  return new Intl.DateTimeFormat(
    getLocale(lang),
    opts ?? {
      dateStyle: 'short',
      timeStyle: 'short',
    },
  ).format(date);
}
