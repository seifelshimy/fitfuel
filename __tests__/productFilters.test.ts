// Unit tests for the Search & filter logic (Ahmed Mohamed, 234808).

import { describe, expect, it } from '@jest/globals';
import { EMPTY_FILTERS, Product, ProductFilters } from '@/models/product';
import {
  availableFlavors,
  countActiveFilters,
  filterProducts,
  MAX_QUERY_LENGTH,
  validatePriceRange,
  validateQuery,
} from '@/utils/productFilters';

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
    nutrition: { servingSize: '30 g', calories: 120, protein: 24, carbs: 3, fat: 1, sugar: 1 },
    rating: 4,
    reviewCount: 10,
    inStock: true,
    featured: false,
    ...overrides,
  };
}

const whey = product({
  id: 'whey',
  name: 'Gold Whey',
  brand: 'Optimum',
  goals: ['build-muscle'],
  flavors: ['Chocolate', 'Vanilla'],
  sizes: [
    { label: '2 lb', price: 2400 },
    { label: '5 lb', price: 5200 },
  ],
  rating: 4.8,
});
const creatine = product({
  id: 'creatine',
  name: 'Creatine Monohydrate',
  brand: 'MuscleTech',
  category: 'creatine',
  goals: ['build-muscle'],
  flavors: ['Unflavored'],
  sizes: [{ label: '300 g', price: 900 }],
  rating: 4.5,
});
const vitamins = product({
  id: 'multi',
  name: 'Daily Multivitamin',
  brand: 'Optimum',
  category: 'vitamins',
  goals: ['stay-healthy'],
  sizes: [{ label: '60 tabs', price: 450 }],
  rating: 4.1,
});
const ALL = [whey, creatine, vitamins];

const withFilters = (changes: Partial<ProductFilters>): ProductFilters => ({ ...EMPTY_FILTERS, ...changes });
const ids = (list: Product[]) => list.map((p) => p.id);

describe('filterProducts', () => {
  it('returns every product in the original order with no filters', () => {
    expect(ids(filterProducts(ALL, EMPTY_FILTERS))).toEqual(['whey', 'creatine', 'multi']);
  });

  it('searches name and brand, ignoring case and extra spaces', () => {
    expect(ids(filterProducts(ALL, withFilters({ query: '  CREATINE ' })))).toEqual(['creatine']);
    expect(ids(filterProducts(ALL, withFilters({ query: 'optimum' })))).toEqual(['whey', 'multi']);
    expect(filterProducts(ALL, withFilters({ query: 'pizza' }))).toEqual([]);
  });

  it('filters by category, goal and flavor', () => {
    expect(ids(filterProducts(ALL, withFilters({ category: 'vitamins' })))).toEqual(['multi']);
    expect(ids(filterProducts(ALL, withFilters({ goal: 'build-muscle' })))).toEqual(['whey', 'creatine']);
    expect(ids(filterProducts(ALL, withFilters({ flavor: 'Vanilla' })))).toEqual(['whey']);
  });

  it('uses the cheapest size for the price range, inclusive at both ends', () => {
    // Whey starts at 2400 even though its 5 lb size costs 5200.
    expect(ids(filterProducts(ALL, withFilters({ minPrice: 900, maxPrice: 2400 })))).toEqual(['whey', 'creatine']);
    expect(ids(filterProducts(ALL, withFilters({ maxPrice: 899 })))).toEqual(['multi']);
  });

  it('combines filters with AND', () => {
    expect(ids(filterProducts(ALL, withFilters({ query: 'optimum', goal: 'build-muscle' })))).toEqual(['whey']);
    expect(filterProducts(ALL, withFilters({ category: 'creatine', flavor: 'Chocolate' }))).toEqual([]);
  });

  it('sorts by price both ways and by rating', () => {
    expect(ids(filterProducts(ALL, withFilters({ sort: 'price-asc' })))).toEqual(['multi', 'creatine', 'whey']);
    expect(ids(filterProducts(ALL, withFilters({ sort: 'price-desc' })))).toEqual(['whey', 'creatine', 'multi']);
    expect(ids(filterProducts(ALL, withFilters({ sort: 'rating' })))).toEqual(['whey', 'creatine', 'multi']);
  });

  it('does not change the list it was given', () => {
    const input = [...ALL];
    filterProducts(input, withFilters({ sort: 'price-asc' }));
    expect(ids(input)).toEqual(['whey', 'creatine', 'multi']);
  });
});

describe('availableFlavors', () => {
  it('lists each flavor once, alphabetically', () => {
    expect(availableFlavors([...ALL, product({ id: 'x', flavors: ['Vanilla', 'Banana'] })])).toEqual([
      'Banana',
      'Chocolate',
      'Unflavored',
      'Vanilla',
    ]);
  });
});

describe('countActiveFilters', () => {
  it('counts category, goal, flavor and each price limit, but not text or sort', () => {
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0);
    expect(countActiveFilters(withFilters({ query: 'whey', sort: 'rating' }))).toBe(0);
    expect(countActiveFilters(withFilters({ category: 'protein', goal: 'lose-weight', minPrice: 0, maxPrice: 100 }))).toBe(4);
  });
});

describe('validatePriceRange', () => {
  it('treats empty fields as no limit', () => {
    expect(validatePriceRange('', '  ')).toEqual({ min: null, max: null, error: null });
  });

  it('accepts whole numbers, including 0 and an equal min and max', () => {
    expect(validatePriceRange('0', '500')).toEqual({ min: 0, max: 500, error: null });
    expect(validatePriceRange('500', '500')).toEqual({ min: 500, max: 500, error: null });
  });

  it('rejects text, decimals and negative numbers', () => {
    expect(validatePriceRange('abc', '').error).toBe('Minimum price must be a whole number.');
    expect(validatePriceRange('', '9.5').error).toBe('Maximum price must be a whole number.');
    expect(validatePriceRange('-5', '').error).toBe('Minimum price must be a whole number.');
  });

  it('rejects prices over the limit and a minimum above the maximum', () => {
    expect(validatePriceRange('100001', '').error).toMatch(/can't be more than 100,000/);
    expect(validatePriceRange('900', '100').error).toBe('Minimum price must be less than maximum price.');
  });
});

describe('validateQuery', () => {
  it('accepts normal text and an empty box', () => {
    expect(validateQuery('')).toBeNull();
    expect(validateQuery('whey isolate 5 lb')).toBeNull();
  });

  it('rejects text that is too long or has unsafe characters', () => {
    expect(validateQuery('a'.repeat(MAX_QUERY_LENGTH))).toBeNull();
    expect(validateQuery('a'.repeat(MAX_QUERY_LENGTH + 1))).toMatch(/at most 50 characters/);
    expect(validateQuery('<script>')).toBe('Search contains characters that are not allowed.');
  });
});
