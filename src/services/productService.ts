// Model layer (Ahmed Mohamed): the only place that knows where product data comes from.
// Phase 2: products are read from the Cloud Firestore "products" collection, which the
// store owner fills and edits in the Control room (Seif). Anyone can read it, even
// guests (see firestore.rules). The screens did not change: they still only talk to
// the ProductRepository interface.

import { FirebaseError } from 'firebase/app';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { Product } from '@/models/product';
import { toProduct } from '@/utils/productMapper';
import { FirebaseNotConfiguredError, getDb } from './firebase';

export interface ProductRepository {
  getAll(): Promise<Product[]>;
  getById(id: string): Promise<Product>;
}

export class ProductNotFoundError extends Error {
  constructor(id: string) {
    super(`We couldn't find this product (id: ${id}). It may have been removed.`);
    this.name = 'ProductNotFoundError';
  }
}

/** Firestore error codes turned into messages a shopper understands. */
function friendlyError(error: unknown): Error {
  if (error instanceof FirebaseNotConfiguredError || error instanceof ProductNotFoundError) return error;
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'unavailable':
      case 'deadline-exceeded':
        return new Error('No connection. Check your internet and try again.');
      case 'permission-denied':
        return new Error("The store can't be opened right now. Please try again later.");
      default:
        return new Error('The products could not be loaded. Please try again.');
    }
  }
  return error instanceof Error ? error : new Error('The products could not be loaded. Please try again.');
}

// The Control room has a demo switch that makes every shop screen show its error state.
let simulateNetworkErrors = false;
export function setSimulateNetworkErrors(value: boolean) {
  simulateNetworkErrors = value;
}

function checkSimulatedError() {
  if (simulateNetworkErrors) throw new Error('No connection. Check your internet and try again.');
}

class FirestoreProductRepository implements ProductRepository {
  async getAll(): Promise<Product[]> {
    checkSimulatedError();
    try {
      const snap = await getDocs(collection(getDb(), 'products'));
      return snap.docs.map((d) => toProduct(d.id, d.data())).sort((a, b) => a.name.localeCompare(b.name));
    } catch (e) {
      throw friendlyError(e);
    }
  }

  async getById(id: string): Promise<Product> {
    checkSimulatedError();
    try {
      const snap = await getDoc(doc(getDb(), 'products', id));
      if (!snap.exists()) throw new ProductNotFoundError(id);
      return toProduct(snap.id, snap.data());
    } catch (e) {
      throw friendlyError(e);
    }
  }
}

export const productRepository: ProductRepository = new FirestoreProductRepository();

/** Turns any thrown value into a message that is safe to show the user. */
export function toUserMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}
