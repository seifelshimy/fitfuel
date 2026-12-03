// Unit tests for the Firestore product mapper and the shop labels: stock badge,
// quantity limit, loot tags, share text, promo ticker, greeting, "Matches your build"
// and the "Today's fuel" protein gauge (Ahmed Mohamed, 234808).

import { describe, expect, it } from '@jest/globals';
import { Product } from '@/models/product';
import { Reminder } from '@/models/reminder';
import { toProduct } from '@/utils/productMapper';
import { EMPTY_PROGRESS } from '@/utils/quests';
import {
  greetingFor,
  lootTag,
  matchesBuild,
  maxQuantityFor,
  productForQuest,
  proteinFuel,
  shareMessage,
  stockBadge,
  stockFill,
  tickerItems,
} from '@/utils/shopLabels';

function product(overrides: Partial<Product>): Product {
  return {
    id: 'p',
    name: 'Product',
    brand: 'Brand',
    category: 'protein',
    description: '',
    goals: [],
    flavors: [],
    sizes: [{ label: '1 kg', price: 1000 }],
    nutrition: { servingSize: '30 g', calories: 120, protein: 0, carbs: 3, fat: 1, sugar: 1 },
    rating: 4,
    reviewCount: 10,
    inStock: true,
    featured: false,
    ...overrides,
  };
}

const whey = product({
  id: 'whey',
  name: 'Gold Whey Isolate',
  goals: ['build-muscle'],
  sizes: [{ label: '2 lb', price: 3150 }],
  nutrition: { servingSize: '31 g', calories: 120, protein: 27, carbs: 1, fat: 0.5, sugar: 0.5 },
  rating: 4.7,
  featured: true,
  stockCount: 20,
});
const creatine = product({
  id: 'creatine',
  name: 'Micronized Creatine',
  category: 'creatine',
  goals: ['build-muscle'],
  sizes: [{ label: '300 g', price: 1250 }],
  rating: 4.9,
  stockCount: 3,
});
const multi = product({ id: 'multi', name: 'Daily Multivitamin', category: 'vitamins', goals: ['stay-healthy'], rating: 4.2 });
const gainerSoldOut = product({
  id: 'gainer',
  name: 'Mass Gainer',
  goals: ['build-muscle'],
  nutrition: { servingSize: '150 g', calories: 600, protein: 50, carbs: 100, fat: 5, sugar: 10 },
  rating: 5,
  inStock: false,
});
const ALL = [whey, creatine, multi, gainerSoldOut];

describe('toProduct (Firestore document -> Product)', () => {
  it('reads a complete document and drops bad list values', () => {
    const p = toProduct('abc', {
      name: 'Gold Whey',
      brand: 'Optimum',
      category: 'protein',
      goals: ['build-muscle', 'fly'],
      flavors: ['Chocolate', 3],
      sizes: [{ label: '2 lb', price: 2400 }],
      nutrition: { servingSize: '30 g', calories: 120, protein: 24, carbs: 3, fat: 1, sugar: 1 },
      rating: 4.8,
      reviewCount: 12,
      inStock: true,
      featured: true,
      stockCount: 3,
    });
    expect(p.id).toBe('abc');
    expect(p.goals).toEqual(['build-muscle']);
    expect(p.flavors).toEqual(['Chocolate']);
    expect(p.stockCount).toBe(3);
    expect(p.inStock).toBe(true);
    expect(p.featured).toBe(true);
  });

  it('fills safe defaults for a nearly empty document', () => {
    const p = toProduct('x', { category: 'pizza', rating: 9, sizes: [] });
    expect(p.name).toBe('Unnamed product');
    expect(p.category).toBe('protein');
    expect(p.rating).toBe(5);
    expect(p.sizes).toEqual([{ label: '1 pack', price: 0 }]);
    expect(p.nutrition.calories).toBe(0);
    expect(p.stockCount).toBeUndefined();
    expect(p.inStock).toBe(true);
  });

  it('treats 0 units left as sold out', () => {
    expect(toProduct('x', { inStock: true, stockCount: 0 }).inStock).toBe(false);
    expect(toProduct('x', { inStock: false, stockCount: 9 }).inStock).toBe(false);
  });
});

describe('stock labels', () => {
  it('shows SOLD OUT, ONLY X LEFT, or nothing', () => {
    expect(stockBadge({ inStock: false, stockCount: 10 })).toEqual({ level: 'out', label: 'SOLD OUT' });
    expect(stockBadge({ inStock: true, stockCount: 0 })).toEqual({ level: 'out', label: 'SOLD OUT' });
    expect(stockBadge({ inStock: true, stockCount: 3 })).toEqual({ level: 'low', label: 'ONLY 3 LEFT' });
    expect(stockBadge({ inStock: true, stockCount: 20 })).toEqual({ level: 'ok', label: null });
    expect(stockBadge({ inStock: true, stockCount: undefined })).toEqual({ level: 'ok', label: null });
  });

  it('fills the stock bar against twice the low-stock limit', () => {
    expect(stockFill({ inStock: true, stockCount: 5 })).toBe(0.5);
    expect(stockFill({ inStock: true, stockCount: 50 })).toBe(1);
    expect(stockFill({ inStock: false, stockCount: 5 })).toBe(0);
  });

  it('never allows more units than are left', () => {
    expect(maxQuantityFor({ inStock: true, stockCount: 3 }, 10)).toBe(3);
    expect(maxQuantityFor({ inStock: true, stockCount: 50 }, 10)).toBe(10);
    expect(maxQuantityFor({ inStock: true, stockCount: undefined }, 10)).toBe(10);
    expect(maxQuantityFor({ inStock: false, stockCount: 5 }, 10)).toBe(0);
  });

  it('tags loot cards with the stock warning first, then HOT', () => {
    expect(lootTag(creatine)).toBe('ONLY 3 LEFT');
    expect(lootTag(whey)).toBe('HOT');
    expect(lootTag(multi)).toBeNull();
    expect(lootTag({ ...whey, inStock: false })).toBe('SOLD OUT');
  });
});

