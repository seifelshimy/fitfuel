// Orders (Saif Nasr, 242769).
// Phase 2: orders are saved to Cloud Firestore with the Firebase SDK (getDb())
// while the customer is signed in, and every document carries its userId —
// the security rules reject a write without it. A copy is kept in AsyncStorage
// so the Orders screen still works offline and receipts stay readable.
// If Firestore refuses or cannot be reached, the customer is told and the
// order is NOT shown as placed, so the shop never misses an order.
//
// The document keeps the field names Seif's Control room reads at the TOP level:
// orderNumber, customerName, items, total, status, createdAt (plus userId).

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  CARD_BRAND_LABELS,
  formatDeliveryAddress,
  type CardBrand,
  type CardDetails,
  type CardSummary,
  type CartItem,
  type CartTotals,
  type DeliveryAddress,
  type Order,
  type OrderStatus,
  type PaymentMethod,
} from '@/models/order';
import { FirebaseNotConfiguredError, getDb, isFirebaseConfigured } from '@/services/firebase';
import { TEST_CARD_DECLINE, digitsOnly, passesLuhn, toCardSummary } from '@/utils/checkoutValidation';
import { exportOrderReceipt } from './receiptService';

const ORDERS_KEY = '@fitfuel_orders_v1';
const CARD_TEST_DELAY_MS = 900;
const MAX_ORDERS = 100;

export interface CreateOrderParams {
  /** The signed-in user's uid. Firestore rules refuse a write without it. */
  userId: string;
  items: CartItem[];
  totals: CartTotals;
  customerName: string;
  customerPhone: string;
  /** One object, built by toDeliveryAddress() — never contains undefined. */
  address: DeliveryAddress;
  paymentMethod: PaymentMethod;
  /** Used only to run the test payment; only { brand, last4 } is kept. */
  card?: CardDetails;
}

/* ------------------------------------------------------------------ */
/* Local cache                                                         */
/* ------------------------------------------------------------------ */

async function readLocalOrders(): Promise<Order[]> {
  const raw = await AsyncStorage.getItem(ORDERS_KEY);
  if (raw === null) return [];
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as Order[]) : [];
}

async function writeLocalOrders(orders: Order[]): Promise<void> {
  await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(orders.slice(0, MAX_ORDERS)));
}

function sortNewestFirst(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ------------------------------------------------------------------ */
/* Test-mode card payment                                              */
/* ------------------------------------------------------------------ */

async function simulateCardPayment(card: CardDetails | undefined, amount: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, CARD_TEST_DELAY_MS));

  if (!card || !passesLuhn(card.number)) {
    throw new Error('Those card details are incomplete. Check the card number and try again.');
  }
  if (digitsOnly(card.number) === TEST_CARD_DECLINE) {
    throw new Error('Your card was declined (test mode). Try another card or pay cash on delivery.');
  }
  if (amount <= 0) {
    throw new Error('The order total must be greater than zero.');
  }
}

/* ------------------------------------------------------------------ */
/* Firestore                                                           */
/* ------------------------------------------------------------------ */

/** Firestore rejects undefined, so every optional value is dropped or defaulted. */
function toFirestoreItem(item: CartItem) {
  return {
    productId: item.productId,
    name: item.name,
    brand: item.brand,
    flavor: item.flavor,
    weight: item.weight,
    price: item.price,
    quantity: item.quantity,
    category: item.category ?? null,
  };
}

function toFirestoreOrder(order: Order) {
  return {
    // --- the fields Seif's Control room reads (do not rename) ---
    orderNumber: order.orderNumber,
    userId: order.userId,
    customerName: order.customerName,
    items: order.items.map(toFirestoreItem),
    total: order.totals.total,
    status: order.status,
    createdAt: serverTimestamp(),
    // --- everything else (no value here may be undefined) ---
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    customerPhone: order.customerPhone,
    subtotal: order.totals.subtotal,
    discountAmount: order.totals.discountAmount,
    comboDiscountAmount: order.totals.comboDiscountAmount,
    deliveryFee: order.totals.deliveryFee,
    promoCode: order.totals.appliedPromoCode ?? null,
    comboId: order.totals.appliedCombo?.id ?? null,
    // toDeliveryAddress() only adds optional keys that have a value.
    address: { ...order.address },
    addressLine: formatDeliveryAddress(order.address),
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    // Security decision: only the brand and last 4 digits, never the number or CVV.
    card: order.card ? { brand: order.card.brand, last4: order.card.last4 } : null,
  };
}

/**
 * Writes the order to Firestore and returns the new document id.
 * Throws a friendly message when it fails, so checkout can tell the customer
 * instead of pretending the order went through.
 */
async function saveOrderToFirestore(order: Order): Promise<string> {
  if (!isFirebaseConfigured) {
    throw new FirebaseNotConfiguredError();
  }
  try {
    const ref = await addDoc(collection(getDb(), 'orders'), toFirestoreOrder(order));
    return ref.id;
  } catch (error) {
    console.warn('[orderService] Firestore refused or could not be reached.', error);
    throw new Error(
      'We couldn’t send your order to the shop. Check your internet and try again — nothing was charged.',
    );
  }
}

