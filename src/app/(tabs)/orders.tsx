// Screen 3 (Saif Nasr, 242769): Orders.
// Phase 2: the list comes from Firestore for the signed-in customer. Status is
// set by the store owner in the Control room, so this screen shows it and
// refreshes rather than changing it.

import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OrderStatusCard } from '@/components/OrderStatusCard';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { colors, fonts, spacing, typography } from '@/theme';
import { useOrdersViewModel } from '@/viewmodels/useOrdersViewModel';

export default function OrdersScreen() {
  const vm = useOrdersViewModel();

  let body: React.ReactNode;

  if (vm.isLoading && vm.orders.length === 0) {
    body = <LoadingState message="Loading your orders…" />;
  } else if (vm.error) {
    body = <ErrorState message={vm.error} onRetry={vm.reloadOrders} />;
  } else if (vm.isEmpty) {
    body = (
      <EmptyState
        icon="receipt-outline"
        title="No orders yet"
        message="Orders you place at checkout appear here so you can track them."
        actionLabel="Refresh"
        onAction={vm.reloadOrders}
      />
    );
  } else {
    body = (
      <FlatList
        data={vm.orders}
        keyExtractor={(order) => order.id}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={vm.isLoading}
            onRefresh={vm.reloadOrders}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        ListHeaderComponent={
          <View>
            <ScreenHeader title="Your orders" subtitle="Track deliveries and open your receipts." />
            {vm.placedOrderNumber ? (
              <PixelCard borderColor={colors.success} style={styles.banner}>
                <View style={styles.bannerRow}>
                  <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                  <Text style={styles.successText}>
                    Order {vm.placedOrderNumber} placed. Thank you!
                  </Text>
                </View>
              </PixelCard>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <OrderStatusCard
            order={item}
            isHighlighted={vm.placedOrderNumber === item.orderNumber}
            onViewReceipt={() => vm.openReceipt(item)}
          />
        )}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {body}

      <Modal visible={vm.isReceiptVisible} animationType="slide" transparent onRequestClose={vm.closeReceipt}>
        <View style={styles.backdrop}>
          {/* Dimmed layer behind the sheet: theme colour + opacity instead of a hard-coded rgba. */}
          <Pressable
            style={styles.dim}
            onPress={vm.closeReceipt}
            accessibilityRole="button"
            accessibilityLabel="Close receipt"
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={typography.title}>Receipt</Text>
              <Pressable
                onPress={vm.closeReceipt}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close receipt"
              >
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>

            {vm.isReceiptLoading ? (
              <View style={styles.receiptState}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : vm.receiptError ? (
              <View style={styles.receiptState}>
                <Text style={[typography.body, styles.errorText]}>{vm.receiptError}</Text>
              </View>
            ) : (
              <ScrollView style={styles.receiptScroll} contentContainerStyle={styles.receiptPaper}>
                <Text style={styles.receiptText} selectable>
                  {vm.receiptText}
                </Text>
              </ScrollView>
            )}

            <PrimaryButton label="Done" onPress={vm.closeReceipt} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  separator: { height: spacing.md },
  banner: { marginBottom: spacing.lg },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  successText: { flex: 1, fontFamily: fonts.pixelMedium, fontSize: 14, color: colors.success },
  errorText: { flex: 1, color: colors.danger, fontFamily: fonts.bodyMedium, fontSize: 13 },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  dim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.background, opacity: 0.8 },
  sheet: {
    maxHeight: '85%',
    backgroundColor: colors.background,
    borderTopWidth: 2,
    borderColor: colors.border,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  receiptState: { minHeight: 160, alignItems: 'center', justifyContent: 'center' },
  receiptScroll: { flexGrow: 0 },
  receiptPaper: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  receiptText: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 18, color: colors.ink },
});
