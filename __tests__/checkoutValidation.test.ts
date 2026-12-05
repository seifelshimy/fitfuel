// Unit tests for Saif's checkout rules (Phase 2).
// The address is typed field by field (city picked from a list) and card
// payments use a full test-mode card form, so these cover the Luhn check,
// expiry dates, card type, CVV length, names and every address rule from
// Seif's Phase 2 doc.

import { describe, expect, it } from '@jest/globals';
import type { AddressForm, CardDetails, CheckoutFormInput } from '@/models/order';
import { EMPTY_ADDRESS, EMPTY_CARD, formatDeliveryAddress, toDeliveryAddress } from '@/models/order';
import {
  TEST_CARD_DECLINE,
  TEST_CARD_SUCCESS,
  detectCardBrand,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isValidCvc,
  isValidEgyptianPhone,
  isValidExpiry,
  isValidPersonName,
  passesLuhn,
  toCardSummary,
  validateAddress,
  validateCard,
  validateCheckoutForm,
} from '@/utils/checkoutValidation';

/** A fixed "today" so expiry tests never break with the passage of time. */
const NOW = new Date(2026, 0, 15); // 15 January 2026

const validAddress: AddressForm = {
  city: 'New Cairo',
  street: 'South 90th Street',
  building: '12',
  floor: '3',
  apartment: '8',
  landmark: '',
};

const validCard: CardDetails = {
  cardholderName: 'Saif Nasr',
  number: TEST_CARD_SUCCESS,
  expiry: '1230',
  cvc: '123',
};

function makeInput(overrides: Partial<CheckoutFormInput> = {}): CheckoutFormInput {
  return {
    fullName: 'Saif Nasr',
    phone: '01012345678',
    address: validAddress,
    paymentMethod: 'cod',
    card: EMPTY_CARD,
    ...overrides,
  };
}

describe('isValidEgyptianPhone', () => {
  it('accepts the four Egyptian mobile prefixes', () => {
    expect(isValidEgyptianPhone('01012345678')).toBe(true); // Vodafone
    expect(isValidEgyptianPhone('01112345678')).toBe(true); // Etisalat
    expect(isValidEgyptianPhone('01212345678')).toBe(true); // Orange
    expect(isValidEgyptianPhone('01512345678')).toBe(true); // WE
  });

  it('accepts the +20 country code and ignores spaces and dashes', () => {
    expect(isValidEgyptianPhone('+201012345678')).toBe(true);
    expect(isValidEgyptianPhone('010 1234 5678')).toBe(true);
    expect(isValidEgyptianPhone('010-1234-5678')).toBe(true);
  });

  it('rejects wrong lengths, wrong prefixes, a missing 0 and letters', () => {
    expect(isValidEgyptianPhone('0101234567')).toBe(false); // too short
    expect(isValidEgyptianPhone('010123456789')).toBe(false); // too long
    expect(isValidEgyptianPhone('01312345678')).toBe(false); // no such network
    expect(isValidEgyptianPhone('1012345678')).toBe(false); // must start with 01
    expect(isValidEgyptianPhone('010abcdefgh')).toBe(false);
    expect(isValidEgyptianPhone('')).toBe(false);
  });
});

describe('isValidPersonName (full name and name on card)', () => {
  it('accepts letters and spaces, 3 to 60 characters', () => {
    expect(isValidPersonName('Saif Nasr')).toBe(true);
    expect(isValidPersonName('سيف نصر')).toBe(true); // Arabic letters
    expect(isValidPersonName('Abc')).toBe(true);
    expect(isValidPersonName('A'.repeat(60))).toBe(true);
  });

  it('rejects digits and symbols', () => {
    expect(isValidPersonName('Saif 2')).toBe(false);
    expect(isValidPersonName('Saif_Nasr')).toBe(false);
    expect(isValidPersonName('Saif@Nasr')).toBe(false);
  });

  it('rejects names that are too short or too long', () => {
    expect(isValidPersonName('Jo')).toBe(false);
    expect(isValidPersonName('   ')).toBe(false);
    expect(isValidPersonName('A'.repeat(61))).toBe(false);
  });
});