function fromFirestore(id: string, d: Record<string, unknown>): Order {
  const num = (value: unknown, fallback = 0) => (typeof value === 'number' ? value : fallback);
  const str = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback);

  const createdAt =
    d.createdAt && typeof d.createdAt === 'object' && 'toDate' in d.createdAt
      ? (d.createdAt as { toDate: () => Date }).toDate().toISOString()
      : str(d.createdAt, new Date(0).toISOString());

  const a = (d.address ?? {}) as Record<string, unknown>;
  const address: DeliveryAddress = { city: str(a.city), street: str(a.street), building: str(a.building) };
  if (typeof a.floor === 'number') address.floor = a.floor;
  if (typeof a.apartment === 'string') address.apartment = a.apartment;
  if (typeof a.landmark === 'string') address.landmark = a.landmark;
  if (typeof a.latitude === 'number') address.latitude = a.latitude;
  if (typeof a.longitude === 'number') address.longitude = a.longitude;

  // Only { brand, last4 } is ever stored for a card payment.
  const card = d.card as { brand?: unknown; last4?: unknown } | null | undefined;
  const brand: CardBrand =
    typeof card?.brand === 'string' && card.brand in CARD_BRAND_LABELS ? (card.brand as CardBrand) : 'unknown';
  const cardSummary: CardSummary | undefined =
    card && typeof card.last4 === 'string' ? { brand, last4: card.last4 } : undefined;

  return {
    id,
    orderNumber: str(d.orderNumber, `FF-${id.slice(0, 6).toUpperCase()}`),
    userId: str(d.userId),
    items: Array.isArray(d.items) ? (d.items as CartItem[]) : [],
    totals: {
      subtotal: num(d.subtotal),
      discountAmount: num(d.discountAmount),
      comboDiscountAmount: num(d.comboDiscountAmount),
      deliveryFee: num(d.deliveryFee),
      total: num(d.total),
      appliedPromoCode: typeof d.promoCode === 'string' ? d.promoCode : null,
      appliedCombo: null,
    },
    customerName: str(d.customerName, 'Customer'),
    customerPhone: str(d.customerPhone),
    address,
    paymentMethod: d.paymentMethod === 'stripe_card' ? 'stripe_card' : 'cod',
    paymentStatus: d.paymentStatus === 'paid' ? 'paid' : 'pending_cod',
    card: cardSummary,
    status: str(d.status, 'pending') as OrderStatus,
    createdAt,
  };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/**
 * The customer's own orders, newest first.
 *
 * The query filters on userId only and sorts in JavaScript on purpose: adding
 * orderBy('createdAt') would need a composite Firestore index that the project
 * does not have, and the list is capped at 100 rows anyway.
 *
 * Firestore is the source of truth; if it cannot be reached we fall back to the
 * copy on the device rather than showing an error over a working offline list.
 */
export async function getOrders(userId: string): Promise<Order[]> {
  if (!userId) return [];

  if (isFirebaseConfigured) {
    try {
      const snap = await getDocs(
        query(collection(getDb(), 'orders'), where('userId', '==', userId), limit(MAX_ORDERS)),
      );
      const remote = snap.docs.map((d) => fromFirestore(d.id, d.data() as Record<string, unknown>));

      // Keep receipt file names from the local copy; they only exist on this device.
      const local = await readLocalOrders().catch(() => [] as Order[]);
      const receipts = new Map(local.map((order) => [order.orderNumber, order.receiptFileName]));
      const fromCloud = remote.map((order) => ({
        ...order,
        receiptFileName: receipts.get(order.orderNumber),
      }));

      // Never delete an order that is only on this device (for example one saved
      // by an older version of the app): keep it next to the Firestore ones.
      const cloudNumbers = new Set(remote.map((order) => order.orderNumber));
      const onlyOnDevice = local.filter(
        (order) => order.userId === userId && !cloudNumbers.has(order.orderNumber),
      );
      const mine = sortNewestFirst([...fromCloud, ...onlyOnDevice]);

      // Other accounts that used this phone keep their cached orders too.
      const otherUsers = local.filter((order) => order.userId !== userId);
      await writeLocalOrders([...mine, ...otherUsers]).catch(() => undefined);
      return mine;
    } catch (error) {
      console.warn('[orderService] Could not reach Firestore; showing the orders saved on this device.', error);
    }
  }

  try {
    return sortNewestFirst((await readLocalOrders()).filter((order) => order.userId === userId));
  } catch {
    throw new Error('We couldn’t load your orders. Please try again.');
  }
}

export async function createOrder(params: CreateOrderParams): Promise<Order> {
  if (!params.userId) {
    throw new Error('Please sign in before placing an order.');
  }
  if (params.items.length === 0) {
    throw new Error('Your stack is empty. Add a product before placing an order.');
  }

  if (params.paymentMethod === 'stripe_card') {
    await simulateCardPayment(params.card, params.totals.total);
  }

  const orderNumber = `FF-${Date.now().toString(36).toUpperCase()}`;

  const order: Order = {
    id: orderNumber,
    orderNumber,
    userId: params.userId,
    items: params.items.map((item) => ({ ...item })),
    totals: { ...params.totals },
    customerName: params.customerName.trim(),
    customerPhone: params.customerPhone.replace(/[\s-]/g, ''),
    address: { ...params.address },
    paymentMethod: params.paymentMethod,
    paymentStatus: params.paymentMethod === 'stripe_card' ? 'paid' : 'pending_cod',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  // Security decision: keep only the card brand and last 4 digits.
  if (params.paymentMethod === 'stripe_card' && params.card) {
    order.card = toCardSummary(params.card);
  }

  // Throws a friendly message if Firestore fails, so checkout can show it.
  order.id = await saveOrderToFirestore(order); // the Control room and this device now share the id

  try {
    order.receiptFileName = await exportOrderReceipt(order);
  } catch (error) {
    // A missing receipt must never lose an order that is already in Firestore.
    console.warn('[orderService] Receipt export failed.', error);
  }

  try {
    const existing = await readLocalOrders();
    await writeLocalOrders([order, ...existing]);
  } catch {
    // The order already reached Firestore; a failed local cache must not fail the order.
    console.warn('[orderService] Order placed but not cached on this device.');
  }

  return order;
}
