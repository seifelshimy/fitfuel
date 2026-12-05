// Pure checkout validation (Saif Nasr, 242769). The checkout ViewModel calls
// this before placing an order and shows each error next to its field.
// Phase 2: the address is typed field by field (no latitude/longitude input),
// and card payments use a full test-mode card form instead of only 4 digits.
// Every rule below follows the table in Seif's Phase 2 doc.

import {
  DELIVERY_CITIES,
  type AddressForm,
  type CardBrand,
  type CardDetails,
  type CardSummary,
  type CheckoutFormInput,
  type CheckoutValidationResult,
} from '@/models/order';

/**
 * Egyptian mobile: 01 + 9 more digits (010, 011, 012 or 015 networks).
 * +20 instead of the leading 0 is also accepted; spaces and dashes are ignored.
 */
const EGYPTIAN_MOBILE_REGEX = /^(\+20|0)1[0125]\d{8}$/;

/** Letters (English or Arabic) and spaces only. */
const NAME_REGEX = /^[A-Za-z؀-ۿ ]+$/;

/** Stripe's documented test cards, so the demo can show both outcomes. */
export const TEST_CARD_SUCCESS = '4242424242424242';
export const TEST_CARD_DECLINE = '4000000000000002';

export function isValidEgyptianPhone(phone: string): boolean {
  const normalized = phone.replace(/[\s-]/g, '');
  return EGYPTIAN_MOBILE_REGEX.test(normalized);
}

/** Full name / name on card: letters and spaces only, 3-60 characters. */
export function isValidPersonName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length >= 3 && trimmed.length <= 60 && NAME_REGEX.test(trimmed);
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

/** Groups a card number in fours for display: 4242424242424242 -> "4242 4242 4242 4242". */
export function formatCardNumber(value: string): string {
  return digitsOnly(value).replace(/(.{4})/g, '$1 ').trim();
}

/** Formats a MMYY string for display as MM/YY. */
export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * The card type from its first digits, shown while the customer types.
 * Visa starts with 4, Mastercard with 51-55 or 2221-2720, Meeza with 507803,
 * Amex with 34 or 37.
 */
export function detectCardBrand(cardNumber: string): CardBrand {
  const digits = digitsOnly(cardNumber);
  if (digits.startsWith('507803')) return 'meeza';
  if (digits.startsWith('34') || digits.startsWith('37')) return 'amex';
  if (digits.startsWith('4')) return 'visa';

  const firstTwo = Number(digits.slice(0, 2));
  if (digits.length >= 2 && firstTwo >= 51 && firstTwo <= 55) return 'mastercard';

  const firstFour = Number(digits.slice(0, 4));
  if (digits.length >= 4 && firstFour >= 2221 && firstFour <= 2720) return 'mastercard';

  return 'unknown';
}

/**
 * Luhn checksum — the standard check every real card number satisfies.
 * Catches mistyped digits before the payment is ever attempted.
 */
export function passesLuhn(cardNumber: string): boolean {
  const digits = digitsOnly(cardNumber);
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = digits.charCodeAt(i) - 48;
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

/** True when MMYY is a real month (01-12) that has not already passed. */
export function isValidExpiry(expiry: string, now: Date = new Date()): boolean {
  const digits = digitsOnly(expiry);
  if (digits.length !== 4) return false;

  const month = Number(digits.slice(0, 2));
  const year = 2000 + Number(digits.slice(2));
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;

  // A card is valid through the last day of its expiry month.
  const expiresAfter = new Date(year, month, 1);
  return expiresAfter > now;
}

/** CVV: 3 digits, or 4 digits for Amex. */
export function isValidCvc(cvc: string, brand: CardBrand = 'unknown'): boolean {
  const length = brand === 'amex' ? 4 : 3;
  return new RegExp(`^\\d{${length}}$`).test(cvc.trim());
}

/** The only card data an order keeps: brand + last 4 digits. */
export function toCardSummary(card: CardDetails): CardSummary {
  const digits = digitsOnly(card.number);
  return { brand: detectCardBrand(digits), last4: digits.slice(-4) };
}

export type AddressField = 'city' | 'street' | 'building' | 'floor' | 'apartment' | 'landmark';

/**
 * Address rules from Seif's doc:
 * City (required, from the list), Street 5-120, Building 1-10,
 * Floor optional 0-60, Apartment optional 1-10, Landmark optional up to 200.
 */
export function validateAddress(address: AddressForm): Partial<Record<AddressField, string>> {
  const errors: Partial<Record<AddressField, string>> = {};

  const city = address.city.trim();
  if (city === '') {
    errors.city = 'Pick your city or area from the list.';
  } else if (!(DELIVERY_CITIES as readonly string[]).includes(city)) {
    errors.city = 'We don’t deliver there yet. Pick an area from the list.';
  }

  const street = address.street.trim();
  if (street.length < 5 || street.length > 120) {
    errors.street = 'Enter the street address (5 to 120 characters).';
  }

  const building = address.building.trim();
  if (building.length < 1 || building.length > 10) {
    errors.building = 'Enter the building number (1 to 10 characters).';
  }

  const floor = address.floor.trim();
  if (floor !== '' && (!/^\d+$/.test(floor) || Number(floor) > 60)) {
    errors.floor = 'Floor must be a number from 0 to 60.';
  }

  const apartment = address.apartment.trim();
  if (apartment.length > 10) {
    errors.apartment = 'Apartment can be at most 10 characters.';
  }

  if (address.landmark.trim().length > 200) {
    errors.landmark = 'Landmark / notes can be at most 200 characters.';
  }

  return errors;
}

export function validateCard(
  card: CardDetails,
  now: Date = new Date(),
): Partial<Record<'cardholderName' | 'cardNumber' | 'expiry' | 'cvc', string>> {
  const errors: Partial<Record<'cardholderName' | 'cardNumber' | 'expiry' | 'cvc', string>> = {};
  const brand = detectCardBrand(card.number);

  if (!isValidPersonName(card.cardholderName)) {
    errors.cardholderName = 'Enter the name on the card (letters and spaces, 3 to 60).';
  }
  if (!passesLuhn(card.number)) {
    errors.cardNumber = 'Check the card number. Test mode: use 4242 4242 4242 4242.';
  }
  if (!isValidExpiry(card.expiry, now)) {
    errors.expiry = 'Enter a valid expiry date (MM/YY) that is not in the past.';
  }
  if (!isValidCvc(card.cvc, brand)) {
    errors.cvc = brand === 'amex' ? 'Enter the 4-digit CVV on the front of the card.' : 'Enter the 3-digit CVV.';
  }

  return errors;
}

export function validateCheckoutForm(
  input: CheckoutFormInput,
  itemCount: number,
  now: Date = new Date(),
): CheckoutValidationResult {
  const errors: CheckoutValidationResult['errors'] = {};

  if (itemCount <= 0) {
    errors.cart = 'Your stack is empty. Add a product before checking out.';
  }

  if (!isValidPersonName(input.fullName)) {
    errors.fullName = 'Enter the recipient’s full name (letters and spaces, 3 to 60).';
  }

  if (!isValidEgyptianPhone(input.phone)) {
    errors.phone = 'Enter an Egyptian mobile number: 01 then 9 digits, e.g. 01012345678.';
  }

  Object.assign(errors, validateAddress(input.address));

  if (input.paymentMethod === 'stripe_card') {
    Object.assign(errors, validateCard(input.card, now));
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}
