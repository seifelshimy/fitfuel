// Unit tests for the Control room stock rules (Seif Elshimy, 221856).

import { describe, expect, it } from '@jest/globals';
import { AdminOrder } from '@/models/admin';
import { Product } from '@/models/product';
import { clampStock, controlStats, isSoldOut, LOW_STOCK_LIMIT, stockLevel, validateStockCount } from '@/utils/stock';

describe('stockLevel', () => {
  it('is out at 0 or when marked sold out', () => {
    expect(stockLevel(0)).toBe('out');
    expect(stockLevel(30, false)).toBe('out');
  });
  it('is low from 1 up to the limit', () => {
    expect(stockLevel(1)).toBe('low');
    expect(stockLevel(LOW_STOCK_LIMIT)).toBe('low');
    expect(stockLevel(LOW_STOCK_LIMIT + 1)).toBe('ok');
  });
  it('treats an untracked count as available', () => {
    expect(stockLevel(undefined)).toBe('ok');
  });
});

describe('validateStockCount', () => {
  it('accepts whole numbers from 0 to 9999', () => {
    expect(validateStockCount('0')).toBeUndefined();
    expect(validateStockCount(' 42 ')).toBeUndefined();
    expect(validateStockCount('9999')).toBeUndefined();
  });
  it('rejects empty, decimal, negative and too-large values', () => {
    expect(validateStockCount('')).toBe('Enter a number of units.');
    expect(validateStockCount('2.5')).toBe('Use whole numbers only.');
    expect(validateStockCount('-3')).toBe('Use whole numbers only.');
    expect(validateStockCount('10000')).toBe('Use 9999 or fewer.');
  });
});

describe('clampStock', () => {
  it('keeps counts between 0 and 9999', () => {
    expect(clampStock(-1)).toBe(0);
    expect(clampStock(10050)).toBe(9999);
    expect(clampStock(7)).toBe(7);
    expect(clampStock(Number.NaN)).toBe(0);
  });
});

const product = (id: string, stockCount: number | undefined, inStock = true) =>
  ({ id, inStock, stockCount }) as unknown as Product;
const order = (id: string, status: AdminOrder['status'], total: number, createdAt: string): AdminOrder => ({
  id,
  customerName: 'Test',
  itemCount: 1,
  total,
  createdAt,
  status,
});

describe('controlStats', () => {
  it('counts sold out, low stock, open orders, today and delivered revenue', () => {
    const now = new Date('2026-12-02T12:00:00Z');
    const stats = controlStats(
      [product('a', 0), product('b', 3), product('c', 40), product('d', 10, false)],
      [
        order('1', 'pending', 100, '2026-12-02T09:00:00Z'),
        order('2', 'delivered', 250, '2026-12-01T09:00:00Z'),
        order('3', 'cancelled', 999, '2026-12-02T10:00:00Z'),
        order('4', 'delivered', 50, '2026-12-02T11:00:00Z'),
      ],
      now,
    );
    expect(stats).toEqual({ products: 4, soldOut: 2, lowStock: 1, ordersToday: 3, openOrders: 1, revenueDelivered: 300 });
  });
  it('isSoldOut follows the same rule', () => {
    expect(isSoldOut({ inStock: true, stockCount: 0 })).toBe(true);
    expect(isSoldOut({ inStock: true, stockCount: undefined })).toBe(false);
  });
});
