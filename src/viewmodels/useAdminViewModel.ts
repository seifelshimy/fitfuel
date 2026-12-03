// ViewModel for the Control room (Seif Elshimy), the store owner's admin area.
// Four tabs: Products (add / edit / delete with nutrition facts, sold out /
// restock), Orders (every customer's orders, change status), Stock (units per
// product, low stock first) and Tools (today's stats and the demo switch).
// Everything is saved in Cloud Firestore through adminRepository.

import { useMemo, useState } from 'react';
import { AdminOrder, ControlTab, OrderStatus } from '@/models/admin';
import { Product } from '@/models/product';
import { adminRepository } from '@/services/adminService';
import { setSimulateNetworkErrors } from '@/services/productService';
import { friendlyAuthError } from '@/utils/authValidation';
import { haptics } from '@/utils/haptics';
import { clampStock, controlStats, LOW_STOCK_LIMIT, stockLevel, validateStockCount } from '@/utils/stock';
import {
  EMPTY_PRODUCT_DRAFT,
  hasProductErrors,
  NewProductDraft,
  NutritionDraft,
  ProductErrors,
  validateNewProduct,
} from '@/utils/productValidation';
import { useAsyncData } from './useAsyncData';
import { useRefreshOnFocus } from './useRefreshOnFocus';

export type AdminSection = ControlTab;

// Firestore and validation errors become one plain sentence for the owner.
const toUserMessage = (error: unknown) =>
  error instanceof Error && !('code' in error) && error.message ? error.message : friendlyAuthError(error);

