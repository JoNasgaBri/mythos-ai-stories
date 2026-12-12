import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { LanguageId } from '../types/game';
import {
  fmtDateForLang,
  fmtNumberForLang,
  getLocale,
  L,
  pickLang,
  SUPPORTED_LANGUAGES,
} from './pure';

export {
  fmtDateForLang,
  fmtNumberForLang,
  getLocale,
  L,
  pickLang,
  SUPPORTED_LANGUAGES,
};

export interface I18nContextValue {
  language: LanguageId;
  locale: string;
  tr: (pt: string, en: string, fr: string) => string;
  pick: <T>(map: Record<LanguageId, T>) => T;
  fmtNumber: (n: number) => string;
  fmtDate: (ts: number | Date, opts?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'pt-BR',
  locale: 'pt-BR',
  tr: (pt) => pt,
  pick: (map) => map['pt-BR'],
  fmtNumber: (n) => n.toLocaleString('pt-BR'),
  fmtDate: (ts, opts) => fmtDateForLang(ts, 'pt-BR', opts),
});

export function I18nProvider({
  language,
  children,
}: {
  language: LanguageId;
  children: ReactNode;
}) {
  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      locale: getLocale(language),
      tr: (pt, en, fr) => pickLang(language, pt, en, fr),
      pick: (map) => map[language] ?? map['pt-BR'],
      fmtNumber: (n) => fmtNumberForLang(n, language),
      fmtDate: (ts, opts) => fmtDateForLang(ts, language, opts),
    }),
    [language],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
