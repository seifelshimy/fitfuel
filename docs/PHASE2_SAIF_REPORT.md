# Phase 2 — Saif Nasr (ID: 242769)

Cart (“Stack”) · Checkout · Orders
Branch `saif_242769` → PR into `develop`.

## 1. My screens

| Screen | File | Reached from | Phase 2 state |
| --- | --- | --- | --- |
| Stack | `src/app/(tabs)/cart.tsx` | **Stack** tab | Renamed from “Cart”, restyled, combo bonus added |
| Checkout | `src/app/checkout.tsx` | “Continue to checkout” on the Stack | Rebuilt: typed address + full card form |
| Orders | `src/app/(tabs)/orders.tsx` | Me hub → Orders | Reads from Firestore per signed-in user |

## 2. Our Google API: Maps + Geocoding

The group’s Google API requirement lives in my part, so it had to do real work rather than sit behind a pin selector.

- **The address is typed, not pinned.** The latitude/longitude nudge buttons are gone. The customer **picks the city / area from a list** (New Cairo, Nasr City, Maadi, Zamalek, Heliopolis, Sheikh Zayed, 6th of October, Downtown Cairo, Mohandessin, Dokki) and types the street, building number, floor, apartment and a landmark / delivery note. Each field has its own rule and error message (street 5–120 characters, building 1–10, floor 0–60, apartment up to 10, landmark up to 200).
- **“Find on map”** sends that typed address to the **Google Geocoding API** (`geocodeAddress` in `locationService.ts`) and shows the pin on the map under the fields (native). This is the direction that matters now: *address → coordinates*, not the other way round.
- **“Use my current location”** gets the GPS position and reverse-geocodes it with Google to fill in **City and Street** — the customer can still edit both. The city is matched to the delivery list by name, or by the closest area if the name is not on it. If GPS is refused or unavailable, nothing is filled in with a guess; the customer is asked to type the address.
- The order stores the address as **one object** — `{ city, street, building, floor?, apartment?, landmark?, latitude?, longitude? }` — and Orders shows it as one line: “Bldg 12, Floor 3, Apt 8, South 90th St, New Cairo”. The latitude and longitude only ever live inside this data; the customer never sees or types them.
- **Three levels of fallback**, so checkout never dead-ends: Google Geocoding → the device geocoder (`expo-location`) → no coordinates at all. `geocodeAddress` returns `null` instead of throwing, because the typed address is what gets delivered; the coordinates are an extra for the courier’s map. An order is never blocked by a geocoding failure.
- The key lives in `.env` as `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` and is **never committed**. When it is missing the screen says so plainly instead of failing silently.

## 3. Orders in Firestore

`orderService.ts` was using the Firestore **REST** endpoint with a hard-coded `userId` of `'guest-user'`. Under Seif’s published rules that write **could never have succeeded** — `allow create: if signedIn() && request.resource.data.userId == request.auth.uid` rejects both an unauthenticated REST call and a wrong uid. Every “synced” order was silently failing.

It now uses the **Firebase SDK** through `getDb()`:

- `addDoc(collection(getDb(), 'orders'), …)` while the customer is signed in, with their real `userId`.
- The document keeps the field names the Control room reads **at the top level**: `orderNumber`, `userId`, `customerName`, `items`, `total`, `status`, `createdAt`. I checked these against `toOrder()` in Seif's `adminService.ts` rather than guessing, so my orders show up in his Orders tab.
- `getOrders(userId)` reads the customer’s own orders. It filters on `userId` and sorts in JavaScript **on purpose**: adding `orderBy('createdAt')` would need a composite index the project doesn’t have.
- **Status is now read-only on my screen.** The rules say `allow update: if isAdmin()`, so the old “Simulate next status” button could only ever have failed. Status is set in Seif’s Control room; the Orders screen shows it and pulls to refresh.
- **No `undefined` ever reaches Firestore.** Firestore refuses a whole document if any value is `undefined`, and geocoding results often leave the street or area empty. `toDeliveryAddress()` only adds the optional fields that were filled in, and every other optional value is written as `null`.
- **A failed save is never hidden.** If Firestore refuses the order or cannot be reached, the customer sees “We couldn’t send your order to the shop. Check your internet and try again” and the order is not shown as placed — so the Control room never silently misses an order.
- AsyncStorage is kept as an offline cache and as the home for receipt files, which only exist on the device. Refreshing from Firestore never deletes an order that only exists on the device.

## 4. Combo bonus

Stacking a **protein** with a **creatine** unlocks **5% off** and a “Combo unlocked!” card.

`CartItem` gained an optional `category`, so `detectComboBonus` is a pure function over the stack — no catalogue lookup, no React, directly unit testable. It is optional on purpose: a cart saved before Phase 2 has no categories and simply never unlocks the bonus rather than crashing or unlocking it by accident.

The combo **stacks with a promo code** — both come off the subtotal — and the free-delivery threshold is still judged on the subtotal *before* either discount, which is the existing Phase 1 rule.

## 5. Full test-mode card form

The old form asked for “the last 4 digits”, which is not a card form. It now takes **name on card, number, expiry (MM/YY) and CVV**, with:

- a **Luhn checksum** on a 13–19 digit number, so a mistyped digit is caught before any payment is attempted;
- the number **grouped in fours** as it is typed (4242 4242 4242 4242);
- the **card type shown while typing**: Visa (starts with 4), Mastercard (51–55 or 2221–2720), Meeza (507803), Amex (34 or 37);
- an **expiry check**: month 01–12, and not in the past (the current month is accepted, a card is valid to the end of it);
- a **CVV of 3 digits, or 4 for Amex**;
- the **name on card** (and the recipient’s full name) in letters and spaces only, 3–60 characters;
- a clear “Test mode: no real money is charged” note; `4242 4242 4242 4242` is approved and `4000 0000 0000 0002` declined, both Stripe’s documented test numbers;
- “Processing payment…” on a disabled button while paying, a success buzz on success and an error buzz plus a friendly message on failure.

**Security decision:** the full card number and the CVV are **never saved or sent**. They only exist in memory while the test payment runs, the form is cleared afterwards, and the order keeps just `{ brand, last4 }` (for example `{ brand: 'visa', last4: '4242' }`), which is what the Orders card and the receipt show.

`isValidExpiry` and `validateCheckoutForm` take an optional `now` argument. That is what makes the expiry tests deterministic instead of breaking the day the month rolls over.

## 6. Restyle to the Phase 2 mockup

**There is not a single `#` hex literal left in my files** — verified by grep across all five.

- **Stack** — “Your stack” `ScreenHeader`, each item a `PixelCard` whose border is the category’s rarity colour, gold pixel prices, square steppers, a `PixelBar` showing progress toward free delivery, and the combo card (gold “Combo unlocked!” as in the mockup, violet and locked when not). The empty state is “Your stack is empty” with a **Browse the shop** button.
- **`CartItemCard`** — pixel loot card, rarity border, category `Tag`, and an `ONLY n LEFT` warning tag at the stock ceiling.
- **Checkout** — every input is the shared `FormField`, so validation errors look identical to the rest of the app; the city / area list is shared `Chip`s; payment options use the lime selected state; the map hint uses `colors.accent` with `colors.accentInk` text instead of the old (now light) `colors.ink`.
- **Orders / `OrderStatusCard`** — the four-step tracker is now a `PixelBar` segmented by status, the badge is a `Tag` in the status colour, and the receipt sheet uses `fonts.mono`. Status colours follow Seif’s doc, all theme values: pending `gold`, confirmed `violetSoft`, out for delivery `success`, delivered `accent`, cancelled `danger`. The receipt sheet’s dimmed background is the theme background with opacity instead of a hard-coded `rgba`. Orders opens from the Me hub, so it has `ScreenHeader` “Your orders” with a back button.

## 7. Haptics

`haptics.tap()` on the + / − steppers, `success` once when “Combo unlocked!” appears, on applying a promo and on a placed order, `error` on a failed promo, a removed item and a failed validation. They live in the **ViewModel**, not the screen, so the views stay presentational. `PrimaryButton` already taps on its own, so I did not double up on it.

## 8. Unit tests

| File | Tests | What it covers |
| --- | --- | --- |
| `__tests__/cartPricing.test.ts` | **33** (was 20) | Existing quantity/promo/delivery rules, **plus** the combo bonus |
| `__tests__/checkoutValidation.test.ts` | **57** (was 14) | Rewritten: Luhn, card type, expiry, CVV (incl. Amex), names, every address rule (city list, street, building, floor, apartment, landmark), the address object and its one-line format, `{ brand, last4 }` only, full form |

The combo tests target what actually breaks it in practice: one category alone, two of the same category, an item whose quantity dropped to zero, and — the one that matters — items with **no** category, so a pre-Phase-2 cart can never unlock the bonus by accident. The rounding test pins the discount to whole EGP.

## 9. Changes in other members’ files

Kept to the smallest possible edits, in the same spirit as Seif’s one-line badge edit in Ahmed’s Home view model:

| File | Owner | Change |
| --- | --- | --- |
| `useProductDetailsViewModel.ts` | Ahmed | +1 line: `category: p!.category` on add-to-stack |
| `useHomeViewModel.ts` | Ahmed | +1 line: `category: p.category` on quick add |
| `useMeViewModel.ts` | Seif | 1 line: `getOrders()` → `getOrders(user?.uid ?? '')` — required, since orders are now per user |

## 10. Report items Seif asked for

- **Activity diagram:** the promo code is drawn as a **decision** — enter code → valid? → apply discount / show the reason it was refused. The combo bonus is a second decision on the same path, since it is evaluated from the stack contents rather than typed.

## 11. My row for the contribution table

> **Saif Nasr (242769)** — Stack, Checkout, Orders. Phase 2: Google Maps + Geocoding driven from a typed address (the group’s Google API) with a three-level fallback; orders moved from the failing Firestore REST call to the Firebase SDK with the signed-in `userId` and the field names the Control room reads; the protein + creatine combo bonus; a full test-mode card form with a Luhn check, card type detection, expiry and CVV validation, keeping only the card brand and last 4 digits; a typed delivery address with a city list, floor, apartment and landmark; all three screens and their components restyled to the pixel theme with no hard-coded colours; haptics on the steppers and the combo; unit tests raised from 34 to 90 across cart pricing and checkout validation.