export function useAdminViewModel() {
  const [section, setSection] = useState<AdminSection>('products');
  const products = useAsyncData(() => adminRepository.getProducts(), []);
  const orders = useAsyncData(() => adminRepository.getOrders(), []);
  useRefreshOnFocus(products.refresh);
  useRefreshOnFocus(orders.refresh); // new customer orders arrive while the tab is open

  // Stock tab: the row being typed into, its text and its error.
  const [stockEditId, setStockEditId] = useState<string | null>(null);
  const [stockText, setStockText] = useState('');
  const [stockError, setStockError] = useState<string | null>(null);

  // Tools tab: the demo switch makes the shop screens show their error states.
  const [simulateErrors, setSimulateErrorsState] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null); // the row being updated
  const [actionError, setActionError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null); // null = adding a new product
  const [draft, setDraft] = useState<NewProductDraft>(EMPTY_PRODUCT_DRAFT);
  const [errors, setErrors] = useState<ProductErrors>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Run one update, show which row is busy, then reload that list.
  const runAction = async (id: string, work: () => Promise<unknown>, reload: () => void) => {
    setBusyId(id);
    setActionError(null);
    try {
      await work();
      haptics.success();
      reload();
    } catch (e) {
      haptics.error();
      setActionError(toUserMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const toggleStock = (p: Product) =>
    runAction(p.id, () => adminRepository.setInStock(p.id, !p.inStock), products.refresh);

  // Stock: + / − buttons change by one; typing a number saves on "Save".
  const changeStock = (p: Product, delta: number) => {
    const next = clampStock((p.stockCount ?? 0) + delta);
    if (next === (p.stockCount ?? 0)) return;
    runAction(p.id, () => adminRepository.setStockCount(p.id, next), products.refresh);
  };

  const startStockEdit = (p: Product) => {
    setStockEditId(p.id);
    setStockText(String(p.stockCount ?? 0));
    setStockError(null);
  };

  const cancelStockEdit = () => {
    setStockEditId(null);
    setStockError(null);
  };

  const saveStockEdit = () => {
    if (!stockEditId) return;
    const error = validateStockCount(stockText);
    if (error) {
      haptics.error();
      setStockError(error);
      return;
    }
    const id = stockEditId;
    setStockEditId(null);
    runAction(id, () => adminRepository.setStockCount(id, Number(stockText.trim())), products.refresh);
  };

  const toggleSimulateErrors = () => {
    const next = !simulateErrors;
    setSimulateNetworkErrors(next);
    setSimulateErrorsState(next);
    haptics.select();
  };

  const setOrderStatus = (o: AdminOrder, status: OrderStatus) => {
    if (o.status === status) return; // nothing to change
    runAction(o.id, () => adminRepository.updateOrderStatus(o.id, status), orders.refresh);
  };

  // One form for both adding and editing, like the Reminders screen.
  const openFormWith = (id: string | null, values: NewProductDraft) => {
    setEditingId(id);
    setDraft(values);
    setErrors({});
    setActionError(null);
    setConfirmDelete(false);
    setFormOpen(true);
  };

  const openCreate = () => openFormWith(null, EMPTY_PRODUCT_DRAFT);

  const openEdit = (p: Product) =>
    openFormWith(p.id, {
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: String(p.sizes[0]?.price ?? ''), // the form works with text
      sizeLabel: p.sizes[0]?.label ?? '',
      description: p.description,
      nutrition: {
        servingSize: p.nutrition.servingSize,
        calories: String(p.nutrition.calories),
        protein: String(p.nutrition.protein),
        carbs: String(p.nutrition.carbs),
        fat: String(p.nutrition.fat),
        sugar: String(p.nutrition.sugar),
      },
    });

  const closeForm = () => setFormOpen(false);

  const updateDraft = (changes: Partial<Omit<NewProductDraft, 'nutrition'>>) => {
    setDraft((d) => ({ ...d, ...changes }));
    setConfirmDelete(false);
    setErrors((e) => {
      const next = { ...e };
      for (const key of Object.keys(changes) as (keyof ProductErrors)[]) delete next[key];
      return next;
    });
  };

  // Nutrition fields live one level down, so they get their own update function.
  const updateNutrition = (changes: Partial<NutritionDraft>) => {
    setDraft((d) => ({ ...d, nutrition: { ...d.nutrition, ...changes } }));
    setConfirmDelete(false);
    setErrors((e) => {
      if (!e.nutrition) return e;
      const nutrition = { ...e.nutrition };
      for (const key of Object.keys(changes) as (keyof NutritionDraft)[]) delete nutrition[key];
      // Changing carbs can fix the "sugar more than carbs" error, so clear that too.
      if ('carbs' in changes) delete nutrition.sugar;
      return { ...e, nutrition: Object.keys(nutrition).length > 0 ? nutrition : undefined };
    });
  };

  const saveProduct = async () => {
    const found = validateNewProduct(draft);
    setErrors(found);
    if (hasProductErrors(found) || !draft.category) return;

    const n = draft.nutrition;
    const input = {
      name: draft.name.trim(),
      brand: draft.brand.trim(),
      category: draft.category,
      price: Number(draft.price.trim()),
      sizeLabel: draft.sizeLabel.trim(),
      description: draft.description.trim(),
      nutrition: {
        servingSize: n.servingSize.trim(),
        calories: Number(n.calories),
        protein: Number(n.protein),
        carbs: Number(n.carbs),
        fat: Number(n.fat),
        sugar: Number(n.sugar),
      },
    };

    setSaving(true);
    setActionError(null);
    try {
      if (editingId) await adminRepository.updateProduct(editingId, input);
      else await adminRepository.addProduct(input);
      setFormOpen(false);
      haptics.success();
      products.refresh();
    } catch (e) {
      haptics.error();
      setActionError(toUserMessage(e));
    } finally {
      setSaving(false);
    }
  };

  // First tap asks for confirmation, second tap deletes.
  const deleteEditing = async () => {
    if (!editingId) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    setActionError(null);
    try {
      await adminRepository.deleteProduct(editingId);
      setFormOpen(false);
      products.refresh();
    } catch (e) {
      setActionError(toUserMessage(e));
    } finally {
      setSaving(false);
      setConfirmDelete(false);
    }
  };

  const productList = useMemo(() => products.data ?? [], [products.data]);
  const orderList = useMemo(() => orders.data ?? [], [orders.data]);
  const stats = useMemo(() => controlStats(productList, orderList), [productList, orderList]);

  // Stock tab: sold out first, then low stock, then the rest by fewest units.
  const levelRank = { out: 0, low: 1, ok: 2 } as const;
  const stockList = useMemo(
    () =>
      [...productList].sort(
        (a, b) =>
          levelRank[stockLevel(a.stockCount, a.inStock)] - levelRank[stockLevel(b.stockCount, b.inStock)] ||
          (a.stockCount ?? 0) - (b.stockCount ?? 0),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [productList],
  );

  return {
    section,
    setSection,
    busyId,
    actionError,

    productsStatus: products.status,
    productsError: products.error,
    retryProducts: products.reload,
    products: productList,
    soldOutCount: stats.soldOut,
    toggleStock,

    stats,
    lowStockLimit: LOW_STOCK_LIMIT,
    stockList,
    changeStock,
    stockEditId,
    stockText,
    setStockText: (t: string) => {
      setStockText(t.replace(/[^\d]/g, '').slice(0, 4));
      setStockError(null);
    },
    stockError,
    startStockEdit,
    cancelStockEdit,
    saveStockEdit,

    simulateErrors,
    toggleSimulateErrors,

    ordersStatus: orders.status,
    ordersError: orders.error,
    retryOrders: orders.reload,
    orders: orderList,
    openOrderCount: stats.openOrders,
    setOrderStatus,

    formOpen,
    isEditing: editingId !== null,
    openCreate,
    openEdit,
    closeForm,
    draft,
    updateDraft,
    updateNutrition,
    errors,
    saving,
    saveProduct,
    confirmDelete,
    deleteEditing,
  };
}

export type AdminViewModel = ReturnType<typeof useAdminViewModel>;