describe('shareMessage', () => {
  it('mentions the price, rarity and units left', () => {
    expect(shareMessage(creatine, 'fitfuel://product/creatine')).toBe(
      'Micronized Creatine · EGP 1,250\nFound this on FitFuel. Rare drop, only 3 left.\nfitfuel://product/creatine',
    );
    expect(shareMessage(whey, 'link')).toContain('Epic drop.');
  });
});

describe('tickerItems', () => {
  it('lists free delivery, active promo codes, hot items and low stock', () => {
    const items = tickerItems(ALL);
    expect(items[0]).toBe('FREE DELIVERY OVER EGP 2,000');
    expect(items.some((t) => t.includes('FITFUEL10'))).toBe(true);
    expect(items.some((t) => t.includes('EXPIRED50'))).toBe(false);
    expect(items).toContain('HOT: GOLD WHEY ISOLATE');
    expect(items).toContain('ONLY 3 LEFT: MICRONIZED CREATINE');
    expect(items.some((t) => t.includes('MULTIVITAMIN'))).toBe(false);
  });
});

describe('greetingFor', () => {
  it('changes with the time of day', () => {
    expect(greetingFor(new Date(2026, 11, 3, 8))).toBe('Good morning');
    expect(greetingFor(new Date(2026, 11, 3, 13))).toBe('Good afternoon');
    expect(greetingFor(new Date(2026, 11, 3, 20))).toBe('Good evening');
  });
});

describe('matchesBuild', () => {
  it("keeps the products for the player's goal, buyable first, then best rated", () => {
    expect(matchesBuild(ALL, 'muscle_gain').map((p) => p.id)).toEqual(['creatine', 'whey', 'gainer']);
    expect(matchesBuild(ALL, 'general_health').map((p) => p.id)).toEqual(['multi']);
  });

  it('shows the featured items when there is no fitness profile', () => {
    expect(matchesBuild(ALL, null).map((p) => p.id)).toEqual(['whey']);
  });
});

describe("proteinFuel (Today's fuel)", () => {
  // 3 Dec 2026 is a Thursday.
  const thursday = new Date(2026, 11, 3, 12, 0);
  const quest = (id: string, name: string, days: Reminder['days']): Reminder => ({
    id,
    supplementName: name,
    dose: '1 scoop',
    time: '08:00',
    days,
    enabled: true,
  });
  const reminders = [quest('a', 'Gold Whey', ['thu']), quest('b', 'Micronized Creatine', ['thu']), quest('c', 'Gold Whey', ['mon'])];
  const today = (ids: string[]) => ({ ...EMPTY_PROGRESS, doneToday: { day: '2026-12-03', ids } });

  it('matches a quest to its product by name', () => {
    expect(productForQuest(reminders[0], ALL)?.id).toBe('whey');
    expect(productForQuest(quest('x', 'Pizza', ['thu']), ALL)).toBeUndefined();
  });

  it("adds the protein of today's finished quests and suggests the best in-stock product", () => {
    const fuel = proteinFuel(156, reminders, today(['a', 'b']), ALL, thursday);
    expect(fuel.eaten).toBe(27);
    expect(fuel.target).toBe(156);
    expect(fuel.fill).toBeCloseTo(27 / 156);
    // The sold-out gainer has more protein but cannot be bought, so whey is suggested.
    expect(fuel.message).toBe('129 g to go · one serving of Gold Whey Isolate gets you 27 g closer');
  });

  it('ignores ticks from another day and quests not due today', () => {
    const yesterday = { ...EMPTY_PROGRESS, doneToday: { day: '2026-12-02', ids: ['a'] } };
    expect(proteinFuel(156, reminders, yesterday, ALL, thursday).eaten).toBe(0);
    expect(proteinFuel(156, reminders, today(['c']), ALL, thursday).eaten).toBe(0);
  });

  it('caps the gauge at full and handles a missing target', () => {
    const full = proteinFuel(20, reminders, today(['a']), ALL, thursday);
    expect(full.fill).toBe(1);
    expect(full.message).toBe('Target reached. Fully fuelled today!');
    expect(proteinFuel(0, reminders, today(['a']), ALL, thursday).message).toMatch(/fitness profile/);
  });
});