describe('passesLuhn', () => {
  it('accepts both documented test cards', () => {
    expect(passesLuhn(TEST_CARD_SUCCESS)).toBe(true);
    expect(passesLuhn(TEST_CARD_DECLINE)).toBe(true);
  });

  it('ignores spaces, so a number typed in groups still validates', () => {
    expect(passesLuhn('4242 4242 4242 4242')).toBe(true);
  });

  it('rejects a single mistyped digit', () => {
    expect(passesLuhn('4242424242424243')).toBe(false);
  });

  it('rejects numbers that are too short or too long', () => {
    expect(passesLuhn('424242424242')).toBe(false); // 12 digits
    expect(passesLuhn('42424242424242424242')).toBe(false); // 20 digits
  });

  it('rejects empty and non-numeric input', () => {
    expect(passesLuhn('')).toBe(false);
    expect(passesLuhn('not a card')).toBe(false);
  });
});

describe('detectCardBrand', () => {
  it('detects Visa from a leading 4', () => {
    expect(detectCardBrand('4')).toBe('visa');
    expect(detectCardBrand(TEST_CARD_SUCCESS)).toBe('visa');
  });

  it('detects Mastercard from 51-55', () => {
    expect(detectCardBrand('5105105105105100')).toBe('mastercard');
    expect(detectCardBrand('5500')).toBe('mastercard');
    expect(detectCardBrand('5600')).toBe('unknown');
  });

  it('detects Mastercard from 2221-2720', () => {
    expect(detectCardBrand('2221000000000009')).toBe('mastercard');
    expect(detectCardBrand('2720')).toBe('mastercard');
    expect(detectCardBrand('2220')).toBe('unknown');
    expect(detectCardBrand('2721')).toBe('unknown');
  });

  it('detects Meeza from 507803, before any other rule', () => {
    expect(detectCardBrand('5078030000000000')).toBe('meeza');
  });

  it('detects Amex from 34 or 37', () => {
    expect(detectCardBrand('378282246310005')).toBe('amex');
    expect(detectCardBrand('34')).toBe('amex');
  });

  it('works while the number is being typed with spaces', () => {
    expect(detectCardBrand('4242 42')).toBe('visa');
    expect(detectCardBrand('')).toBe('unknown');
  });
});

describe('isValidExpiry', () => {
  it('accepts a future month', () => {
    expect(isValidExpiry('1230', NOW)).toBe(true);
  });

  it('accepts the current month, because a card lasts to the end of it', () => {
    expect(isValidExpiry('0126', NOW)).toBe(true);
  });

  it('rejects a month that has already passed', () => {
    expect(isValidExpiry('1225', NOW)).toBe(false);
  });

  it('rejects impossible months', () => {
    expect(isValidExpiry('1326', NOW)).toBe(false);
    expect(isValidExpiry('0026', NOW)).toBe(false);
  });

  it('rejects anything that is not four digits', () => {
    expect(isValidExpiry('126', NOW)).toBe(false);
    expect(isValidExpiry('', NOW)).toBe(false);
  });
});

describe('isValidCvc (CVV)', () => {
  it('needs exactly 3 digits for Visa, Mastercard and Meeza', () => {
    expect(isValidCvc('123', 'visa')).toBe(true);
    expect(isValidCvc('1234', 'visa')).toBe(false);
    expect(isValidCvc('123', 'mastercard')).toBe(true);
    expect(isValidCvc('123', 'meeza')).toBe(true);
  });

  it('needs exactly 4 digits for Amex', () => {
    expect(isValidCvc('1234', 'amex')).toBe(true);
    expect(isValidCvc('123', 'amex')).toBe(false);
  });

  it('rejects the wrong length or non-digits', () => {
    expect(isValidCvc('12')).toBe(false);
    expect(isValidCvc('12a')).toBe(false);
    expect(isValidCvc('')).toBe(false);
  });
});

describe('toCardSummary (security decision)', () => {
  it('keeps only the brand and the last 4 digits', () => {
    const summary = toCardSummary(validCard);
    expect(summary).toEqual({ brand: 'visa', last4: '4242' });
    expect(Object.keys(summary).sort()).toEqual(['brand', 'last4']);
  });

  it('never contains the full number or the CVV', () => {
    const text = JSON.stringify(toCardSummary({ ...validCard, cvc: '987' }));
    expect(text).not.toContain(TEST_CARD_SUCCESS);
    expect(text).not.toContain('987');
  });
});

