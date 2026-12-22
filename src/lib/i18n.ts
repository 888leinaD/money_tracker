import { getLocales } from 'expo-localization';

import { cs } from '@/i18n/cs';
import { de } from '@/i18n/de';
import { en } from '@/i18n/en';
import { pl } from '@/i18n/pl';
import { sk } from '@/i18n/sk';

import { useSettings } from './settings';

export type Language = 'en' | 'sk' | 'cs' | 'de' | 'pl';
export type LanguagePreference = 'system' | Language;

type PluralForm = 'one' | 'few' | 'many' | 'other';
/** A plain translation, or one per plural form for texts with a {count}. */
export type Entry = string | Partial<Record<PluralForm, string>>;
export type Dictionary = Record<string, Entry>;

const dictionaries: Record<Language, Dictionary> = { en, sk, cs, de, pl };

/** Each language in its own name, so people can find theirs. */
export const languageNames: Record<Language, string> = {
  en: 'English',
  sk: 'Slovenčina',
  cs: 'Čeština',
  de: 'Deutsch',
  pl: 'Polski',
};

const locales: Record<Language, string> = { en: 'en-US', sk: 'sk-SK', cs: 'cs-CZ', de: 'de-DE', pl: 'pl-PL' };

let systemLanguage: Language | undefined;

/** The phone's language if the app has it, else English. Read once per launch. */
function phoneLanguage(): Language {
  if (!systemLanguage) {
    const code = getLocales()[0]?.languageCode;
    systemLanguage = (Object.keys(dictionaries) as Language[]).find((language) => language === code) ?? 'en';
  }
  return systemLanguage;
}

export function currentLanguage(): Language {
  const chosen = useSettings.getState().language;
  return chosen === 'system' ? phoneLanguage() : chosen;
}

/** For dates and amounts, e.g. "sk-SK". */
export const currentLocale = () => locales[currentLanguage()];

/** Slavic languages have more plural forms than English: 1 deň, 2 dni, 5 dní. */
function pluralForm(language: Language, count: number): PluralForm {
  const n = Math.abs(count);
  if (language === 'sk' || language === 'cs') return n === 1 ? 'one' : n >= 2 && n <= 4 ? 'few' : 'other';
  if (language === 'pl') {
    if (n === 1) return 'one';
    const ten = n % 10;
    const hundred = n % 100;
    return ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14) ? 'few' : 'many';
  }
  return n === 1 ? 'one' : 'other';
}

/**
 * Translates an English text. Missing translations fall back to English, so nothing is ever blank.
 * `{name}` in the text is replaced from `params`; `count` also picks the plural form.
 */
export function t(text: string, params?: Record<string, string | number>): string {
  const language = currentLanguage();
  const entry = dictionaries[language][text] ?? dictionaries.en[text] ?? text;
  let result: string;
  if (typeof entry === 'string') result = entry;
  else {
    const form = pluralForm(language, Number(params?.count ?? 0));
    result = entry[form] ?? entry.other ?? entry.many ?? entry.one ?? text;
  }
  if (!params) return result;
  return result.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}
