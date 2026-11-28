import { describe, expect, it } from 'vitest';
import { LANGUAGES, translate, translations } from '../../src/data/translations.js';

describe('translations', () => {
  it('exports English, Tamil, and Hindi with native labels', () => {
    expect(LANGUAGES).toEqual([
      { code: 'en', label: 'English', nativeLabel: 'English' },
      { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
      { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
    ]);
  });

  it('provides at least 100 matching flat keys in every language', () => {
    const englishKeys = Object.keys(translations.en).sort();
    expect(englishKeys.length).toBeGreaterThanOrEqual(100);
    LANGUAGES.forEach(({ code }) => {
      expect(Object.keys(translations[code]).sort()).toEqual(englishKeys);
      Object.values(translations[code]).forEach((value) => expect(typeof value).toBe('string'));
    });
  });

  it('translates supported languages', () => {
    expect(translate('en', 'nav.dashboard')).toBe('Dashboard');
    expect(translate('ta', 'nav.dashboard')).toBe('முகப்புப் பலகை');
    expect(translate('hi', 'nav.dashboard')).toBe('डैशबोर्ड');
  });

  it('falls back to English for unsupported languages', () => {
    expect(translate('fr', 'common.save')).toBe('Save');
    expect(translate(null, 'common.save')).toBe('Save');
  });

  it('falls back to English when a localized key is missing', () => {
    const original = translations.ta['nav.home'];
    delete translations.ta['nav.home'];
    try {
      expect(translate('ta', 'nav.home')).toBe('Home');
    } finally {
      translations.ta['nav.home'] = original;
    }
  });

  it('returns the key when no translation exists', () => {
    expect(translate('en', 'missing.key')).toBe('missing.key');
    expect(translate('en', '')).toBe('');
  });

  it('interpolates every scalar placeholder and leaves unknown placeholders intact', () => {
    expect(
      translate('en', 'plan.todayReason', {
        aqi: 120,
        category: 'Unhealthy for Sensitive Groups',
        member: 'Asha',
        level: 'High risk',
      }),
    ).toBe(
      'AQI 120 (Unhealthy for Sensitive Groups); Asha needs the most protection. Overall risk: High risk.',
    );
    expect(translate('en', 'plan.todayReason', { aqi: 100 })).toContain('{category}');
  });

  it('does not evaluate object placeholders or inherited properties', () => {
    expect(translate('en', 'plan.why', { aqi: { value: 10 } })).toContain('{aqi}');
    expect(translate('en', 'toString')).toBe('toString');
  });
});
