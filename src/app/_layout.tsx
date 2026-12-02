// Root navigator. The tab bar lives in (tabs)/; product details, checkout and
// reviews are stacked on top. The providers share the fitness profile, the cart
// and the wishlist across every screen.
// Phase 2: loads the FitFuel fonts first and keeps the native splash on screen
// until they are ready, so text never flashes in the wrong font. Then the animated
// LoadingScreen plays on top while the screens and their data load underneath.

import React, { useCallback, useEffect, useState } from "react";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CartProvider } from "@/context/CartContext";
import { FitnessProfileProvider } from "@/context/FitnessProfileContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { LoadingScreen } from "@/components/LoadingScreen";
import { colors, fonts } from "@/theme";

// Keep the native splash visible until we hide it ourselves.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // The keys here are the font family names used in theme/index.ts.
  const [fontsLoaded, fontError] = useFonts({
    [fonts.pixel]: require("../../assets/fonts/PixelifySans-Bold.ttf"),
    [fonts.pixelMedium]: require("../../assets/fonts/PixelifySans-Medium.ttf"),
    [fonts.body]: require("../../assets/fonts/SpaceGrotesk-Regular.ttf"),
    [fonts.bodyMedium]: require("../../assets/fonts/SpaceGrotesk-Medium.ttf"),
    [fonts.bodyBold]: require("../../assets/fonts/SpaceGrotesk-Bold.ttf"),
    [fonts.mono]: require("../../assets/fonts/JetBrainsMono-Regular.ttf"),
    [fonts.monoBold]: require("../../assets/fonts/JetBrainsMono-Bold.ttf"),
  });

  // The animated intro plays once per app start, on top of the app.
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);

  useEffect(() => {
    // Hide the splash when fonts are ready. If a font fails to load we still
    // continue: the app falls back to the system font instead of freezing.
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <FitnessProfileProvider>
        <CartProvider>
          <WishlistProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerTintColor: colors.ink,
                headerStyle: { backgroundColor: colors.background },
                headerTitleStyle: { fontFamily: fonts.pixel, fontSize: 20 },
                headerShadowVisible: false,
                headerBackButtonDisplayMode: "minimal",
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="product/[id]" options={{ title: "" }} />
              <Stack.Screen name="checkout" options={{ title: "Checkout" }} />
            </Stack>
            {!introDone && <LoadingScreen onFinish={finishIntro} />}
          </WishlistProvider>
        </CartProvider>
      </FitnessProfileProvider>
    </SafeAreaProvider>
  );
}
