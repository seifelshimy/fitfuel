# FitFuel

A supplement store mobile app built with React Native, Expo (SDK 58), Expo Router and TypeScript, using the MVVM pattern.
Course project for Mobile Application Development (25CSCI38H).

## Team

| Member | ID | Branch | Screens |
| --- | --- | --- | --- |
| Ahmed Mohamed | 234808 | `ahmed_234808` | Home, Product details, Search & filter, plus the shared project base |
| Mohamed Salim | 245657 | `mohamed_245657` | Fitness profile, Goals & recommendations, Barcode scanner |
| Saif Nasr | 242769 | `saif_242769` | Cart, Checkout, Orders |
| Seif Elshimy | 221856 | `seifelshimy_221856` | Wishlist & reviews, Daily quests (Reminders), Control room (Admin), plus the Phase 2 GUI base, login and Firebase |

Each member works on their own branch. Work reaches `develop` through pull requests, and `develop` is merged into `main` at the end of each phase.

## Run it

```bash
npm install
cp .env.example .env     # optional: add the Google Maps / Firebase keys
npx expo start           # scan the QR code with Expo Go, or press w for web
```

| Command | What it does |
| --- | --- |
| `npx expo start` | Start the dev server (Expo Go, Android, iOS, web) |
| `npm run typecheck` | Type check (`tsc --noEmit`) |
| `npm test` | Run all unit tests (`jest`, 226 at the end of Phase 2) |

Never commit `.env`. It is in `.gitignore`; commit `.env.example` instead.

## Ahmed Mohamed

### Screens and shared base

- `src/app/(tabs)/index.tsx`: Home, with categories, featured products, category rows and pull-to-refresh
- `src/app/product/[id].tsx`: Product details, with flavor, size, quantity, nutrition facts and add to cart
- `src/app/(tabs)/search.tsx`: Search & filter, with debounced search and a filter sheet (category, goal, flavor, price range, sort)
- ViewModels: `useHomeViewModel`, `useProductDetailsViewModel`, `useSearchViewModel`, `useAsyncData`
- Model and services: `models/product.ts`, `services/productService.ts`, `services/mockProducts.ts`
- Utils: `utils/productFilters.ts` (filtering and validation), `utils/format.ts`
- Shared base used by the whole team: `theme/`, `components/`

Validation and error handling in this part:

- The search box rejects text over 50 characters and the characters `< > { }`.
- The price filter accepts whole numbers only, up to 100,000, and the minimum must not exceed the maximum. The sheet stays open and shows the error until the input is fixed.
- Add to cart checks stock, flavor, size and quantity (1 to 10) before accepting.
- Every screen shows a loading state, an empty state and an error state with "Try again".
- To demo the error state, call `setSimulateNetworkErrors(true)` from `src/services/productService.ts`.

### Notes for teammates

- **Saif (Cart)**: `useProductDetailsViewModel.ts` has a `TODO` where Add to cart should call your `CartContext`.
- **Everyone**: add your tab to `src/app/(tabs)/_layout.tsx` and stacked screens to `src/app/_layout.tsx`. Reuse `components/` and `theme/` so the styling stays consistent.
- **Unit test candidates** (Phase 2): `filterProducts`, `validatePriceRange` and `validateQuery` in `utils/productFilters.ts` are pure functions and easy to test.

## Mohamed Salim

### Assigned screens

- **Fitness Profile** (`src/app/(tabs)/profile.tsx`): enter full name, age, weight and height,
  pick a fitness goal, activity level and dietary restrictions, and see live BMI, daily calories,
  protein, creatine and water targets. Inputs are validated before saving.
- **Goal Recommendations** (`src/app/(tabs)/recommendations.tsx`): supplements matched to your
  goal and dietary restrictions, with a match score, EGP price, weight-personalised dosage and
  the reason for each pick. Goal filter chips let you explore other goals.
- **Barcode Scanner** (`src/app/(tabs)/scanner.tsx`): verify a supplement by EAN/UPC barcode
  using one-tap verified samples or manual entry. Verified FitFuel partner products are checked
  locally first, then OpenFoodFacts is used as a fallback. Recent scans are saved on the device.

The scanner does not import any native camera module, so it runs on web
(`npx expo start --web`), Expo Go and native builds without crashing.

### Architecture

The app follows strict MVVM separation:

| Layer | Location | Responsibility |
| --- | --- | --- |
| Models | `src/models/fitness.ts` | TypeScript types for profiles, targets, recommendations and scans |
| Utils | `src/utils/fitnessCalculator.ts`, `src/utils/recommendationEngine.ts` | Pure validation, BMI / Mifflin-St Jeor calculations, dietary filtering and recommendation scoring |
| Services | `src/services/` | AsyncStorage persistence, Cloud Firestore REST sync with offline fallback, OpenFoodFacts lookups |
| Context | `src/context/FitnessProfileContext.tsx` | Shares the profile and its daily targets across tabs |
| ViewModels | `src/viewmodels/` | `useProfileViewModel`, `useRecommendationsViewModel`, `useScannerViewModel`: screen state, validation, loading and errors |
| Views | `src/app/`, `src/components/` | Render ViewModel state; screens never import services directly |

