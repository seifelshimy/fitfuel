// Unit tests for the "loot card" logic (Seif Elshimy, 221856).
// It turns a product's category and nutrition facts into the rarity label and
// stat bars shown on every product card, so a mistake here shows on every screen.

import { describe, expect, it } from '@jest/globals';
import { NutritionFacts } from '@/models/product';
import { cardStats, classFor, detailStats, rarityFor } from '@/utils/loot';

const whey: NutritionFacts = { servingSize: '31 g', calories: 120, protein: 27, carbs: 1, fat: 0.5, sugar: 0.5 };

describe('rarityFor', () => {
  it('gives each category its rarity tier', () => {
    expect(rarityFor('protein')).toBe('EPIC');
    expect(rarityFor('creatine')).toBe('RARE');
    expect(rarityFor('pre-workout')).toBe('LEGENDARY');
    expect(rarityFor('vitamins')).toBe('COMMON');
    expect(rarityFor('snacks')).toBe('COMMON');
  });
});

describe('cardStats', () => {
  it('shows protein then sugar with their units', () => {
    const stats = cardStats(whey);
    expect(stats.map((s) => s.label)).toEqual(['Protein', 'Sugar']);
    expect(stats[0].value).toBe('27 g');
    expect(stats[1].value).toBe('0.5 g');
  });

  it('fills the protein bar relative to 30 g', () => {
    expect(cardStats(whey)[0].fill).toBeCloseTo(0.9);
  });

  it('never fills a bar past 100%', () => {
    const gainer = { ...whey, protein: 50, sugar: 45 };
    const [protein, sugar] = cardStats(gainer);
    expect(protein.fill).toBe(1);
    expect(sugar.fill).toBe(1);
  });

  it('shows an empty bar for zero, negative or missing numbers', () => {
    const bad = { ...whey, protein: 0, sugar: -3 };
    expect(cardStats(bad)[0].fill).toBe(0);
    expect(cardStats(bad)[1].fill).toBe(0);
    const broken = { ...whey, protein: Number.NaN };
    expect(cardStats(broken)[0].fill).toBe(0);
  });
});

describe('detailStats', () => {
  it('lists all five stats in a fixed order', () => {
    expect(detailStats(whey).map((s) => s.label)).toEqual(['Protein', 'Calories', 'Carbs', 'Fat', 'Sugar']);
  });

  it('keeps every bar between 0 and 1', () => {
    for (const s of detailStats({ ...whey, calories: 900, carbs: 80, fat: 40 })) {
      expect(s.fill).toBeGreaterThanOrEqual(0);
      expect(s.fill).toBeLessThanOrEqual(1);
    }
  });
});

describe('classFor', () => {
  it('turns each fitness goal into a class badge', () => {
    expect(classFor('muscle_gain')).toBe('Bulker');
    expect(classFor('fat_loss')).toBe('Shredder');
    expect(classFor('endurance')).toBe('Endurance');
    expect(classFor('general_health')).toBe('All-rounder');
  });

  it('shows Rookie when there is no profile yet', () => {
    expect(classFor(null)).toBe('Rookie');
    expect(classFor(undefined)).toBe('Rookie');
  });
});
