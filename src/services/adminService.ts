// Model layer (Seif Elshimy): the store owner's operations, in Cloud Firestore.
// Phase 2: products, stock and order status are saved in Firestore collections
// "products" and "orders". Firestore rules only allow these writes for admins.
//
// Until the shop screens read products from Firestore (Ahmed's Phase 2 task),
// every change is also mirrored into the shared in-memory catalogue, so Home,
// Search and Product details show the owner's changes straight away.

import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { AdminOrder, NewProductInput, OrderStatus, ORDER_STATUSES } from '@/models/admin';
import { Category, Product } from '@/models/product';
import { DEFAULT_STOCK } from '@/utils/stock';
import { getDb } from './firebase';
import { MOCK_PRODUCTS } from './mockProducts';

export interface AdminRepository {
  getProducts(): Promise<Product[]>;
  addProduct(input: NewProductInput): Promise<Product>;
  updateProduct(productId: string, input: NewProductInput): Promise<Product>;
  deleteProduct(productId: string): Promise<void>;
  setInStock(productId: string, inStock: boolean): Promise<void>;
  setStockCount(productId: string, stockCount: number): Promise<void>;
  getOrders(): Promise<AdminOrder[]>;
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
}

const CATEGORIES: Category[] = ['protein', 'creatine', 'vitamins', 'pre-workout', 'snacks'];
const STATUSES = ORDER_STATUSES.map((s) => s.id);

// ---------- helpers ----------

/** Firestore cannot store `undefined`, so drop those keys before saving. */
function clean<T extends object>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

/** Turns a Firestore document back into a Product, tolerating missing fields. */
function toProduct(id: string, d: DocumentData): Product {
  const n = d.nutrition ?? {};
  return {
    id,
    name: str(d.name, 'Unnamed product'),
    brand: str(d.brand),
    category: CATEGORIES.includes(d.category) ? d.category : 'protein',
    description: str(d.description),
    goals: Array.isArray(d.goals) ? d.goals : [],
    flavors: Array.isArray(d.flavors) ? d.flavors : [],
    sizes: Array.isArray(d.sizes) && d.sizes.length > 0 ? d.sizes : [{ label: '1 pack', price: 0 }],
    nutrition: {
      servingSize: str(n.servingSize),
      calories: num(n.calories),
      protein: num(n.protein),
      carbs: num(n.carbs),
      fat: num(n.fat),
      sugar: num(n.sugar),
    },
    rating: num(d.rating),
    reviewCount: num(d.reviewCount),
    inStock: d.inStock !== false,
    featured: d.featured === true,
    stockCount: typeof d.stockCount === 'number' ? d.stockCount : undefined,
  };
}

/** Orders may store their date as a Firestore Timestamp or as text. */
function toIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date(0).toISOString();
}

function toOrder(id: string, d: DocumentData): AdminOrder {
  const items = Array.isArray(d.items) ? d.items : [];
  const itemCount = items.length
    ? items.reduce((sum: number, i: { quantity?: unknown }) => sum + num(i.quantity, 1), 0)
    : num(d.itemCount, 0);
  return {
    id, // the Firestore document id, used to update the status
    reference: str(d.orderNumber, `#${id.slice(0, 6).toUpperCase()}`),
    userId: str(d.userId) || undefined,
    customerName: str(d.customerName, str(d.recipientName, 'Customer')),
    itemCount,
    total: num(d.total, num(d.totals?.total)),
    createdAt: toIso(d.createdAt),
    status: STATUSES.includes(d.status) ? d.status : 'pending',
  };
}

/** Keep the in-memory catalogue (used by the shop screens) in step with Firestore. */
function mirror(product: Product | null, removeId?: string) {
  const id = product?.id ?? removeId;
  const index = MOCK_PRODUCTS.findIndex((p) => p.id === id);
  if (!product) {
    if (index !== -1) MOCK_PRODUCTS.splice(index, 1);
  } else if (index === -1) {
    MOCK_PRODUCTS.push(product);
  } else {
    MOCK_PRODUCTS[index] = product;
  }
}

