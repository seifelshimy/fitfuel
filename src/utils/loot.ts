// "Loot" view of a product: the game-style labels shown on product cards.
// Pure functions only (no React), so they are easy to unit test.

import { FitnessGoal } from '@/models/fitness';
import { Category, NutritionFacts } from '@/models/product';

// Each category is shown as a rarity tier, like items in a game.
const RARITY: Record<Category, string> = {
  protein: 'EPIC',
  creatine: 'RARE',
  'pre-workout': 'LEGENDARY',
  vitamins: 'COMMON',
  snacks: 'COMMON',
};

export function rarityFor(category: Category): string {
  return RARITY[category] ?? 'COMMON';
}

export interface StatBar {
  label: string;
  value: string; // shown as text, e.g. "27 g"
  fill: number; // 0 to 1, how full the bar is
}

// Reference amounts per serving that count as a "full" bar.
const FULL_PROTEIN_G = 30;
const FULL_SUGAR_G = 20;
const FULL_CALORIES = 400;

function clamp01(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return n > 1 ? 1 : n;
}

// The two stats shown on a small card: protein (more is better) and sugar (less is better).
export function cardStats(n: NutritionFacts): StatBar[] {
  return [
    { label: 'Protein', value: `${n.protein} g`, fill: clamp01(n.protein / FULL_PROTEIN_G) },
    { label: 'Sugar', value: `${n.sugar} g`, fill: clamp01(n.sugar / FULL_SUGAR_G) },
  ];
}

// The full "item stats" panel on product details.
export function detailStats(n: NutritionFacts): StatBar[] {
  return [
    ...cardStats(n).slice(0, 1),
    { label: 'Calories', value: `${n.calories}`, fill: clamp01(n.calories / FULL_CALORIES) },
    { label: 'Carbs', value: `${n.carbs} g`, fill: clamp01(n.carbs / FULL_PROTEIN_G) },
    { label: 'Fat', value: `${n.fat} g`, fill: clamp01(n.fat / FULL_SUGAR_G) },
    cardStats(n)[1],
  ];
}

// The fitness goal from the profile, shown as a game "class" badge.
const CLASS_BY_GOAL: Record<FitnessGoal, string> = {
  muscle_gain: 'Bulker',
  fat_loss: 'Shredder',
  endurance: 'Endurance',
  general_health: 'All-rounder',
};

export function classFor(goal: FitnessGoal | null | undefined): string {
  return goal ? CLASS_BY_GOAL[goal] ?? 'Rookie' : 'Rookie';
}
