# Phase 2 — Mohamed Salim (ID: 245657)

Fitness profile · Recommendations · Barcode scanner
Branch `mohamed_245657` → PR into `develop`.

## 1. My screens

| Screen | File | Reached from | Phase 2 state |
| --- | --- | --- | --- |
| Barcode scanner | `src/app/(tabs)/scanner.tsx` | **Scan** tab (the raised lime button) | Rebuilt around the real camera |
| Fitness profile | `src/app/(tabs)/profile.tsx` | Me hub → Profile | Restyled, `ScreenHeader` + back button |
| Recommendations | `src/app/(tabs)/recommendations.tsx` | Me hub → Recommendations, and "Matches your build" on Home | Restyled, `ScreenHeader` + back button |

## 2. Our device feature: real barcode scanning

The scanner is the group's device feature, so it had to stop being a mock viewfinder and actually read a tub.

- `CameraView` from `expo-camera`, restricted to the symbologies printed on supplement packaging: `ean13`, `ean8`, `upc_a`, `upc_e`.
- Config plugin added in `app.json` with the iOS permission string *"FitFuel uses the camera to scan supplement barcodes."* `recordAudioAndroid` is set to `false`, so the app never asks for a microphone it does not use.
- **Full permission flow**, driven by one `cameraStage` value in the view model rather than a pile of booleans:

  | Stage | What the user sees |
  | --- | --- |
  | `loading` | "Starting camera" while the permission is resolving |
  | `needsPermission` | An **Allow camera** button that triggers the system prompt |
  | `blocked` | "Camera blocked" + an **Open settings** button (`Linking.openSettings()`) |
  | `unsupported` | "No camera here" — web and emulators fall straight through to manual entry |
  | `ready` | The live camera with lime brackets and a sweeping scan line |

- **Scan-once lock.** `onBarcodeScanned` fires many times a second while a barcode sits in frame. A `useRef` lock is taken *synchronously* on the first hit and the camera is paused, so one tub produces exactly one lookup. A `useState` flag would not work here: several frames arrive before React re-renders, and each one would start its own network request. **Scan another** releases the lock.
- **Haptics**: `haptics.success()` on a hit, `haptics.error()` on an invalid or unknown barcode.
- **Manual entry is always visible**, not just a fallback that appears when the camera fails — it is how the feature is demonstrated on the web build and in an emulator.

## 3. Restyle to the Phase 2 mockup

Every colour now comes from `@/theme`; there is not a single `#` hex literal left in my files.

- **Profile** — `ScreenHeader` with a working back button, the goal shown as a class badge (`classFor`: Bulker / Shredder / Endurance / All-rounder), biometrics moved onto the shared `FormField` so validation errors look identical to the rest of the app, and each section in a `PixelCard`.
- **`MacroTargetCard`** — was a white card using `colors.ink` as a background (which is light text colour in the new theme, so it rendered as a white block). Now a dark `PixelCard` with a pixel BMI number, a BMI band tag coloured from the theme, and the four daily targets as 12-segment `PixelBar`s.
- **`SelectChip`** — was a light pill using `colors.ink` / `colors.surface`; now the square pixel style with a lime selection, matching the shared `Chip`, plus a selection haptic.
- **Recommendations** — `ScreenHeader`, the old white "Active profile" banner replaced by a violet-bordered `PixelCard` with the class badge, and goal filters as pixel chips.
- **`RecommendationCard`** — a loot card: border in the category's rarity colour, match score as a lime `Tag`, a **MATCHES YOUR BUILD** tag when the supplement targets the profile's own goal, and the weight-scaled dose as the headline.
- **`ScannedProductCard`** — rarity border, a verified-partner vs Open Food Facts tag, macros as segmented stat bars, and a "g per 100 kcal" density tag.

## 4. Unit tests

| File | What it covers |
| --- | --- |
| `__tests__/scanStats.test.ts` | **New.** Macro stat bars and protein density for scanned tubs |
| `__tests__/fitnessCalculator.test.ts` | Existing BMI / calorie / protein / validation tests, **plus** new `targetBars` and `clampFill` tests |
| `__tests__/recommendationEngine.test.ts` | Existing goal filtering, dietary exclusion, dosage and barcode-format tests — still passing unchanged |

To make the new UI testable I pulled its arithmetic out of the components into pure functions: `src/utils/scanStats.ts` (`scanStats`, `proteinPer100Kcal`) and `targetBars` / `clampFill` in `src/utils/fitnessCalculator.ts`. Both reuse the shared `StatBar` type from `@/utils/loot` rather than declaring a second one.

The tests deliberately target the cases that actually break this screen in practice. Open Food Facts rows are frequently incomplete, so a missing, zero, negative or infinite macro must produce an empty bar — never `NaN`, never `Infinity`, never a bar overflowing its track — and `proteinPer100Kcal` returns `null` instead of dividing by zero, so the card hides the tag rather than printing nonsense.

## 5. Phase 1 report feedback — fixed

- **Use case diagram**: added *View goal recommendations*, *Filter recommendations by goal*, *Scan supplement barcode* and *Grant camera permission* (`«include»` of the scan), with *Enter barcode manually* as an `«extend»`. (`usecase.png`)
- **Activity diagrams**: added the fitness profile flow (`activity_profile.png`), the recommendations flow (`activity_recommendations.png`) and barcode scanning, split into a main flow (`activity_barcode.png`) and a *Look up the barcode* sub-activity (`activity_barcode_lookup.png`).

## 6. Design decisions worth noting

- **MVVM held throughout.** The camera permission, the scan lock and the pause/resume state live in `useScannerViewModel`, not in the screen. The screen renders what the view model exposes and owns no logic.
- **Firestore.** Seif's Phase 2 commit `ea9296e` had already moved `profileService` from the old Firestore REST call to the Firebase SDK (`getDb()`, `fitnessProfiles/{uid}`, per logged-in user). I verified that path still works with my changes rather than rewriting it, so the profile saves to AsyncStorage per account first and syncs to Firestore, keeping the local copy when the device is offline.
- **No microphone.** The camera plugin is configured not to request audio, because the scanner has no reason to hear anything.

## 7. My row for the contribution table

> **Mohamed Salim (245657)** — Fitness profile, Recommendations, Barcode scanner. Phase 2: real camera barcode scanning with `expo-camera` (the group's device feature) including the permission flow, scan-once lock and haptics; manual entry kept as a fallback; the three screens and four components restyled to the pixel theme with no hard-coded colours; `scanStats` and `targetBars` extracted as pure logic with unit tests; use case and activity diagrams updated for the Phase 1 feedback.
