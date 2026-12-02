// Stock rules for the Control room and the shop (Seif Elshimy).
// Pure functions, unit tested in __tests__/stock.test.ts.

import { AdminOrder } from '@/models/admin';
import { Product } from '@/models/product';

/** At or below this many units a product counts as "low stock" ("Only X left"). */
export const LOW_STOCK_LIMIT = 5;
export const MAX_STOCK = 9999;
/** Units a product gets when the catalogue is first copied to Firestore. */
export const DEFAULT_STOCK = 20;

export type StockLevel = 'out' | 'low' | 'ok';

export function stockLevel(count: number | undefined, inStock = true): StockLevel {
  if (!inStock) return 'out';
  if (count === undefined) return 'ok'; // not tracked
  if (count <= 0) return 'out';
  if (count <= LOW_STOCK_LIMIT) return 'low';
  return 'ok';
}

/** Validates a typed stock count. Returns an error message, or undefined if fine. */
export function validateStockCount(text: string): string | undefined {
  const value = text.trim();
  if (!value) return 'Enter a number of units.';
  if (!/^\d+$/.test(value)) return 'Use whole numbers only.';
  if (Number(value) > MAX_STOCK) return `Use ${MAX_STOCK} or fewer.`;
  return undefined;
}

/** Keeps a count inside 0..MAX_STOCK after a + / − tap. */
export function clampStock(count: number): number {
  if (!Number.isFinite(count)) return 0;
  return Math.min(MAX_STOCK, Math.max(0, Math.round(count)));
}

/** A product is sold out when it is marked so or its stock reached 0. */
export function isSoldOut(p: Pick<Product, 'inStock' | 'stockCount'>): boolean {
  return stockLevel(p.stockCount, p.inStock) === 'out';
}

export interface ControlStats {
  products: number;
  soldOut: number;
  lowStock: number;
  ordersToday: number;
  openOrders: number;
  revenueDelivered: number; // EGP, delivered orders only
}

const isSameDay = (iso: string, now: Date) => {
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && d.toDateString() === now.toDateString();
};

export function controlStats(products: Product[], orders: AdminOrder[], now = new Date()): ControlStats {
  return {
    products: products.length,
    soldOut: products.filter((p) => isSoldOut(p)).length,
    lowStock: products.filter((p) => stockLevel(p.stockCount, p.inStock) === 'low').length,
    ordersToday: orders.filter((o) => isSameDay(o.createdAt, now)).length,
    openOrders: orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length,
    revenueDelivered: orders.filter((o) => o.status === 'delivered').reduce((sum, o) => sum + (o.total || 0), 0),
  };
}
