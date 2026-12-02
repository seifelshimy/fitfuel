// Root navigator. Guests can browse the shop (tabs + product details); buying
// (checkout) and writing reviews need an account, so those screens send a guest
// to Login. Login and Sign up open on top and close again after success.
// The providers share auth, the fitness profile, the cart and the wishlist.
// Phase 2: loads the FitFuel fonts first and keeps the native splash on screen
// until they are ready, so text never flashes in the wrong font. Then the animated
// LoadingScreen plays on top while the screens, their data and the saved login
// load underneath.
// Daily quests: tapping a quest notification opens the quests screen, also when
// the tap is what started the app (a guest is sent to Login first by the guard).

import React, { useCallback, useEffect, useState } from 'react';
import { Href, router, SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { FitnessProfileProvider } from '@/context/FitnessProfileContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { LoadingScreen } from '@/components/LoadingScreen';
import { configureNotifications, onQuestNotificationTap } from '@/services/notificationService';
import { colors, fonts } from '@/theme';

// Keep the native splash visible until we hide it ourselves.
SplashScreen.preventAutoHideAsync();
configureNotifications();

function AppNavigator() {
  const { status } = useAuth();
  const signedIn = status === 'signedIn';

  // The animated intro plays once per app start, on top of the app, and stays
  // until both the animation is over and the saved login has been checked.
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  const showIntro = !introDone || status === 'loading';

  // Wait until the saved login is known, so the guard can decide where a tap goes.
  useEffect(() => {
    if (status === 'loading') return;
    return onQuestNotificationTap((url) => router.push(url as Href));
  }, [status]);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerTintColor: colors.ink,
          headerStyle: { backgroundColor: colors.background },
          headerTitleStyle: { fontFamily: fonts.pixel, fontSize: 20 },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: '' }} />

        {/* Need an account: a guest who opens these is sent to Login */}
        <Stack.Protected guard={signedIn} redirectTo="/login">
          <Stack.Screen name="checkout" options={{ title: 'Checkout' }} />
          <Stack.Screen name="review/[productId]" options={{ title: 'Reviews' }} />
        </Stack.Protected>

        <Stack.Screen name="(auth)" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack>
      {showIntro ? <LoadingScreen onFinish={finishIntro} /> : null}
    </>
  );
}

export default function RootLayout() {
  // The keys here are the font family names used in theme/index.ts.
  const [fontsLoaded, fontError] = useFonts({
    [fonts.pixel]: require('../../assets/fonts/PixelifySans-Bold.ttf'),
    [fonts.pixelMedium]: require('../../assets/fonts/PixelifySans-Medium.ttf'),
    [fonts.body]: require('../../assets/fonts/SpaceGrotesk-Regular.ttf'),
    [fonts.bodyMedium]: require('../../assets/fonts/SpaceGrotesk-Medium.ttf'),
    [fonts.bodyBold]: require('../../assets/fonts/SpaceGrotesk-Bold.ttf'),
    [fonts.mono]: require('../../assets/fonts/JetBrainsMono-Regular.ttf'),
    [fonts.monoBold]: require('../../assets/fonts/JetBrainsMono-Bold.ttf'),
  });

  useEffect(() => {
    // Hide the splash when fonts are ready. If a font fails to load we still
    // continue: the app falls back to the system font instead of freezing.
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <FitnessProfileProvider>
          <CartProvider>
            <WishlistProvider>
              <AppNavigator />
            </WishlistProvider>
          </CartProvider>
        </FitnessProfileProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