describe('formatting helpers', () => {
  it('groups a card number in fours without a trailing space', () => {
    expect(formatCardNumber(TEST_CARD_SUCCESS)).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('424242')).toBe('4242 42');
  });

  it('writes the expiry as MM/YY only once there are more than two digits', () => {
    expect(formatExpiry('12')).toBe('12');
    expect(formatExpiry('1230')).toBe('12/30');
  });

  it('strips everything that is not a digit', () => {
    expect(digitsOnly('4242-4242 abc')).toBe('42424242');
  });
});

describe('validateAddress', () => {
  it('accepts a complete address', () => {
    expect(validateAddress(validAddress)).toEqual({});
  });

  it('requires the city, street and building', () => {
    const errors = validateAddress(EMPTY_ADDRESS);
    expect(Object.keys(errors).sort()).toEqual(['building', 'city', 'street']);
  });

  it('only accepts a city from the delivery list', () => {
    expect(validateAddress({ ...validAddress, city: 'Nasr City' })).toEqual({});
    expect(validateAddress({ ...validAddress, city: 'Alexandria' }).city).toBeDefined();
  });

  it('needs a street of 5 to 120 characters', () => {
    expect(validateAddress({ ...validAddress, street: 'Abcd' }).street).toBeDefined();
    expect(validateAddress({ ...validAddress, street: 'Abcde' }).street).toBeUndefined();
    expect(validateAddress({ ...validAddress, street: 'a'.repeat(120) }).street).toBeUndefined();
    expect(validateAddress({ ...validAddress, street: 'a'.repeat(121) }).street).toBeDefined();
  });

  it('needs a building of 1 to 10 characters, and treats spaces as empty', () => {
    expect(validateAddress({ ...validAddress, building: '   ' }).building).toBeDefined();
    expect(validateAddress({ ...validAddress, building: '1234567890' }).building).toBeUndefined();
    expect(validateAddress({ ...validAddress, building: '12345678901' }).building).toBeDefined();
  });

  it('keeps the floor optional but only 0 to 60', () => {
    expect(validateAddress({ ...validAddress, floor: '' })).toEqual({});
    expect(validateAddress({ ...validAddress, floor: '0' })).toEqual({});
    expect(validateAddress({ ...validAddress, floor: '60' })).toEqual({});
    expect(validateAddress({ ...validAddress, floor: '61' }).floor).toBeDefined();
    expect(validateAddress({ ...validAddress, floor: '-1' }).floor).toBeDefined();
    expect(validateAddress({ ...validAddress, floor: 'G' }).floor).toBeDefined();
  });

  it('keeps the apartment optional but at most 10 characters', () => {
    expect(validateAddress({ ...validAddress, apartment: '' })).toEqual({});
    expect(validateAddress({ ...validAddress, apartment: '12A' })).toEqual({});
    expect(validateAddress({ ...validAddress, apartment: '12345678901' }).apartment).toBeDefined();
  });

  it('keeps the landmark optional but at most 200 characters', () => {
    expect(validateAddress({ ...validAddress, landmark: 'x'.repeat(200) })).toEqual({});
    expect(validateAddress({ ...validAddress, landmark: 'x'.repeat(201) }).landmark).toBeDefined();
  });
});

describe('toDeliveryAddress and formatDeliveryAddress', () => {
  it('builds one address object in the shape from the doc', () => {
    const address = toDeliveryAddress(
      { ...validAddress, landmark: 'Next to the pharmacy' },
      { latitude: 30.01, longitude: 31.49 },
    );
    expect(address).toEqual({
      city: 'New Cairo',
      street: 'South 90th Street',
      building: '12',
      floor: 3,
      apartment: '8',
      landmark: 'Next to the pharmacy',
      latitude: 30.01,
      longitude: 31.49,
    });
  });

  it('leaves out empty optional fields, so Firestore never sees undefined', () => {
    const address = toDeliveryAddress({ ...validAddress, floor: '', apartment: '', landmark: '' }, null);
    expect(Object.keys(address).sort()).toEqual(['building', 'city', 'street']);
    expect(Object.values(address)).not.toContain(undefined);
  });

  it('writes the address as one readable line', () => {
    expect(formatDeliveryAddress(toDeliveryAddress(validAddress))).toBe(
      'Bldg 12, Floor 3, Apt 8, South 90th Street, New Cairo',
    );
  });

  it('keeps a ground floor (0) in the line and skips missing parts', () => {
    expect(formatDeliveryAddress(toDeliveryAddress({ ...validAddress, floor: '0', apartment: '' }))).toBe(
      'Bldg 12, Floor 0, South 90th Street, New Cairo',
    );
  });
});

