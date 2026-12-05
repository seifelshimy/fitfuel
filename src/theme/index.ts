// FitFuel design tokens (Phase 2 redesign).
// Look: dark "game" style. Electric lime is the main accent, violet the second.
// Supplements are shown as game loot, so each category has its own "rarity" colour.
// Every screen styles itself from these values (UI requirement: consistent styling).
// The Phase 1 names (ink, surface, accent...) are kept so existing screens still work;
// only their values changed from the light theme to the dark theme.

// Font family names. They must match the keys used in useFonts() in app/_layout.tsx.
export const fonts = {
  pixel: "PixelifySans-Bold", // big headings, prices, numbers
  pixelMedium: "PixelifySans-Medium", // small pixel labels and tags
  body: "SpaceGrotesk-Regular", // normal text
  bodyMedium: "SpaceGrotesk-Medium",
  bodyBold: "SpaceGrotesk-Bold", // buttons, product names
  mono: "JetBrainsMono-Regular", // Control room (admin) console look
  monoBold: "JetBrainsMono-Bold",
} as const;

export const colors = {
  // Surfaces, from back to front
  background: "#0C0B14", // app background, near-black with a violet tint
  surface: "#15131F", // cards, tab bar, sheets
  surfaceMuted: "#1E1A2E", // raised areas inside cards, inputs
  border: "#2C2742",
  track: "#262138", // the empty part of pixel bars

  // Text
  ink: "#F4F1FA", // main text
  inkSoft: "#CFC9DE", // secondary text
  muted: "#A9A3BD", // captions, hints (passes 4.5:1 contrast on background)

  // Brand
  accent: "#C6F432", // electric lime: main buttons, progress, active tab
  accentInk: "#0C0B14", // text and icons on top of lime
  accentSoft: "#232B0A", // lime-tinted background for selected items
  violet: "#9B6BFF", // second brand colour
  violetSoft: "#B79BFF",
  gold: "#FFC24B", // prices, stars, achievements

  // Feedback
  danger: "#FF6B81",
  dangerSoft: "#1F0F16",
  success: "#3DDBB8",
  successSoft: "#0F2A26",
  warning: "#FF9F43",
  star: "#FFC24B",
  pink: "#FF5FA2", // wishlist hearts
  shadow: "#000000", // hard pixel shadows
  white: "#FFFFFF",
  consoleBg: "#08070E", // Control room background
  consoleSurface: "#110F1B", // Control room rows and tiles
  // Loading screen shaker
  shakerLid: "#7C4FE6",
  shakerOutline: "#3B3458",
  shakerFoam: "#E4FF8A",
} as const;

// Each category is a "rarity" with its own colour: borders, tags and stat bars use categoryAccent,
// tiles behind product images use the darker categoryColors.
export const categoryAccent: Record<string, string> = {
  protein: "#9B6BFF",
  creatine: "#C6F432",
  vitamins: "#3DDBB8",
  "pre-workout": "#FF5FA2",
  snacks: "#FFC24B",
};

export const categoryColors: Record<string, string> = {
  protein: "#231C3D",
  creatine: "#232B0A",
  vitamins: "#0F2A26",
  "pre-workout": "#2A1424",
  snacks: "#2A200B",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

// Small radii keep the pixel look; pill stays round for badges and avatars.
export const radius = {
  sm: 2,
  md: 4,
  lg: 6,
  pill: 999,
} as const;

// Hard "arcade" shadow: solid black, offset down-right, no blur.
// iOS draws it from these values; Android ignores the offset, so the PixelCard
// component (next step) draws an offset block behind the card instead.
export const pixelShadow = {
  shadowColor: "#000000",
  shadowOffset: { width: 4, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 0,
} as const;

export const typography = {
  display: {
    fontFamily: fonts.pixel,
    fontSize: 30,
    lineHeight: 34,
    color: colors.ink,
  },
  title: {
    fontFamily: fonts.pixel,
    fontSize: 22,
    lineHeight: 26,
    color: colors.ink,
  },
  subtitle: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  body: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.inkSoft,
  },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.muted },
  label: {
    fontFamily: fonts.pixelMedium,
    fontSize: 12,
    letterSpacing: 0.5,
    textTransform: "uppercase" as const,
    color: colors.muted,
  },
  price: { fontFamily: fonts.pixel, fontSize: 18, color: colors.gold },
  mono: { fontFamily: fonts.mono, fontSize: 13, color: colors.ink },
};
