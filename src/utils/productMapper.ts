// Turns a Firestore "products" document into a Product (Ahmed Mohamed, Phase 2).
// Pure function with no Firebase calls, so it is unit tested in __tests__/productMapper.test.ts.
// The Control room (Seif) writes these documents; older or hand-made documents may
// miss fields, so every field has a safe default instead of crashing the shop.

import { Category, CATEGORIES, Goal, GOALS, Product, ProductSize } from '@/models/product';

const CATEGORY_IDS = CATEGORIES.map((c) => c.id);
const GOAL_IDS = GOALS.map((g) => g.id);

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function toSizes(value: unknown): ProductSize[] {
  const sizes = Array.isArray(value)
    ? value
        .filter((s): s is { label: unknown; price: unknown } => !!s && typeof s === 'object')
        .map((s) => ({ label: str(s.label, '1 pack'), price: Math.max(0, num(s.price)) }))
    : [];
  return sizes.length > 0 ? sizes : [{ label: '1 pack', price: 0 }];
}

export function toProduct(id: string, d: Record<string, unknown>): Product {
  const n = (d.nutrition && typeof d.nutrition === 'object' ? d.nutrition : {}) as Record<string, unknown>;
  const category = CATEGORY_IDS.includes(d.category as Category) ? (d.category as Category) : 'protein';
  const stockCount = typeof d.stockCount === 'number' && Number.isFinite(d.stockCount) ? Math.max(0, d.stockCount) : undefined;
  return {
    id,
    name: str(d.name, 'Unnamed product'),
    brand: str(d.brand),
    category,
    description: str(d.description),
    goals: Array.isArray(d.goals) ? (d.goals.filter((g) => GOAL_IDS.includes(g as Goal)) as Goal[]) : [],
    flavors: Array.isArray(d.flavors) ? d.flavors.filter((f): f is string => typeof f === 'string') : [],
    sizes: toSizes(d.sizes),
    nutrition: {
      servingSize: str(n.servingSize),
      calories: num(n.calories),
      protein: num(n.protein),
      carbs: num(n.carbs),
      fat: num(n.fat),
      sugar: num(n.sugar),
    },
    rating: Math.min(5, Math.max(0, num(d.rating))),
    reviewCount: Math.max(0, num(d.reviewCount)),
    // 0 units left also means sold out, even if inStock was not updated.
    inStock: d.inStock !== false && stockCount !== 0,
    featured: d.featured === true,
    stockCount,
  };
}
