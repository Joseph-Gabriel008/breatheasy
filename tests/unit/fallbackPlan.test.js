import { describe, expect, it } from 'vitest';
import { buildFallbackPlan } from '../../src/utils/fallbackPlan.js';
import { validatePlan } from '../../src/utils/validators.js';
import { forecast, validAqi, validProfile } from './fixtures.js';

const requiredKeys = [
  'todayRisk',
  'memberRisks',
  'outdoorWindows',
  'schoolAdvice',
  'commuteAdvice',
  'maskGuidance',
  'lowEmissionAlternatives',
  'indoorHacks',
  'kidsAndElderlyCare',
  'emergencyWarningSigns',
  'whyThisAdvice',
  'commuteTip',
];

describe('buildFallbackPlan', () => {
  it('returns the complete deterministic plan schema', () => {
    const input = { aqi: validAqi, forecast, profile: validProfile, language: 'en' };
    const plan = buildFallbackPlan(input);
    expect(Object.keys(plan)).toEqual(requiredKeys);
    expect(validatePlan(plan)).toBe(true);
    expect(buildFallbackPlan(input)).toEqual(plan);
  });

  it('escalates risk for the most vulnerable named member', () => {
    const plan = buildFallbackPlan({ aqi: 120, profile: validProfile });
    const infant = plan.memberRisks.find(({ name }) => name === 'Asha');
    const adult = plan.memberRisks.find(({ name }) => name === 'Ravi');
    expect(plan.todayRisk.level).toBe('high');
    expect(plan.todayRisk.reason).toContain('Asha');
    expect(infant.riskLevel).toBe('high');
    expect(adult.riskLevel).toBe('moderate');
  });

  it('includes vulnerable groups not represented in the named-member list', () => {
    const plan = buildFallbackPlan({
      aqi: 120,
      profile: {
        ...validProfile,
        namedMembers: [validProfile.namedMembers[1]],
        childrenUnder5: false,
      },
    });
    expect(plan.memberRisks.map(({ name }) => name)).toContain(
      'Respiratory-sensitive family member',
    );
    expect(plan.memberRisks.find(({ name }) => name === 'Ravi').riskLevel).toBe('moderate');
  });

  it('represents unnamed vulnerable groups when no members are named', () => {
    const plan = buildFallbackPlan({
      aqi: 175,
      profile: { childrenUnder5: true, elderly: true, respiratorySensitive: true },
    });
    expect(plan.memberRisks.map(({ role }) => role)).toEqual(
      expect.arrayContaining(['infant', 'elderly']),
    );
    expect(plan.memberRisks.every(({ riskLevel }) => riskLevel === 'very-high')).toBe(true);
  });

  it('selects only forecast windows whose peak AQI is at most 100', () => {
    const plan = buildFallbackPlan({ aqi: 170, forecast, profile: validProfile });
    expect(plan.outdoorWindows).toHaveLength(2);
    expect(plan.outdoorWindows[0]).toMatchObject({
      start: '2026-11-01T10:00:00Z',
      end: '2026-11-01T11:00:00.000Z',
    });
    expect(plan.outdoorWindows[1]).toMatchObject({
      start: '2026-11-01T06:00:00Z',
      end: '2026-11-01T08:00:00.000Z',
    });
  });

  it('avoids generic outdoor advice when current and forecast air are unsafe', () => {
    const plan = buildFallbackPlan({ aqi: 260, forecast: [], profile: validProfile });
    expect(plan.todayRisk.level).toBe('very-high');
    expect(plan.outdoorWindows).toEqual([]);
    expect(plan.schoolAdvice).toMatch(/staying home/i);
    expect(plan.maskGuidance).toMatch(/filtered indoor air/i);
  });

  it('tailors home filtration and budget alternatives', () => {
    const plan = buildFallbackPlan({
      aqi: 190,
      profile: { ...validProfile, budget: 'low' },
    });
    expect(plan.indoorHacks.purifier[0]).toContain('existing purifier');
    expect(plan.lowEmissionAlternatives.join(' ')).toContain('lower-cost shared transit');
    expect(plan.lowEmissionAlternatives.join(' ')).not.toContain('Walking or cycling');
  });

  it('uses supported-language advice while retaining canonical risk keys', () => {
    const plan = buildFallbackPlan({ aqi: 120, profile: validProfile, language: 'ta' });
    expect(plan.todayRisk.level).toBe('high');
    expect(plan.schoolAdvice).toMatch(/பள்ளி/);
    expect(plan.todayRisk.reason).toMatch(/அபாயம்/);
    expect(validatePlan(plan)).toBe(true);
  });

  it('handles unavailable inputs with safe defaults and emergency guidance', () => {
    const plan = buildFallbackPlan({ aqi: Number.NaN, profile: null, language: 'xx' });
    expect(validatePlan(plan)).toBe(true);
    expect(plan.todayRisk.level).toBe('moderate');
    expect(plan.emergencyWarningSigns.length).toBeGreaterThanOrEqual(3);
    expect(plan.indoorHacks.diy.join(' ')).toMatch(/MERV-13/);
  });
});