describe('validateCard', () => {
  it('accepts a complete test card', () => {
    expect(validateCard(validCard, NOW)).toEqual({});
  });

  it('reports every bad field at once', () => {
    const errors = validateCard({ cardholderName: '', number: '1', expiry: '', cvc: '' }, NOW);
    expect(Object.keys(errors).sort()).toEqual(['cardNumber', 'cardholderName', 'cvc', 'expiry']);
  });

  it('rejects an expired card even when everything else is right', () => {
    expect(validateCard({ ...validCard, expiry: '1225' }, NOW).expiry).toBeDefined();
  });

  it('rejects a name on card with digits', () => {
    expect(validateCard({ ...validCard, cardholderName: 'Saif 99' }, NOW).cardholderName).toBeDefined();
  });

  it('asks Amex cards for a 4-digit CVV', () => {
    const amex = { ...validCard, number: '378282246310005', cvc: '123' };
    expect(validateCard(amex, NOW).cvc).toBeDefined();
    expect(validateCard({ ...amex, cvc: '1234' }, NOW)).toEqual({});
  });
});

describe('validateCheckoutForm', () => {
  it('accepts a valid cash-on-delivery order', () => {
    expect(validateCheckoutForm(makeInput(), 1, NOW).isValid).toBe(true);
  });

  it('rejects an empty stack', () => {
    const result = validateCheckoutForm(makeInput(), 0, NOW);
    expect(result.isValid).toBe(false);
    expect(result.errors.cart).toBeDefined();
  });

  it('requires a full name of letters and spaces, 3 to 60 characters', () => {
    expect(validateCheckoutForm(makeInput({ fullName: 'Jo' }), 1, NOW).errors.fullName).toBeDefined();
    expect(validateCheckoutForm(makeInput({ fullName: 'Saif 123' }), 1, NOW).errors.fullName).toBeDefined();
  });

  it('requires a valid Egyptian mobile number', () => {
    expect(validateCheckoutForm(makeInput({ phone: '12345' }), 1, NOW).errors.phone).toBeDefined();
  });

  it('reports missing address fields', () => {
    const result = validateCheckoutForm(
      makeInput({ address: { ...validAddress, street: '', city: '' } }),
      1,
      NOW,
    );
    expect(result.errors.street).toBeDefined();
    expect(result.errors.city).toBeDefined();
  });

  it('ignores the card entirely when paying cash on delivery', () => {
    const result = validateCheckoutForm(makeInput({ card: EMPTY_CARD }), 1, NOW);
    expect(result.isValid).toBe(true);
    expect(result.errors.cardNumber).toBeUndefined();
  });

  it('requires full card details when paying by card', () => {
    const result = validateCheckoutForm(makeInput({ paymentMethod: 'stripe_card' }), 1, NOW);
    expect(result.isValid).toBe(false);
    expect(result.errors.cardNumber).toBeDefined();
    expect(result.errors.cardholderName).toBeDefined();
  });

  it('accepts a card order with the approved test card', () => {
    const result = validateCheckoutForm(makeInput({ paymentMethod: 'stripe_card', card: validCard }), 1, NOW);
    expect(result.isValid).toBe(true);
  });

  it('accepts the decline test card as VALID input — it is refused at payment, not here', () => {
    const result = validateCheckoutForm(
      makeInput({ paymentMethod: 'stripe_card', card: { ...validCard, number: TEST_CARD_DECLINE } }),
      1,
      NOW,
    );
    expect(result.isValid).toBe(true);
  });

  it('collects every error in one pass so the whole form can be shown at once', () => {
    const result = validateCheckoutForm(
      makeInput({
        fullName: '',
        phone: '',
        address: { ...EMPTY_ADDRESS, floor: '99' },
        paymentMethod: 'stripe_card',
      }),
      0,
      NOW,
    );
    expect(Object.keys(result.errors).sort()).toEqual([
      'building',
      'cardNumber',
      'cardholderName',
      'cart',
      'city',
      'cvc',
      'expiry',
      'floor',
      'fullName',
      'phone',
      'street',
    ]);
  });
});