function fromInput(input: NewProductInput, base?: Product): Omit<Product, 'id'> {
  // The form edits the first size only; any other sizes are kept as they are.
  const otherSizes = base ? base.sizes.slice(1) : [];
  return {
    name: input.name,
    brand: input.brand,
    category: input.category,
    description: input.description,
    goals: base?.goals ?? [],
    flavors: base?.flavors ?? [],
    sizes: [{ label: input.sizeLabel, price: input.price }, ...otherSizes],
    nutrition: input.nutrition,
    rating: base?.rating ?? 0,
    reviewCount: base?.reviewCount ?? 0,
    inStock: base?.inStock ?? true,
    featured: base?.featured ?? false,
    stockCount: base?.stockCount ?? DEFAULT_STOCK,
  };
}

// ---------- repository ----------

class FirestoreAdminRepository implements AdminRepository {
  private cache = new Map<string, Product>();

  async getProducts(): Promise<Product[]> {
    const db = getDb();
    const snap = await getDocs(collection(db, 'products'));

    // First time: copy the starting catalogue into Firestore (one batch write).
    if (snap.empty) {
      const batch = writeBatch(db);
      const seeded = MOCK_PRODUCTS.map((p) => ({ ...p, stockCount: p.inStock ? DEFAULT_STOCK : 0 }));
      for (const p of seeded) {
        const { id, ...data } = p;
        batch.set(doc(db, 'products', id), clean({ ...data, updatedAt: serverTimestamp() }));
      }
      await batch.commit();
      seeded.forEach((p) => this.cache.set(p.id, p));
      seeded.forEach((p) => mirror(p));
      return seeded;
    }

    const products = snap.docs.map((d) => toProduct(d.id, d.data())).sort((a, b) => a.name.localeCompare(b.name));
    this.cache.clear();
    products.forEach((p) => {
      this.cache.set(p.id, p);
      mirror(p);
    });
    return products;
  }

  async addProduct(input: NewProductInput): Promise<Product> {
    const ref = doc(collection(getDb(), 'products'));
    const data = fromInput(input);
    await setDoc(ref, clean({ ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    const product = { id: ref.id, ...data };
    this.cache.set(product.id, product);
    mirror(product);
    return product;
  }

  async updateProduct(productId: string, input: NewProductInput): Promise<Product> {
    const base = this.cache.get(productId);
    if (!base) throw new Error('This product no longer exists. Pull down to refresh.');
    const data = fromInput(input, base);
    await updateDoc(doc(getDb(), 'products', productId), clean({ ...data, updatedAt: serverTimestamp() }));
    const product = { id: productId, ...data };
    this.cache.set(productId, product);
    mirror(product);
    return product;
  }

  async deleteProduct(productId: string): Promise<void> {
    await deleteDoc(doc(getDb(), 'products', productId));
    this.cache.delete(productId);
    mirror(null, productId);
  }

  async setInStock(productId: string, inStock: boolean): Promise<void> {
    const base = this.cache.get(productId);
    // Restocking a product that had 0 units gives it the default amount again.
    const stockCount = inStock && (base?.stockCount ?? 0) === 0 ? DEFAULT_STOCK : inStock ? base?.stockCount : 0;
    await updateDoc(doc(getDb(), 'products', productId), clean({ inStock, stockCount, updatedAt: serverTimestamp() }));
    if (base) {
      const next = { ...base, inStock, stockCount };
      this.cache.set(productId, next);
      mirror(next);
    }
  }

  async setStockCount(productId: string, stockCount: number): Promise<void> {
    // 0 units means sold out; any units back means it can be bought again.
    const inStock = stockCount > 0;
    await updateDoc(doc(getDb(), 'products', productId), { stockCount, inStock, updatedAt: serverTimestamp() });
    const base = this.cache.get(productId);
    if (base) {
      const next = { ...base, stockCount, inStock };
      this.cache.set(productId, next);
      mirror(next);
    }
  }

  async getOrders(): Promise<AdminOrder[]> {
    // Admins can read every order (Firestore rules); newest first, last 100.
    const snap = await getDocs(query(collection(getDb(), 'orders'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => toOrder(d.id, d.data()));
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
    await updateDoc(doc(getDb(), 'orders', orderId), { status, updatedAt: serverTimestamp() });
  }
}

export const adminRepository: AdminRepository = new FirestoreAdminRepository();