Reusable components: `MacroTargetCard`, `RecommendationCard`, `ScannedProductCard`,
`SelectChip`, plus the shared `PrimaryButton` and `StateViews` (loading, empty, error).

### Tech stack

React Native, Expo, TypeScript (strict), Expo Router, AsyncStorage, Cloud Firestore REST API
and the OpenFoodFacts API.

### Environment variables

Copy `.env.example` to `.env`. Profile sync to Firestore uses:

```text
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
```

When it is empty or the network is unavailable, the app keeps working from AsyncStorage.
Never commit `.env`.

### Commands

```bash
npm install
npm start          # npx expo start
npm run web        # npx expo start --web
npm run typecheck  # npx tsc --noEmit
npm test           # npx jest
```

Unit tests live in `__tests__/fitnessCalculator.test.ts` and
`__tests__/recommendationEngine.test.ts`.

## Saif Nasr

Stack (cart), Checkout and Orders. Phase 2 details: `docs/PHASE2_SAIF_REPORT.md`.

### Environment variables

| Variable | Used for | Without it |
| --- | --- | --- |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Geocoding: typed address → pin on the map, and GPS → City and Street | Falls back to the device geocoder; the order still uses the typed address |
| `EXPO_PUBLIC_FIREBASE_*` | Saving orders to Cloud Firestore (Seif's `src/services/firebase.ts`) | Orders cannot be placed; sign-in is not available either |

Never commit `.env`. It is already in `.gitignore`; commit `.env.example` instead.

### Saif's screens

#### 1. Stack (cart): `src/app/(tabs)/cart.tsx`

- “Your stack”: each item a `PixelCard` with its category colour, gold pixel prices and a quantity stepper (light buzz on every + and −)
- Promo codes: `FITFUEL10` (10% off from EGP 500) and `GAINZ20` (20% off from EGP 1,500). `EXPIRED50` shows the "expired" error.
- Combo bonus: a protein + a creatine in one stack takes 5% off, with a gold “Combo unlocked!” card and one success buzz
- Order summary with subtotal, promo, combo, delivery (EGP 50, or free from EGP 2,000) and total
- Loading, error and empty states (“Your stack is empty” with **Browse the shop**)

#### 2. Checkout: `src/app/checkout.tsx`

- **Delivery address (typed, no latitude/longitude on screen):**
  - City / area picked from a list (New Cairo, Nasr City, Maadi, Zamalek, Heliopolis, Sheikh Zayed, 6th of October, Downtown Cairo, Mohandessin, Dokki)
  - Street (5–120 characters), building number (1–10), floor (optional, 0–60), apartment (optional, up to 10), landmark / delivery notes (optional, up to 200)
  - “Use my current location”: GPS + Google reverse geocoding fill City and Street, still editable
  - “Find on map”: Google Geocoding shows the typed address as a pin on the map under the fields (iOS and Android)
- **Recipient:** full name (letters and spaces, 3–60) and Egyptian mobile (01 + 9 digits)
- **Payment:** cash on delivery, or a full card form in test mode — name on card, number (grouped in fours, Luhn check, card type shown while typing: Visa, Mastercard, Meeza, Amex), expiry (MM/YY, not in the past) and CVV (3 digits, 4 for Amex). `4242 4242 4242 4242` is approved, `4000 0000 0000 0002` is declined. No real money is charged.
- Only `{ brand, last4 }` of the card is kept in the order; the full number and the CVV are never saved or sent.
- Every field shows its own error; “Processing payment…” while paying; signed-in users only.

#### 3. Orders: `src/app/(tabs)/orders.tsx` (opened from the Me tab)

- `ScreenHeader` “Your orders” with a back button
- Each order card: order number, date, status `Tag` (pending gold, confirmed violet, out for delivery green, delivered lime, cancelled red), a 4-step progress bar, the address as one line (“Bldg 12, Floor 3, Apt 8, South 90th St, New Cairo”), payment (e.g. “Visa •••• 4242 · Paid”) and total
- The status is set by the store owner in the Control room; pull to refresh to see changes
- “View receipt” opens the exported text receipt

### Orders in Firestore

`orderService.ts` saves each order with the Firebase SDK (`addDoc` on `getDb()`), only while the customer is signed in, with their `userId`. The fields the Control room reads are kept at the top level: `orderNumber`, `customerName`, `items`, `total`, `status`, `createdAt`. The address is one object `{ city, street, building, floor?, apartment?, landmark?, latitude?, longitude? }` with empty optional fields left out, because Firestore rejects `undefined`. If the save fails, the customer is told and the order is not shown as placed.

### Architecture (MVVM)

| Layer | Files | Job |
| --- | --- | --- |
| Model | `src/models/order.ts` | Types and helpers: `CartItem`, `CartTotals`, `AddressForm`, `DeliveryAddress`, `CardSummary`, `Order`, `toDeliveryAddress`, `formatDeliveryAddress` |
| Pure logic | `src/utils/cartPricing.ts`, `src/utils/checkoutValidation.ts` | Promo, combo and totals; every checkout rule. No React, so they are unit tested. |
| Services | `cartService.ts`, `locationService.ts`, `orderService.ts`, `receiptService.ts` | AsyncStorage, `expo-location`, Google Geocoding, Firestore and receipt files, each in `try/catch` with a readable message |
| Shared state | `src/context/CartContext.tsx` | `useCart()`: items, totals, promo code and cart actions |
| ViewModel | `useCartViewModel.ts`, `useCheckoutViewModel.ts`, `useOrdersViewModel.ts` | UI state, validation, haptics and calls into services |
| View | `cart.tsx`, `checkout.tsx`, `orders.tsx`, `CartItemCard.tsx`, `OrderStatusCard.tsx`, `DeliveryMap(.native).tsx` | Render ViewModel output only |

#### Keeping the map safe on web and Expo Go

`react-native-maps` has no web support, so `DeliveryMap.native.tsx` (iOS and Android, inside an error boundary) and `DeliveryMap.tsx` (web, never imports the map) are split by platform, and the checkout only renders the map when `Platform.OS !== 'web'`.

### Storage keys

| Key | Contents |
| --- | --- |
| `@fitfuel_cart_items_v1` | Cart items |
| `@fitfuel_cart_promo_v1` | Applied promo code |
| `@fitfuel_orders_v1` | Offline copy of the order history |
| `@fitfuel_receipt_v1_<file>` | Receipt text on web. Native devices write `receipt-<orderNumber>.txt` to the document directory. |

### Tests

Saif's two test files hold 90 unit tests (config in `jest.config.js`):

- **`__tests__/cartPricing.test.ts`** (33): `clampQuantity`, `validatePromoCode`, `calculateCartTotals` (discounts and the EGP 2,000 free-delivery threshold) and the protein + creatine combo bonus
- **`__tests__/checkoutValidation.test.ts`** (57): phone, names, Luhn, card type, expiry, CVV (incl. Amex), every address rule, the address object and its one-line format, `{ brand, last4 }` only, and the whole form

### Git workflow

Work is committed on the `saif_242769` branch from Saif's own GitHub account, then merged into `develop` through a pull request.

## Seif Elshimy

### Screens

| Screen | File | Reached from |
| --- | --- | --- |
| Wishlist | `src/app/(tabs)/wishlist.tsx` | Me hub, and the ♡ on Product details |
| Write a review | `src/app/review/[productId].tsx` | Product details and Wishlist |
| Daily quests (Phase 1: Reminders) | `src/app/(tabs)/reminders.tsx` | Me hub, or tapping a quest notification |
| Control room (Phase 1: Admin panel) | `src/app/(tabs)/admin.tsx` | **Control** tab, admin accounts only |
| Log in / Sign up | `src/app/(auth)/login.tsx`, `sign-up.tsx` | Guest header, Me hub, or any login-only screen |
| Me hub | `src/app/(tabs)/me.tsx` | **Me** tab |
| Loading screen | `src/components/LoadingScreen.tsx` | App start |

### Phase 2: GUI base (used by every screen)

- Theme in `src/theme/index.ts`: colours, fonts (Pixelify Sans, Space Grotesk, JetBrains Mono), spacing and typography. **No screen hard-codes a colour.**
- Shared components: `PixelCard`, `PixelBar`, `Tag`, `PrimaryButton`, `Chip`, `FormField`, `ScreenHeader` (back button), `SectionHeader`, `StateViews`, and `ProductThumb` (the pixel-art supplement tub used for every product picture).
- 5-tab navigation (Home, Search, raised Scan, Stack, Me). Other screens are hidden tabs opened from the Me hub; `backBehavior="history"` makes the back button return to the previous screen.
- Haptics helper in `src/utils/haptics.ts`.

### Phase 2: features

- **Login:** Firebase email/password (`authService.ts`, `AuthContext.tsx`). Guests can browse; checkout, orders, profile, recommendations, wishlist, quests and reviews need login. The role (`customer` / `admin`) is stored in `users/{uid}`.
- **Security rules:** `firestore.rules`. Users can only change their own data; only admins write products and order status.
- **Control room:** Products, Orders, Stock and Tools tabs, saved in Firestore (`adminService.ts`). Seeds the starting products the first time an admin opens it.
- **Daily quests:** streak, XP and levels (`utils/quests.ts`), add a streak (today) or a quest (repeating), undo, a today progress bar, and local notifications with `expo-notifications` that open the screen when tapped (`notificationService.ts`). Saved per account with AsyncStorage.
- **Reviews:** Firestore, one per user per product (document id `productId_uid`).
- **Wishlist:** AsyncStorage, one list per account.

### Tests

`__tests__/authValidation.test.ts`, `loot.test.ts`, `stock.test.ts`, `quests.test.ts` (streak, XP, undo, reconcile).

