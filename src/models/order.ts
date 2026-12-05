// Cart, checkout and order types (Saif Nasr, 242769). Pure TypeScript only:
// no React, no storage, no network.

import type { Category } from '@/models/product';

export type PaymentMethod = 'cod' | 'stripe_card';

export type OrderStatus = 'pending' | 'confirmed' | 'out_for_delivery' | 'delivered' | 'cancelled';

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  brand: string;
  flavor: string;
  weight: string;
  price: number;
  quantity: number;
  stock: number;
  imageUrl?: string;
  /**
   * Phase 2: the product's category, used for the combo bonus and the rarity
   * border on the stack card. Optional so carts saved before Phase 2 still load.
   */
  category?: Category;
}

export interface PromoCodeRule {
  code: string;
  discountPercent: number;
  minSubtotal: number;
  isActive: boolean;
  description: string;
}

/** Phase 2: a bonus unlocked by what is IN the stack, not by a typed code. */
export interface ComboBonus {
  id: string;
  label: string;
  description: string;
  discountPercent: number;
}

export interface CartTotals {
  subtotal: number;
  /** Discount from the typed promo code. */
  discountAmount: number;
  /** Phase 2: discount from the combo bonus, shown as its own line. */
  comboDiscountAmount: number;
  deliveryFee: number;
  total: number;
  appliedPromoCode: string | null;
  appliedCombo: ComboBonus | null;
}

/**
 * Phase 2: the cities / areas we deliver to. The customer PICKS one from this
 * list instead of typing it (Seif's doc: "City / area — pick from a list").
 */
export const DELIVERY_CITIES = [
  'New Cairo',
  'Nasr City',
  'Maadi',
  'Zamalek',
  'Heliopolis',
  'Sheikh Zayed',
  '6th of October',
  'Downtown Cairo',
  'Mohandessin',
  'Dokki',
] as const;

/**
 * What the customer types on the checkout form. Every value is a string here,
 * because that is what a text input gives us; empty means "not filled in".
 */
export interface AddressForm {
  city: string;
  street: string;
  building: string;
  floor: string;
  apartment: string;
  /** Landmark / delivery notes for the courier. */
  landmark: string;
}

/**
 * The address saved in the order, as ONE object, exactly as Seif's doc asks:
 * { city, street, building, floor?, apartment?, landmark?, latitude?, longitude? }.
 * Optional values are left out when empty — Firestore refuses `undefined`.
 * latitude / longitude come from Google Geocoding; the customer never types them.
 */
export interface DeliveryAddress {
  city: string;
  street: string;
  building: string;
  floor?: number;
  apartment?: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
}

/** A geocoding result, used to show the pin on the map (not saved as-is). */
export interface DeliveryLocation {
  latitude: number;
  longitude: number;
  formattedAddress: string;
  street?: string;
  area?: string;
  city?: string;
}

/** Phase 2: a full test-mode card form, instead of only the last 4 digits. */
export interface CardDetails {
  cardholderName: string;
  /** Digits only; the screen shows them grouped in fours. */
  number: string;
  /** MMYY, digits only. */
  expiry: string;
  /** 3 digits (4 for Amex). Kept only in memory while paying, never saved. */
  cvc: string;
}

export type CardBrand = 'visa' | 'mastercard' | 'meeza' | 'amex' | 'unknown';

export const CARD_BRAND_LABELS: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  meeza: 'Meeza',
  amex: 'Amex',
  unknown: 'Card',
};

/**
 * The ONLY card data an order keeps (security decision): the brand and the
 * last 4 digits. The full number and the CVV are never saved or sent.
 */
export interface CardSummary {
  brand: CardBrand;
  last4: string;
}

export const EMPTY_CARD: CardDetails = { cardholderName: '', number: '', expiry: '', cvc: '' };

export const EMPTY_ADDRESS: AddressForm = {
  city: '',
  street: '',
  building: '',
  floor: '',
  apartment: '',
  landmark: '',
};

export interface CheckoutFormInput {
  fullName: string;
  phone: string;
  address: AddressForm;
  paymentMethod: PaymentMethod;
  card: CardDetails;
}

export type CheckoutField =
  | 'fullName'
  | 'phone'
  | 'city'
  | 'street'
  | 'building'
  | 'floor'
  | 'apartment'
  | 'landmark'
  | 'cardholderName'
  | 'cardNumber'
  | 'expiry'
  | 'cvc'
  | 'cart';

export interface CheckoutValidationResult {
  isValid: boolean;
  errors: Partial<Record<CheckoutField, string>>;
}

export interface Order {
  id: string;
  /** Human-readable number. Saved to Firestore as `orderNumber` for the Control room. */
  orderNumber: string;
  userId: string;
  items: CartItem[];
  totals: CartTotals;
  customerName: string;
  customerPhone: string;
  /** One object: { city, street, building, floor?, apartment?, landmark?, latitude?, longitude? }. */
  address: DeliveryAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'pending_cod';
  /** Card orders only: brand + last 4 digits. Never the full number or the CVV. */
  card?: CardSummary;
  status: OrderStatus;
  createdAt: string;
  receiptFileName?: string;
}

/** The order lifecycle, in sequence. Used by the progress bar and status stepper. */
export const ORDER_STATUS_FLOW: OrderStatus[] = ['pending', 'confirmed', 'out_for_delivery', 'delivered'];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on delivery',
  stripe_card: 'Card (test mode)',
};

/**
 * Turns the typed form into the address object saved in the order.
 * Optional fields are only added when they were filled in, so the object never
 * contains `undefined` (Firestore rejects the whole order if it does).
 */
export function toDeliveryAddress(
  form: AddressForm,
  location?: { latitude: number; longitude: number } | null,
): DeliveryAddress {
  const address: DeliveryAddress = {
    city: form.city.trim(),
    street: form.street.trim(),
    building: form.building.trim(),
  };
  if (form.floor.trim() !== '') address.floor = Number(form.floor.trim());
  if (form.apartment.trim() !== '') address.apartment = form.apartment.trim();
  if (form.landmark.trim() !== '') address.landmark = form.landmark.trim();
  if (location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude)) {
    address.latitude = location.latitude;
    address.longitude = location.longitude;
  }
  return address;
}

/**
 * Writes the address as one readable line for Orders and receipts:
 * "Bldg 12, Floor 3, Apt 8, South 90th St, New Cairo".
 */
export function formatDeliveryAddress(address: DeliveryAddress): string {
  return [
    address.building ? `Bldg ${address.building}` : '',
    address.floor !== undefined ? `Floor ${address.floor}` : '',
    address.apartment ? `Apt ${address.apartment}` : '',
    address.street,
    address.city,
  ]
    .filter(Boolean)
    .join(', ');
}
