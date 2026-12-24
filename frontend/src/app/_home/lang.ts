import { createContext, use } from 'react';

export type Lang = 'de' | 'en';

function textsIn(lang: Lang) {
  const german = lang === 'de';
  const num = (value: number, digits = 1) =>
    german ? value.toFixed(digits).replace('.', ',') : value.toFixed(digits);
  return {
    lang,
    t: <T>(de: T, en: T) => (german ? de : en),
    num,
    eur: (value: number, digits = 2) =>
      german ? `${num(value, digits)}\u00a0€` : `€${num(value, digits)}`,
  };
}

export const TEXTS = { de: textsIn('de'), en: textsIn('en') };

export const LangContext = createContext(TEXTS.de);

export function useTexts() {
  return use(LangContext);
}
