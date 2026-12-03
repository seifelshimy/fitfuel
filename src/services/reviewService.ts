// Model layer (Seif Elshimy): the only place that knows where reviews are stored.
// Phase 2: Firestore. One review per user per product: the document id is
// productId_uid, so posting again updates your old review (the rules enforce this).

import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { Review, ReviewDraft } from "@/models/review";
import { getDb } from "@/services/firebase";

export interface ReviewRepository {
  getByProduct(productId: string): Promise<Review[]>;
  add(
    productId: string,
    userId: string,
    authorName: string,
    draft: ReviewDraft,
  ): Promise<Review>;
}

class FirestoreReviewRepository implements ReviewRepository {
  async getByProduct(productId: string): Promise<Review[]> {
    const snap = await getDocs(
      query(
        collection(getDb(), "reviews"),
        where("productId", "==", productId),
      ),
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Review, "id">) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)); // newest first
  }

  async add(
    productId: string,
    userId: string,
    authorName: string,
    draft: ReviewDraft,
  ): Promise<Review> {
    const id = `${productId}_${userId}`;
    const data = {
      productId,
      userId,
      authorName,
      rating: draft.rating,
      comment: draft.comment.trim(),
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(getDb(), "reviews", id), data);
    return { id, ...data };
  }
}

export const reviewRepository: ReviewRepository =
  new FirestoreReviewRepository();
