import { APP_LANGUAGES, DICTIONARIES, isAppLanguage, translate } from '@/core/i18n/translations';

describe('Multi-language i18n dictionary', () => {
  test('validates supported app languages', () => {
    expect(isAppLanguage('en')).toBe(true);
    expect(isAppLanguage('hinglish')).toBe(true);
    expect(isAppLanguage('hi')).toBe(true);
    expect(isAppLanguage('gu')).toBe(true);
    expect(isAppLanguage('fr')).toBe(false);
    expect(isAppLanguage(null)).toBe(false);
    expect(APP_LANGUAGES.length).toBe(4);
  });

  test('translates core navigation and interpolates placeholders', () => {
    expect(translate('en', 'tab_today')).toBe('Today');
    expect(translate('hinglish', 'tab_today')).toBe('Aaj');
    expect(translate('hi', 'tab_today')).toBe('आज');
    expect(translate('gu', 'tab_today')).toBe('આજે');

    expect(translate('en', 'today_pending_summary', { pending: 3, done: 2 })).toBe(
      '3 left · 2 completed'
    );
    expect(translate('hinglish', 'today_pending_summary', { pending: 3, done: 2 })).toBe(
      '3 baaki · 2 ho gaye'
    );
    expect(translate('hi', 'today_pending_summary', { pending: 1, done: 4 })).toBe('1 शेष · 4 पूर्ण');
    expect(translate('gu', 'today_pending_summary', { pending: 2, done: 5 })).toBe(
      '2 બાકી · 5 પૂર્ણ'
    );
  });

  test('every language dictionary covers all English keys', () => {
    const enKeys = Object.keys(DICTIONARIES.en);
    for (const lang of APP_LANGUAGES) {
      for (const k of enKeys) {
        expect(DICTIONARIES[lang.code][k as keyof typeof DICTIONARIES.en]).toBeTruthy();
      }
    }
  });
});
