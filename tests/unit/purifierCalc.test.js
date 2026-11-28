import { describe, expect, it } from 'vitest';
import { calculateRoomAir, cadrForRoom } from '../../src/utils/purifierCalc.js';
import { ACH_TARGET } from '../../src/utils/constants.js';

describe('room air and purifier sizing', () => {
  it('calculates the required CADR from metric volume', () => {
    expect(cadrForRoom(60)).toBe(60 * ACH_TARGET);
    expect(cadrForRoom(0)).toBe(0);
    expect(cadrForRoom(-1)).toBe(0);
  });

  it('converts feet to cubic metres correctly', () => {
    const result = calculateRoomAir({ length: 10, width: 10, ceilingHeight: 8 });
    const expectedVolume = 10 * 10 * 8 * 0.3048 ** 3;
    expect(result.volumeM3).toBeCloseTo(expectedVolume, 2);
    expect(result.recommendedCadr).toBeCloseTo(expectedVolume * ACH_TARGET, 1);
    expect(result.unit).toBe('ft');
  });

  it('calculates ACH and adequacy for a metric room', () => {
    const result = calculateRoomAir({
      length: 5,
      width: 4,
      ceilingHeight: 3,
      unit: 'm',
      cadr: 288,
    });
    expect(result.volumeM3).toBe(60);
    expect(result.ach).toBe(4.8);
    expect(result.adequate).toBe(true);
    expect(result.explanation).toContain('meets');
  });

  it('recommends a larger purifier when CADR is insufficient', () => {
    const result = calculateRoomAir({
      length: 5,
      width: 4,
      ceilingHeight: 3,
      unit: 'm',
      cadr: 120,
    });
    expect(result.ach).toBe(2);
    expect(result.adequate).toBe(false);
    expect(result.recommendedCadr).toBe(288);
    expect(result.explanation).toContain('does not meet');
  });

  it('returns null ACH when CADR is not supplied', () => {
    const result = calculateRoomAir({ length: 4, width: 3, ceilingHeight: 2.5, unit: 'm' });
    expect(result.volumeM3).toBe(30);
    expect(result.ach).toBeNull();
    expect(result.adequate).toBe(false);
    expect(result.explanation).toContain('144');
  });

  it('handles invalid dimensions and units without throwing', () => {
    const result = calculateRoomAir({ length: '10', width: 4, ceilingHeight: 3, unit: 'yards' });
    expect(result.volumeM3).toBe(0);
    expect(result.recommendedCadr).toBe(0);
    expect(result.adequate).toBe(false);
    expect(result.explanation).toMatch(/positive numeric dimensions/);
  });
});
