import { describe, expect, it } from 'vitest';
import {
  CIGARETTE_EQUIVALENT_SOURCE,
  estimateCigaretteEquivalent,
} from '../../src/utils/cigaretteEquivalent.js';

describe('PM2.5 cigarette-equivalent estimate', () => {
  it('uses the 22 µg/m³ rule of thumb', () => {
    expect(estimateCigaretteEquivalent(22)).toBe(1);
    expect(estimateCigaretteEquivalent(44)).toBe(2);
    expect(estimateCigaretteEquivalent(11)).toBe(0.5);
  });

  it('rounds the communication estimate to two decimals', () => {
    expect(estimateCigaretteEquivalent(1)).toBe(0.05);
    expect(estimateCigaretteEquivalent(23.1)).toBe(1.05);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY, '22', null])(
    'returns zero for invalid input %s',
    (value) => {
      expect(estimateCigaretteEquivalent(value)).toBe(0);
    },
  );

  it('exports a source note with the health-risk limitation', () => {
    expect(CIGARETTE_EQUIVALENT_SOURCE).toContain('Berkeley Earth');
    expect(CIGARETTE_EQUIVALENT_SOURCE).toContain('22 µg/m³');
    expect(CIGARETTE_EQUIVALENT_SOURCE).toContain('not an inhaled-dose or medical equivalence');
  });
});
