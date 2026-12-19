import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import {
  APP_LANGUAGES,
  isAppLanguage,
  translate,
  type AppLanguage,
  type TranslationKey,
} from './translations';

const LANGUAGE_STORAGE_KEY = 'crebhar.prefs.language_v1';

export async function loadAppLanguage(): Promise<AppLanguage> {
  try {
    const raw = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isAppLanguage(raw) ? raw : 'en';
  } catch {
    return 'en';
  }
}

export async function saveAppLanguage(lang: AppLanguage): Promise<void> {
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Non-fatal preference error
  }
}

interface I18nState {
  language: AppLanguage;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setLanguage: (lang: AppLanguage) => Promise<void>;
}

export const useI18nStore = create<I18nState>((set) => ({
  language: 'en',
  hydrated: false,

  hydrate: async () => {
    const lang = await loadAppLanguage();
    set({ language: lang, hydrated: true });
  },

  setLanguage: async (lang) => {
    set({ language: lang });
    await saveAppLanguage(lang);
  },
}));

export { APP_LANGUAGES, isAppLanguage, translate } from './translations';
export type { AppLanguage, LanguageOption, TranslationKey } from './translations';

export function useI18n() {
  const language = useI18nStore((s) => s.language);
  const setLanguage = useI18nStore((s) => s.setLanguage);

  const t = (key: TranslationKey, vars?: Record<string, string | number>): string =>
    translate(language, key, vars);

  const speechLocale = APP_LANGUAGES.find((l) => l.code === language)?.speechLocale ?? 'en-IN';

  return {
    language,
    setLanguage,
    t,
    speechLocale,
    availableLanguages: APP_LANGUAGES,
  };
}
