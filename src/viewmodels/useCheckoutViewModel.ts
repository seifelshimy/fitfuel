// Checkout ViewModel (Saif Nasr, 242769): recipient form, typed delivery
// address, test-mode card form, validation and placing the order.
//
// Phase 2: the address is typed, not pinned. Google Geocoding turns it into
// coordinates, so the map still runs in the demo but the customer never types
// a latitude. The order is written to Firestore under the signed-in user's uid,
// and only the card's brand + last 4 digits are kept.

import { useCallback, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import {
  CARD_BRAND_LABELS,
  DELIVERY_CITIES,
  EMPTY_ADDRESS,
  EMPTY_CARD,
  toDeliveryAddress,
  type AddressForm,
  type CardDetails,
  type CheckoutField,
  type CheckoutValidationResult,
  type DeliveryLocation,
  type PaymentMethod,
} from '@/models/order';
import {
  CAIRO_AREA_PRESETS,
  CAIRO_DEFAULT_COORDS,
  geocodeAddress,
  getCurrentDeviceCoordinates,
  hasGoogleMapsKey,
  matchDeliveryCity,
  reverseGeocodeCoordinates,
} from '@/services/locationService';
import { createOrder } from '@/services/orderService';
import {
  detectCardBrand,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  validateAddress,
  validateCheckoutForm,
} from '@/utils/checkoutValidation';
import { haptics } from '@/utils/haptics';

/** The longest value each address box accepts (from the rules in Seif's doc). */
const ADDRESS_MAX_LENGTH: Record<keyof AddressForm, number> = {
  city: 40,
  street: 120,
  building: 10,
  floor: 2,
  apartment: 10,
  landmark: 200,
};

export function useCheckoutViewModel() {
  const cart = useCart();
  const { user } = useAuth();

  const [fullName, setFullNameState] = useState(user?.displayName ?? '');
  const [phone, setPhoneState] = useState('');
  const [address, setAddressState] = useState<AddressForm>(EMPTY_ADDRESS);
  const [paymentMethod, setPaymentMethodState] = useState<PaymentMethod>('cod');
  const [card, setCardState] = useState<CardDetails>(EMPTY_CARD);

  const [resolvedLocation, setResolvedLocation] = useState<DeliveryLocation | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<CheckoutValidationResult['errors']>({});

  // Only the newest lookup may update the fields, even if an older one finishes later.
  const locateRequestId = useRef(0);

  const clearFieldErrors = useCallback((...fields: CheckoutField[]) => {
    setValidationErrors((current) => {
      const next = { ...current };
      fields.forEach((field) => delete next[field]);
      return next;
    });
  }, []);

  const setFullName = useCallback(
    (text: string) => {
      setFullNameState(text.slice(0, 60));
      clearFieldErrors('fullName');
    },
    [clearFieldErrors],
  );

  const setPhone = useCallback(
    (text: string) => {
      setPhoneState(text.replace(/[^\d+\s-]/g, '').slice(0, 16));
      clearFieldErrors('phone');
    },
    [clearFieldErrors],
  );

  /** One setter for every typed address field, so the screen stays simple. */
  const setAddressField = useCallback(
    (field: keyof AddressForm, text: string) => {
      const value = field === 'floor' ? digitsOnly(text) : text;
      setAddressState((current) => ({ ...current, [field]: value.slice(0, ADDRESS_MAX_LENGTH[field]) }));
      // The old pin no longer matches a changed street, building or city.
      if (field === 'street' || field === 'building' || field === 'city') setResolvedLocation(null);
      clearFieldErrors(field);
    },
    [clearFieldErrors],
  );

  /** City / area is picked from the list, not typed. */
  const selectCity = useCallback(
    (city: string) => {
      haptics.select();
      setAddressState((current) => ({ ...current, city }));
      setResolvedLocation(null);
      clearFieldErrors('city');
    },
    [clearFieldErrors],
  );

  const cardBrand = useMemo(() => detectCardBrand(card.number), [card.number]);

  const setCardField = useCallback(
    (field: keyof CardDetails, text: string) => {
      setCardState((current) => {
        if (field === 'number') return { ...current, number: digitsOnly(text).slice(0, 19) };
        if (field === 'expiry') return { ...current, expiry: digitsOnly(text).slice(0, 4) };
        if (field === 'cvc') {
          // Amex has a 4-digit CVV, every other card 3.
          const maxLength = detectCardBrand(current.number) === 'amex' ? 4 : 3;
          return { ...current, cvc: digitsOnly(text).slice(0, maxLength) };
        }
        return { ...current, cardholderName: text.slice(0, 60) };
      });
      const fieldToError: Record<keyof CardDetails, CheckoutField> = {
        cardholderName: 'cardholderName',
        number: 'cardNumber',
        expiry: 'expiry',
        cvc: 'cvc',
      };
      clearFieldErrors(fieldToError[field]);
    },
    [clearFieldErrors],
  );

  const setPaymentMethod = useCallback(
    (method: PaymentMethod) => {
      haptics.select();
      setPaymentMethodState(method);
      setError(null);
      clearFieldErrors('cardholderName', 'cardNumber', 'expiry', 'cvc');
    },
    [clearFieldErrors],
  );

  /**
   * "Use my current location": GPS, then Google reverse geocoding, which fills
   * City and Street. The customer can still edit everything that was filled in.
   */
  const fillFromCurrentLocation = useCallback(async () => {
    const requestId = ++locateRequestId.current;
    haptics.tap();
    setIsLocating(true);
    setLocationNotice(null);
    setError(null);

    try {
      const coords = await getCurrentDeviceCoordinates();
      if (requestId !== locateRequestId.current) return;
      if (coords.isFallback) {
        // No real GPS position: don't fill the form with a guess.
        haptics.error();
        setLocationNotice(coords.notice ?? 'We couldn’t read your location. Please type your address instead.');
        return;
      }

      const place = await reverseGeocodeCoordinates(coords.latitude, coords.longitude);
      if (requestId !== locateRequestId.current) return;

      setAddressState((current) => ({
        ...current,
        city: matchDeliveryCity(place),
        street: place.street ? place.street.slice(0, ADDRESS_MAX_LENGTH.street) : current.street,
      }));
      setResolvedLocation(place);
      clearFieldErrors('city', 'street');
      haptics.success();
    } catch (locateError) {
      if (requestId === locateRequestId.current) {
        haptics.error();
        setLocationNotice(
          locateError instanceof Error
            ? locateError.message
            : 'We couldn’t read your location. Please type your address instead.',
        );
      }
    } finally {
      if (requestId === locateRequestId.current) setIsLocating(false);
    }
  }, [clearFieldErrors]);

  /**
   * Runs Google Geocoding on the typed address and shows it on the map, so the
   * customer can confirm the courier is going to the right place before paying.
   */
  const checkAddressOnMap = useCallback(async () => {
    const problems = validateAddress(address);
    if (Object.keys(problems).length > 0) {
      haptics.error();
      setValidationErrors((current) => ({ ...current, ...problems }));
      setLocationNotice('Fill in the address fields first, then we can find it on the map.');
      return;
    }

    const requestId = ++locateRequestId.current;
    haptics.tap();
    setIsLocating(true);
    setLocationNotice(null);

    try {
      const place = await geocodeAddress(toDeliveryAddress(address));
      if (requestId !== locateRequestId.current) return;

      if (place) {
        setResolvedLocation(place);
        haptics.success();
      } else {
        setLocationNotice(
          'We couldn’t find that address on the map. You can still place the order — the courier will use the address you typed.',
        );
      }
    } catch {
      if (requestId === locateRequestId.current) {
        setLocationNotice('The map lookup is unavailable right now. Your typed address will still be used.');
      }
    } finally {
      if (requestId === locateRequestId.current) setIsLocating(false);
    }
  }, [address]);

  /** Dragging or tapping the map moves the pin; the typed address stays as it is. */
  const movePin = useCallback((latitude: number, longitude: number) => {
    setResolvedLocation((current) =>
      current
        ? { ...current, latitude, longitude }
        : { latitude, longitude, formattedAddress: 'Pin placed on the map' },
    );
  }, []);

  const submitOrder = useCallback(async () => {
    if (isSubmitting) return;
    setError(null);

    if (!user) {
      setError('Please sign in to place your order.');
      router.push('/login');
      return;
    }

    const result = validateCheckoutForm(
      { fullName, phone, address, paymentMethod, card },
      cart.items.length,
    );
    setValidationErrors(result.errors);

    if (!result.isValid) {
      haptics.error();
      setError('Please fix the highlighted fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Coordinates are a bonus for the courier's map: a failure must not block the order.
      const location = resolvedLocation ?? (await geocodeAddress(toDeliveryAddress(address)));
      if (location) setResolvedLocation(location);

      const order = await createOrder({
        userId: user.uid,
        items: cart.items,
        totals: cart.totals,
        customerName: fullName,
        customerPhone: phone,
        address: toDeliveryAddress(address, location),
        paymentMethod,
        // The full card is used only to run the test payment; the order keeps brand + last 4.
        card: paymentMethod === 'stripe_card' ? card : undefined,
      });

      haptics.success();
      setCardState(EMPTY_CARD); // never keep card details around after paying
      // Leave checkout first so it never flashes its empty-stack state.
      router.dismissTo({ pathname: '/(tabs)/orders', params: { placed: order.orderNumber } });
      await cart.clearCart();
    } catch (submitError) {
      haptics.error();
      setError(submitError instanceof Error ? submitError.message : 'We couldn’t place your order.');
    } finally {
      setIsSubmitting(false);
    }
  }, [address, card, cart, fullName, isSubmitting, paymentMethod, phone, resolvedLocation, user]);

  // Display-only strings, so the screen does no formatting of its own.
  const cardNumberDisplay = useMemo(() => formatCardNumber(card.number), [card.number]);
  const expiryDisplay = useMemo(() => formatExpiry(card.expiry), [card.expiry]);

  // Centre the map on the picked area until the address is found.
  const mapCenter = useMemo(() => {
    const preset = CAIRO_AREA_PRESETS.find((p) => p.label === address.city);
    return preset ? { latitude: preset.latitude, longitude: preset.longitude } : CAIRO_DEFAULT_COORDS;
  }, [address.city]);

  return {
    items: cart.items,
    totals: cart.totals,
    isCartLoading: cart.isLoading,
    isCartEmpty: !cart.isLoading && cart.items.length === 0,
    isSignedIn: Boolean(user),

    fullName,
    setFullName,
    phone,
    setPhone,
    address,
    setAddressField,
    cities: DELIVERY_CITIES,
    selectCity,

    paymentMethod,
    setPaymentMethod,
    card,
    setCardField,
    cardNumberDisplay,
    expiryDisplay,
    cardBrand,
    cardBrandLabel: cardBrand === 'unknown' ? null : CARD_BRAND_LABELS[cardBrand],
    cvvLength: cardBrand === 'amex' ? 4 : 3,

    resolvedLocation,
    locationNotice,
    isLocating,
    fillFromCurrentLocation,
    checkAddressOnMap,
    movePin,
    mapCenter,
    hasGoogleMapsKey,

    isSubmitting,
    error,
    validationErrors,
    submitOrder,
  };
}
