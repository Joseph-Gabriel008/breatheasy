import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DISCLAIMER,
  parseAdvicePlan,
  parseAdviceRequest,
  parseChatRequest,
  parseChatResponse,
  parseForecast,
  parseProfile,
  stripControlChars,
  validateAdviceRequest,
  validateChatRequest,
  validateChatResponse,
} from '../../api/_lib/schemas.js';
import {
  validAdvicePayload,
  validChatPayload,
  validForecast,
  validPlan,
  validProfile,
} from './fixtures.js';

describe('runtime schemas', () => {
  it('strips control characters while preserving chat line breaks', () => {
    expect(stripControlChars(' A\u0000B\u001F ')).toBe('AB');
    expect(stripControlChars('Line 1\r\nLine\t2', { allowNewlines: true })).toBe('Line 1\nLine 2');
    const profile = validProfile({
      namedMembers: [
        { id: 'm\u00001', name: ' As\u0000ha ', age: 34, role: 'adult', sensitive: false },
      ],
      memberCount: 1,
    });
    expect(parseProfile(profile).namedMembers[0]).toMatchObject({ id: 'm1', name: 'Asha' });
    const chat = parseChatRequest(
      validChatPayload({ messages: [{ role: 'user', content: 'Hello\u0000\nWorld\t!' }] }),
    );
    expect(chat.messages[0].content).toBe('Hello\nWorld !');
  });

  it('accepts valid advice input and discards unrecognized properties', () => {
    const parsed = parseAdviceRequest({ ...validAdvicePayload(), secret: 'do-not-forward' });
    expect(parsed.aqi.usAqi).toBe(72);
    expect(parsed.forecast).toHaveLength(2);
    expect(parsed.profile.memberCount).toBe(2);
    expect(parsed).not.toHaveProperty('secret');
  });

  it.each([
    [{ ...validAdvicePayload(), language: 'es' }, 'language'],
    [{ ...validAdvicePayload(), aqi: { ...validAdvicePayload().aqi, usAqi: '72' } }, 'usAqi'],
    [{ ...validAdvicePayload(), aqi: { ...validAdvicePayload().aqi, pm25: -1 } }, 'pm25'],
    [
      { ...validAdvicePayload(), forecast: Array.from({ length: 49 }, () => validForecast()[0]) },
      'forecast',
    ],
    [{ ...validAdvicePayload(), forecast: [{ time: 'tomorrow', pm25: 1, usAqi: 2 }] }, 'time'],
  ])('rejects malformed advice input for %s', (payload, field) => {
    expect(() => parseAdviceRequest(payload)).toThrow(field);
  });

  it.each([
    [{ memberCount: 0 }, 'memberCount'],
    [{ memberCount: 13 }, 'memberCount'],
    [{ memberCount: 1.5 }, 'memberCount'],
    [{ commuteMode: 'helicopter' }, 'commuteMode'],
    [{ budget: 'free' }, 'budget'],
    [{ language: 'es' }, 'language'],
    [
      {
        namedMembers: [{ id: 'm1', name: 'Asha', age: 34, role: 'parent', sensitive: false }],
        memberCount: 1,
      },
      'role',
    ],
    [{ alertThreshold: 501 }, 'alertThreshold'],
    [{ childrenUnder5: 'yes' }, 'childrenUnder5'],
    [{ home: { purifier: true, sealedWindows: false } }, 'exhaust'],
  ])('rejects malformed family profile values %j', (overrides, field) => {
    expect(() => parseProfile(validProfile(overrides))).toThrow(field);
  });

  it('rejects too many named members and members exceeding memberCount', () => {
    const members = Array.from({ length: 13 }, (_, index) => ({
      id: String(index),
      name: 'Member',
      age: 30,
      role: 'adult',
      sensitive: false,
    }));
    expect(() => parseProfile(validProfile({ memberCount: 12, namedMembers: members }))).toThrow(
      'namedMembers',
    );
    expect(() =>
      parseProfile(validProfile({ memberCount: 1, namedMembers: members.slice(0, 2) })),
    ).toThrow('memberCount');
  });

  it('enforces message count, role enums, content bounds, and a user question', () => {
    expect(() =>
      parseChatRequest(validChatPayload({ messages: [{ role: 'system', content: 'Hello' }] })),
    ).toThrow('role');
    expect(() =>
      parseChatRequest(validChatPayload({ messages: [{ role: 'user', content: '' }] })),
    ).toThrow('content');
    expect(() =>
      parseChatRequest(
        validChatPayload({ messages: [{ role: 'user', content: 'x'.repeat(1201) }] }),
      ),
    ).toThrow('content');
    expect(() =>
      parseChatRequest(
        validChatPayload({
          messages: Array.from({ length: 7 }, () => ({ role: 'user', content: 'Hello' })),
        }),
      ),
    ).toThrow('messages');
    expect(() =>
      parseChatRequest(validChatPayload({ messages: [{ role: 'assistant', content: 'Hello' }] })),
    ).toThrow('user question');
    expect(
      parseChatRequest(
        validChatPayload({
          messages: [
            { role: 'assistant', content: 'Earlier' },
            { role: 'user', content: 'Now' },
          ],
        }),
      ).messages,
    ).toHaveLength(2);
  });

  it('accepts and sanitizes a complete advice plan', () => {
    const parsed = parseAdvicePlan({
      ...validPlan(),
      todayRisk: { level: 'High', reason: 'Take care.' },
    });
    expect(parsed.todayRisk.level).toBe('high');
    expect(Object.keys(parsed.indoorHacks)).toEqual([
      'ventilation',
      'cleaning',
      'cooking',
      'filtration',
      'plants',
      'diy',
      'purifier',
    ]);
    expect(parsed.emergencyWarningSigns.length).toBeGreaterThan(0);
  });

  it('rejects incomplete plans, invalid risk levels, and dangerous output markup', () => {
    const missingCategory = validPlan();
    delete missingCategory.indoorHacks.plants;
    expect(() => parseAdvicePlan(missingCategory)).toThrow('plants');
    expect(() =>
      parseAdvicePlan({ ...validPlan(), todayRisk: { level: 'unknown', reason: 'No.' } }),
    ).toThrow('level');
    expect(() =>
      parseAdvicePlan({ ...validPlan(), schoolAdvice: '<script>alert(1)</script>' }),
    ).toThrow('unsafe markup');
    expect(() => parseAdvicePlan({ ...validPlan(), memberRisks: [] })).toThrow('memberRisks');
    expect(() =>
      parseAdvicePlan({
        ...validPlan(),
        memberRisks: [{ ...validPlan().memberRisks[0], role: 'parent' }],
      }),
    ).toThrow('role');
  });

  it('normalizes plain-string chat output and enforces safe bounded objects', () => {
    expect(parseChatResponse('Keep windows closed.')).toEqual({
      reply: 'Keep windows closed.',
      disclaimer: DEFAULT_DISCLAIMER,
    });
    expect(
      parseChatResponse({ reply: 'Use a HEPA cleaner.', disclaimer: 'Not medical advice.' }),
    ).toEqual({ reply: 'Use a HEPA cleaner.', disclaimer: 'Not medical advice.' });
    expect(() =>
      parseChatResponse({ reply: 'x'.repeat(1201), disclaimer: 'General guidance.' }),
    ).toThrow('length');
    expect(() =>
      parseChatResponse({ reply: '<img src=x onerror=alert(1)>', disclaimer: 'General guidance.' }),
    ).toThrow('unsafe markup');
    expect(() =>
      parseChatResponse({ reply: 'word '.repeat(181), disclaimer: 'General guidance.' }),
    ).toThrow('too long');
  });

  it('exposes non-throwing validators with safe error strings', () => {
    expect(validateAdviceRequest(null)).toMatchObject({ valid: false });
    expect(validateChatRequest(validChatPayload()).valid).toBe(true);
    expect(validateChatResponse({ reply: 'Hello', disclaimer: 'General guidance.' }).valid).toBe(
      true,
    );
    expect(validateChatResponse(42).valid).toBe(false);
  });

  it('accepts the maximum forecast and rejects non-finite measurements', () => {
    const forecast = Array.from({ length: 48 }, (_, index) => ({
      time: `2026-11-27T${String(index % 24).padStart(2, '0')}:00`,
      pm25: 1,
      usAqi: 2,
    }));
    expect(parseForecast(forecast)).toHaveLength(48);
    expect(() => parseForecast([{ time: forecast[0].time, pm25: null, usAqi: 2 }])).toThrow('pm25');
  });
});
