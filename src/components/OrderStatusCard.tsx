// One order in the history (Saif Nasr, 242769).
// Phase 2: pixel card, segmented progress bar and theme-only colours.
// The status is read-only here — only the store owner's Control room can move
// an order forward, which is what the Firestore rules allow.

import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import {
  ORDER_STATUS_FLOW,
  CARD_BRAND_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  formatDeliveryAddress,
  type Order,
  type OrderStatus,
} from '@/models/order';
import { colors, fonts, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import { PixelBar } from './PixelBar';
import { PixelCard } from './PixelCard';
import { PrimaryButton } from './PrimaryButton';
import { Tag } from './Tag';

interface Props {
  order: Order;
  isHighlighted?: boolean;
  onViewReceipt: () => void;
}

/** Status colours from Seif's Phase 2 doc, all from the theme (no hard-coded hex). */
const STATUS_COLOR: Record<OrderStatus, string> = {
  pending: colors.gold,
  confirmed: colors.violetSoft,
  out_for_delivery: colors.success,
  delivered: colors.accent,
  cancelled: colors.danger,
};

function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderStatusCard({ order, isHighlighted, onViewReceipt }: Props) {
  const stepIndex = ORDER_STATUS_FLOW.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';
  const statusColor = STATUS_COLOR[order.status] ?? colors.muted;
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  // A cancelled order is not a step on the normal flow, so its bar stays empty.
  const progress = isCancelled || stepIndex < 0 ? 0 : (stepIndex + 1) / ORDER_STATUS_FLOW.length;

  return (
    <PixelCard borderColor={isHighlighted ? colors.accent : colors.border}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.orderNumber}>{order.orderNumber}</Text>
          <Text style={typography.caption}>{formatOrderDate(order.createdAt)}</Text>
        </View>
        <Tag label={ORDER_STATUS_LABELS[order.status].toUpperCase()} color={statusColor} />
      </View>

      <View style={styles.progressBlock}>
        <PixelBar
          value={progress}
          segments={ORDER_STATUS_FLOW.length}
          color={statusColor}
          height={12}
          accessibilityLabel={`Status: ${ORDER_STATUS_LABELS[order.status]}`}
        />
        <View style={styles.progressLabels}>
          {ORDER_STATUS_FLOW.map((status, index) => (
            <Text
              key={status}
              style={[styles.progressLabel, !isCancelled && index <= stepIndex && styles.progressLabelActive]}
              numberOfLines={1}
            >
              {ORDER_STATUS_LABELS[status]}
            </Text>
          ))}
        </View>
      </View>

      <View style={styles.detailRow}>
        <Ionicons name="location-outline" size={16} color={colors.muted} />
        <Text style={[typography.body, styles.detailText]} numberOfLines={2}>
          {formatDeliveryAddress(order.address)}
        </Text>
      </View>
      <View style={styles.detailRow}>
        <Ionicons name="cube-outline" size={16} color={colors.muted} />
        <Text style={[typography.body, styles.detailText]}>
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </Text>
      </View>

      <View style={styles.totalRow}>
        <View style={styles.paymentBadge}>
          <Ionicons
            name={order.paymentMethod === 'cod' ? 'cash-outline' : 'card-outline'}
            size={14}
            color={colors.inkSoft}
          />
          <Text style={styles.paymentText} numberOfLines={1}>
            {order.card
              ? `${CARD_BRAND_LABELS[order.card.brand]} •••• ${order.card.last4}`
              : PAYMENT_METHOD_LABELS[order.paymentMethod]}{' '}
            · {order.paymentStatus === 'paid' ? 'Paid' : 'Pay on delivery'}
          </Text>
        </View>
        <Text style={styles.total}>{formatPrice(order.totals.total)}</Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="View receipt" icon="receipt-outline" variant="secondary" onPress={onViewReceipt} />
      </View>
    </PixelCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerText: { flex: 1, gap: 2 },
  orderNumber: { fontFamily: fonts.pixel, fontSize: 17, color: colors.ink },
  progressBlock: { gap: spacing.xs, marginTop: spacing.md },
  progressLabels: { flexDirection: 'row', gap: 2 },
  progressLabel: {
    flex: 1,
    fontFamily: fonts.pixelMedium,
    fontSize: 9,
    color: colors.muted,
  },
  progressLabelActive: { color: colors.ink },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginTop: spacing.md },
  detailText: { flex: 1, fontSize: 14 },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  paymentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  paymentText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.inkSoft, flexShrink: 1 },
  total: { fontFamily: fonts.pixel, fontSize: 20, color: colors.gold },
  actions: { marginTop: spacing.md },
});
