// Orders screen ViewModel (Saif Nasr, 242769): the signed-in customer's order
// history from Firestore, plus receipts.
//
// Phase 2: order status is no longer changed from this screen. The Firestore
// rules allow only an admin to update an order, so the status shown here is
// whatever Seif's Control room has set. Pull to refresh to pick up a change.

import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import type { Order } from '@/models/order';
import { getOrders } from '@/services/orderService';
import { readOrderReceipt } from '@/services/receiptService';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useOrdersViewModel() {
  const { placed } = useLocalSearchParams<{ placed?: string }>();
  const { user, status } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [receiptText, setReceiptText] = useState<string | null>(null);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [isReceiptVisible, setIsReceiptVisible] = useState(false);
  const [isReceiptLoading, setIsReceiptLoading] = useState(false);

  const reloadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      setOrders(await getOrders(user.uid));
    } catch (loadError) {
      setError(errorMessage(loadError, 'We couldn’t load your orders.'));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Reload whenever the screen gains focus so a just-placed order appears.
  useFocusEffect(
    useCallback(() => {
      void reloadOrders();
    }, [reloadOrders]),
  );

  const getReceipt = useCallback((fileName: string) => readOrderReceipt(fileName), []);

  const openReceipt = useCallback(
    async (order: Order) => {
      setIsReceiptVisible(true);
      setReceiptText(null);
      setReceiptError(null);

      if (!order.receiptFileName) {
        setReceiptError('No receipt was saved on this device for this order.');
        return;
      }

      setIsReceiptLoading(true);
      try {
        setReceiptText(await getReceipt(order.receiptFileName));
      } catch (readError) {
        setReceiptError(errorMessage(readError, 'We couldn’t open this receipt.'));
      } finally {
        setIsReceiptLoading(false);
      }
    },
    [getReceipt],
  );

  const closeReceipt = useCallback(() => setIsReceiptVisible(false), []);

  return {
    orders,
    isLoading: isLoading || status === 'loading',
    error,
    isEmpty: !isLoading && !error && orders.length === 0,
    placedOrderNumber: typeof placed === 'string' ? placed : null,
    reloadOrders,
    getReceipt,
    receiptText,
    receiptError,
    isReceiptVisible,
    isReceiptLoading,
    openReceipt,
    closeReceipt,
  };
}
