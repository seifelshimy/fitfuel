// Mohamed Salim: Phase 2 unit test for the barcode scanner's stat helpers.
// These run on whatever the camera reads, including half-empty Open Food Facts
// entries, so the edge cases (zero calories, missing macros, silly values) matter
// more than the happy path.

import { ScannedSupplement } from '@/models/fitness';
import {
  FULL_CALORIES,
  FULL_PROTEIN_G,
  proteinPer100Kcal,
  scanStats,
} from '@/utils/scanStats';

const wheyScan: ScannedSupplement = {
  barcode: '0748927028669',
  name: 'Gold Standard 100% Whey',
  brand: 'Optimum Nutrition',
  category: 'protein',
  caloriesPerServing: 120,
  proteinGrams: 24,
  carbsGrams: 3,
  fatGrams: 1.5,
  isAuthenticFitFuelPartner: true,
  scannedAt: '2026-12-03T00:00:00.000Z',
};

describe('scanStats', () => {
  it('returns the four macro bars in a fixed order', () => {
    expect(scanStats(wheyScan).map((stat) => stat.label)).toEqual([
      'Protein',
      'Calories',
      'Carbs',
      'Fat',
    ]);
  });

  it('fills each bar as a fraction of a full serving', () => {
    const [protein, calories] = scanStats(wheyScan);

    expect(protein.fill).toBeCloseTo(24 / FULL_PROTEIN_G, 5);
    expect(calories.fill).toBeCloseTo(120 / FULL_CALORIES, 5);
  });

  it('formats values with their unit and trims trailing zeros', () => {
    const stats = scanStats(wheyScan);

    expect(stats[0].value).toBe('24 g');
    expect(stats[1].value).toBe('120');
    expect(stats[3].value).toBe('1.5 g');
  });

  it('never fills a bar past full, however big the number is', () => {
    const stats = scanStats({ ...wheyScan, proteinGrams: 900, caloriesPerServing: 9000 });

    stats.forEach((stat) => {
      expect(stat.fill).toBeGreaterThanOrEqual(0);
      expect(stat.fill).toBeLessThanOrEqual(1);
    });
  });

  it('treats missing or broken macros as an empty bar, not NaN', () => {
    const stats = scanStats({
      ...wheyScan,
      proteinGrams: Number.NaN,
      caloriesPerServing: -50,
      carbsGrams: 0,
      fatGrams: Number.POSITIVE_INFINITY,
    });

    stats.forEach((stat) => expect(Number.isFinite(stat.fill)).toBe(true));
    expect(stats[0].fill).toBe(0);
    expect(stats[1].fill).toBe(0);
    expect(stats[0].value).toBe('0 g');
    expect(stats[1].value).toBe('0');
  });
});

describe('proteinPer100Kcal', () => {
  it('works out how much protein each 100 kcal buys', () => {
    expect(proteinPer100Kcal(wheyScan)).toBe(20);
  });

  it('rounds to one decimal place', () => {
    expect(proteinPer100Kcal({ ...wheyScan, proteinGrams: 25, caloriesPerServing: 110 })).toBe(22.7);
  });

  it('returns null instead of Infinity when a tub has no calories', () => {
    expect(proteinPer100Kcal({ ...wheyScan, caloriesPerServing: 0 })).toBeNull();
  });

  it('returns null when the scan has no protein to report', () => {
    expect(proteinPer100Kcal({ ...wheyScan, proteinGrams: 0 })).toBeNull();
    expect(proteinPer100Kcal({ ...wheyScan, proteinGrams: Number.NaN })).toBeNull();
  });
});
