// Labels for the shop screens (Ahmed Mohamed, Phase 2): the promo ticker, the greeting,
// the "Today's fuel" protein gauge, "Matches your build", loot tags and the
// "Only X left" / SOLD OUT stock badge.
// Pure functions with no React, so they are unit tested in __tests__/shopLabels.test.ts.

import { FitnessGoal } from '@/models/fitness';
import { Goal, Product, startingPrice } from '@/models/product';
import { Reminder } from '@/models/reminder';
import { FREE_DELIVERY_THRESHOLD, PROMO_CODES } from './cartPricing';
import { formatPrice } from './format';
import { rarityFor } from './loot';
import { doneIdsToday, QuestProgress, questsForDay } from './quests';
import { LOW_STOCK_LIMIT, stockLevel, StockLevel } from './stock';

// ---------- stock ----------

export interface StockBadge {
  level: StockLevel;
  /** Text for the badge, or null when there is nothing to warn about. */
  label: string | null;
}

/** "SOLD OUT", "ONLY 3 LEFT", or no badge. The logic itself is Seif's stockLevel(). */
export function stockBadge(p: Pick<Product, 'inStock' | 'stockCount'>): StockBadge {
  const level = stockLevel(p.stockCount, p.inStock);
  if (level === 'out') return { level, label: 'SOLD OUT' };
  if (level === 'low') return { level, label: `ONLY ${p.stockCount} LEFT` };
  return { level, label: null };
}

/** How full the "units left" bar is: a full bar is twice the low-stock limit. */
export function stockFill(p: Pick<Product, 'inStock' | 'stockCount'>): number {
  if (stockLevel(p.stockCount, p.inStock) === 'out') return 0;
  if (p.stockCount === undefined) return 1;
  return Math.min(1, p.stockCount / (LOW_STOCK_LIMIT * 2));
}

/** How many units a shopper may add: never more than what is left in stock. */
export function maxQuantityFor(p: Pick<Product, 'inStock' | 'stockCount'>, limit: number): number {
  if (stockLevel(p.stockCount, p.inStock) === 'out') return 0;
  return p.stockCount === undefined ? limit : Math.min(limit, p.stockCount);
}

/** The small tag in the corner of a loot card: stock warning first, then HOT for featured items. */
export function lootTag(p: Pick<Product, 'inStock' | 'stockCount' | 'featured'>): string | null {
  const badge = stockBadge(p);
  if (badge.label) return badge.label;
  return p.featured ? 'HOT' : null;
}

// ---------- sharing ----------

function titleCase(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/** The text sent through the phone's share sheet. */
export function shareMessage(p: Product, link: string): string {
  const rarity = titleCase(rarityFor(p.category));
  const badge = stockBadge(p);
  const hook =
    badge.level === 'low' ? `${rarity} drop, only ${p.stockCount} left.` : badge.level === 'out' ? `${rarity} drop, sold out for now.` : `${rarity} drop.`;
  return `${p.name} · ${formatPrice(startingPrice(p))}\nFound this on FitFuel. ${hook}\n${link}`;
}

// ---------- Home ----------

/** The messages that scroll across the top of Home. */
export function tickerItems(products: Product[]): string[] {
  const promos = Object.values(PROMO_CODES)
    .filter((r) => r.isActive)
    .map((r) => `CODE ${r.code}: ${r.description.toUpperCase()}`);
  const hot = products
    .filter((p) => p.featured && stockBadge(p).level === 'ok')
    .slice(0, 2)
    .map((p) => `HOT: ${p.name.toUpperCase()}`);
  const lowStock = products
    .filter((p) => stockBadge(p).level === 'low')
    .slice(0, 3)
    .map((p) => `${stockBadge(p).label}: ${p.name.toUpperCase()}`);
  return [`FREE DELIVERY OVER ${formatPrice(FREE_DELIVERY_THRESHOLD).toUpperCase()}`, ...promos, ...hot, ...lowStock];
}

/** "Good morning" before 12:00, "Good afternoon" before 17:00, then "Good evening". */
export function greetingFor(now: Date): string {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// The fitness profile's goal (Mohamed) mapped onto the product goals.
const PRODUCT_GOAL: Record<FitnessGoal, Goal> = {
  muscle_gain: 'build-muscle',
  fat_loss: 'lose-weight',
  endurance: 'stay-healthy',
  general_health: 'stay-healthy',
};

export function productGoalFor(goal: FitnessGoal): Goal {
  return PRODUCT_GOAL[goal];
}

/** "Matches your build": products for the player's goal, ones you can buy first, then best rated. */
export function matchesBuild(products: Product[], goal: FitnessGoal | null | undefined): Product[] {
  const list = goal ? products.filter((p) => p.goals.includes(PRODUCT_GOAL[goal])) : products.filter((p) => p.featured);
  return [...list].sort((a, b) => {
    const soldOut = Number(stockBadge(a).level === 'out') - Number(stockBadge(b).level === 'out');
    return soldOut !== 0 ? soldOut : b.rating - a.rating;
  });
}

export interface ProteinFuel {
  /** Protein (g) from the supplements in today's finished quests. */
  eaten: number;
  /** Daily protein target (g) from the fitness profile. */
  target: number;
  /** 0 to 1, how full the gauge is. */
  fill: number;
  message: string;
}

/** Finds the shop product a quest is about, by name ("Gold Whey" quest -> "Gold Whey Isolate"). */
export function productForQuest(reminder: Reminder, products: Product[]): Product | undefined {
  const name = reminder.supplementName.trim().toLowerCase();
  if (!name) return undefined;
  return products.find((p) => {
    const product = p.name.toLowerCase();
    return product.includes(name) || name.includes(product);
  });
}

/**
 * "Today's fuel": protein taken today (one serving of each supplement in a finished
 * quest) against the profile's daily protein target, plus a tip for closing the gap.
 */
export function proteinFuel(
  target: number,
  reminders: Reminder[],
  progress: QuestProgress,
  products: Product[],
  now: Date,
): ProteinFuel {
  const doneIds = doneIdsToday(progress, now);
  const eaten = Math.round(
    questsForDay(reminders, now)
      .filter((r) => doneIds.includes(r.id))
      .reduce((sum, r) => sum + (productForQuest(r, products)?.nutrition.protein ?? 0), 0),
  );
  const safeTarget = Math.max(0, Math.round(target));
  const left = Math.max(0, safeTarget - eaten);

  let message: string;
  if (safeTarget === 0) {
    message = 'Set up your fitness profile to get a protein target.';
  } else if (left === 0) {
    message = 'Target reached. Fully fuelled today!';
  } else {
    // Suggest the in-stock product with the most protein per serving.
    const best = products
      .filter((p) => stockBadge(p).level !== 'out' && p.nutrition.protein > 0)
      .sort((a, b) => b.nutrition.protein - a.nutrition.protein)[0];
    message = best
      ? `${left} g to go · one serving of ${best.name} gets you ${best.nutrition.protein} g closer`
      : `${left} g to go today`;
  }
  return { eaten, target: safeTarget, fill: safeTarget === 0 ? 0 : Math.min(1, eaten / safeTarget), message };
}
