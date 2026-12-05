// Mohamed Salim: turns a scanned supplement's macros into the segmented stat bars
// shown on the scan result card. Pure functions only (no React), so they are easy
// to unit test. This mirrors @/utils/loot for shop products, but a scanned tub has
// its own field names and can arrive from Open Food Facts with missing numbers.

import { ScannedSupplement } from '@/models/fitness';
import { clampFill } from '@/utils/fitnessCalculator';
import { StatBar } from '@/utils/loot';

/** A serving that would fill the bar completely. */
export const FULL_CALORIES = 400;
export const FULL_PROTEIN_G = 30;
export const FULL_CARBS_G = 30;
export const FULL_FAT_G = 20;

/** Rounds a macro for display: whole numbers stay whole, 1.5 g stays 1.5 g. */
function show(amount: number, unit: string): string {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 0;
  return `${Math.round(safe * 10) / 10}${unit}`;
}

export function scanStats(scan: ScannedSupplement): StatBar[] {
  return [
    {
      label: 'Protein',
      value: show(scan.proteinGrams, ' g'),
      fill: clampFill(scan.proteinGrams / FULL_PROTEIN_G),
    },
    {
      label: 'Calories',
      value: show(scan.caloriesPerServing, ''),
      fill: clampFill(scan.caloriesPerServing / FULL_CALORIES),
    },
    {
      label: 'Carbs',
      value: show(scan.carbsGrams, ' g'),
      fill: clampFill(scan.carbsGrams / FULL_CARBS_G),
    },
    {
      label: 'Fat',
      value: show(scan.fatGrams, ' g'),
      fill: clampFill(scan.fatGrams / FULL_FAT_G),
    },
  ];
}

/**
 * Protein per 100 kcal: the quick "is this tub worth it" number.
 * Returns null when the product has no calories or no protein, so the card hides
 * the tag instead of printing Infinity or NaN.
 */
export function proteinPer100Kcal(scan: ScannedSupplement): number | null {
  if (!Number.isFinite(scan.caloriesPerServing) || scan.caloriesPerServing <= 0) return null;
  if (!Number.isFinite(scan.proteinGrams) || scan.proteinGrams <= 0) return null;
  return Math.round((scan.proteinGrams / scan.caloriesPerServing) * 100 * 10) / 10;
}
