// Bottom tab bar (Phase 2 navigation, Seif Elshimy).
// 5 main tabs: Home, Search, Scan (raised button), Stack (cart) and Me.
// Every other screen still lives in this folder but is hidden from the bar
// (href: null) and opened from the Me hub, so no screen was removed:
//   Ahmed Mohamed: Home, Search (+ Product details, stacked)
//   Mohamed Salim: Scan tab; Fitness profile and Recommendations via Me
//   Saif Nasr: Stack (cart) tab with item count; Orders via Me (+ Checkout, stacked)
//   Seif Elshimy: Me hub; Wishlist and Daily quests (reminders) via Me;
//   Control room (admin): a 6th "Control" tab that only exists for the store owner

import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GuestHeader } from "@/components/GuestHeader";
import { useAuth } from "@/context/AuthContext";
import { colors, fonts } from "@/theme";
import { haptics } from "@/utils/haptics";
import { useCartViewModel } from "@/viewmodels/useCartViewModel";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

function tabIcon(outline: IconName, filled: IconName) {
  return ({ color, focused }: { color: unknown; focused: boolean }) => (
    <Ionicons
      name={focused ? filled : outline}
      size={22}
      color={color as string}
    />
  );
}

// Hide the button but keep the route reachable (href: null blocks the route in this SDK).
const HIDDEN = { tabBarItemStyle: { display: "none" as const } };

export default function TabsLayout() {
  const { itemCount } = useCartViewModel();
  const { isAdmin, status } = useAuth();
  const signedIn = status === "signedIn";

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        // Guests get a Log in / Sign up bar at the top of every tab.
        headerShown: !signedIn,
        header: () => <GuestHeader />,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 2,
        },
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11 },
        sceneStyle: { backgroundColor: colors.background },
      }}
      screenListeners={{ tabPress: () => haptics.select() }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: tabIcon("home-outline", "home") }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Search",
          tabBarIcon: tabIcon("search-outline", "search"),
        }}
      />
      <Tabs.Screen
        name="scanner"
        options={{
          title: "Scan",
          tabBarAccessibilityLabel: "Scan a barcode",
          // The raised lime button in the middle of the bar.
          tabBarButton: ({ onPress, accessibilityState }) => (
            <Pressable
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel="Scan a barcode"
              accessibilityState={accessibilityState}
              style={styles.scanSlot}
            >
              <View style={styles.scanShadow} />
              <View style={styles.scanButton}>
                <Ionicons name="scan" size={26} color={colors.accentInk} />
              </View>
              <Text style={styles.scanLabel}>Scan</Text>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: "Stack",
          tabBarBadge:
            itemCount > 0 ? (itemCount > 99 ? "99+" : itemCount) : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.accent,
            color: colors.accentInk,
            fontFamily: fonts.pixel,
          },
          tabBarIcon: tabIcon("bag-handle-outline", "bag-handle"),
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: "Me",
          tabBarIcon: tabIcon("person-outline", "person"),
        }}
      />

      {/* Store owner only: customers never get this tab, and opening /admin sends them Home */}
      <Tabs.Protected guard={isAdmin} redirectTo="/">
        <Tabs.Screen
          name="admin"
          options={{
            title: "Control",
            tabBarActiveTintColor: colors.gold,
            tabBarIcon: tabIcon("terminal-outline", "terminal"),
          }}
        />
      </Tabs.Protected>

      {/* Opened from the Me hub, not shown in the bar. Personal screens need an
          account: a guest who opens one is sent to Login. */}
      <Tabs.Protected guard={signedIn} redirectTo="/login">
        <Tabs.Screen name="profile" options={HIDDEN} />
        <Tabs.Screen name="recommendations" options={HIDDEN} />
        <Tabs.Screen name="orders" options={HIDDEN} />
        <Tabs.Screen name="wishlist" options={HIDDEN} />
        <Tabs.Screen name="reminders" options={HIDDEN} />
      </Tabs.Protected>
    </Tabs>
  );
}

const BUTTON = 50;

const styles = StyleSheet.create({
  scanSlot: { flex: 1, alignItems: "center", justifyContent: "flex-start" },
  scanShadow: {
    position: "absolute",
    top: -12,
    width: BUTTON,
    height: BUTTON,
    backgroundColor: colors.shadow,
    marginLeft: 8,
  },
  scanButton: {
    marginTop: -16,
    width: BUTTON,
    height: BUTTON,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.accentInk,
    alignItems: "center",
    justifyContent: "center",
  },
  scanLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.ink,
    marginTop: 2,
  },
});
