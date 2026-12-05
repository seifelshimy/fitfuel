// View: Control room (Seif Elshimy), the store owner's admin area.
// Only admin accounts get this tab (see (tabs)/_layout.tsx), and Firestore rules
// refuse these writes from anyone else. Console look from the Phase 2 mockup.
// Four tabs: Products, Orders, Stock and Tools. Only renders what
// useAdminViewModel gives it.

import { Ionicons } from '@expo/vector-icons';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip } from '@/components/Chip';
import { FormField } from '@/components/FormField';
import { PrimaryButton } from '@/components/PrimaryButton';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { AdminOrder, ControlTab, ORDER_STATUSES, OrderStatus } from '@/models/admin';
import { CATEGORIES, Product, startingPrice } from '@/models/product';
import { categoryAccent, colors, fonts, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import { stockLevel } from '@/utils/stock';
import { AdminViewModel, useAdminViewModel } from '@/viewmodels/useAdminViewModel';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TABS: { id: ControlTab; label: string }[] = [
  { id: 'products', label: 'PRODUCTS' },
  { id: 'orders', label: 'ORDERS' },
  { id: 'stock', label: 'STOCK' },
  { id: 'tools', label: 'TOOLS' },
];

const STATUS_COLOR: Record<OrderStatus, string> = {
  pending: colors.gold,
  confirmed: colors.violetSoft,
  out_for_delivery: colors.success,
  delivered: colors.accent,
  cancelled: colors.danger,
};

const LEVEL = {
  out: { label: 'SOLD OUT', color: colors.danger },
  low: { label: 'LOW', color: colors.warning },
  ok: { label: 'IN STOCK', color: colors.accent },
} as const;

export default function ControlRoomScreen() {
  const vm = useAdminViewModel();
  const badge = (tab: ControlTab) =>
    tab === 'orders' ? vm.stats.openOrders : tab === 'stock' ? vm.stats.lowStock + vm.stats.soldOut : null;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.title} accessibilityRole="header">
            Control room
          </Text>
          <Text style={styles.online}>● ONLINE</Text>
        </View>
        <Text style={styles.prompt}>store-owner@fitfuel ~ $ {vm.section}</Text>
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((t) => {
            const selected = vm.section === t.id;
            const count = badge(t.id);
            return (
              <Pressable
                key={t.id}
                onPress={() => vm.setSection(t.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={[styles.tab, selected && styles.tabSelected]}
              >
                <Text style={[styles.tabText, selected && styles.tabTextSelected]} numberOfLines={1}>
                  {t.label}
                  {count ? ` [${count}]` : ''}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {vm.actionError && !vm.formOpen ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={styles.errorBannerText}>{vm.actionError}</Text>
        </View>
      ) : null}

      {vm.section === 'products' ? <ProductsTab vm={vm} /> : null}
      {vm.section === 'orders' ? <OrdersTab vm={vm} /> : null}
      {vm.section === 'stock' ? <StockTab vm={vm} /> : null}
      {vm.section === 'tools' ? <ToolsTab vm={vm} /> : null}
      <ProductForm vm={vm} />
    </SafeAreaView>
  );
}

// ---------- Products ----------

function ProductsTab({ vm }: { vm: AdminViewModel }) {
  if (vm.productsStatus === 'loading') return <LoadingState message="Loading products…" />;
  if (vm.productsStatus === 'error') return <ErrorState message={vm.productsError ?? ''} onRetry={vm.retryProducts} />;

  return (
    <FlatList
      data={vm.products}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={<PrimaryButton label="$ add-product --new" icon="add" onPress={vm.openCreate} />}
      ListEmptyComponent={<EmptyState icon="cube-outline" title="No products yet" message="Add your first product." />}
      renderItem={({ item }) => (
        <ProductRow
          product={item}
          busy={vm.busyId === item.id}
          onEdit={() => vm.openEdit(item)}
          onToggleStock={() => vm.toggleStock(item)}
        />
      )}
    />
  );
}

function ProductRow(props: { product: Product; busy: boolean; onEdit: () => void; onToggleStock: () => void }) {
  const { product, busy } = props;
  const category = CATEGORIES.find((c) => c.id === product.category)?.label ?? product.category;
  const level = LEVEL[stockLevel(product.stockCount, product.inStock)];
  return (
    <View style={[styles.row, { borderLeftColor: categoryAccent[product.category] ?? colors.border }]}>
      <View style={styles.rowTop}>
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {product.name}
          </Text>
          <Text style={styles.rowMeta}>
            {product.brand} · {category} · {formatPrice(startingPrice(product))}
          </Text>
        </View>
        <Text style={[styles.pill, { color: level.color, borderColor: level.color }]}>{level.label}</Text>
      </View>
      <View style={styles.rowButtons}>
        <ConsoleButton icon="create-outline" label="edit" onPress={props.onEdit} disabled={busy} />
        <ConsoleButton
          icon={product.inStock ? 'remove-circle-outline' : 'add-circle-outline'}
          label={busy ? 'saving…' : product.inStock ? 'mark sold out' : 'restock'}
          onPress={props.onToggleStock}
          disabled={busy}
        />
      </View>
    </View>
  );
}

function ConsoleButton(props: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      style={({ pressed }) => [styles.consoleButton, (pressed || props.disabled) && styles.dim]}
    >
      <Ionicons name={props.icon} size={15} color={colors.ink} />
      <Text style={styles.consoleButtonText}>{props.label}</Text>
    </Pressable>
  );
}

// ---------- Orders ----------

function OrdersTab({ vm }: { vm: AdminViewModel }) {
  if (vm.ordersStatus === 'loading') return <LoadingState message="Loading orders…" />;
  if (vm.ordersStatus === 'error') return <ErrorState message={vm.ordersError ?? ''} onRetry={vm.retryOrders} />;

  return (
    <FlatList
      data={vm.orders}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        <EmptyState
          icon="receipt-outline"
          title="No orders yet"
          message="Customers' orders appear here as soon as they check out."
          actionLabel="Refresh"
          onAction={vm.retryOrders}
        />
      }
      renderItem={({ item }) => <OrderCard order={item} busy={vm.busyId === item.id} vm={vm} />}
    />
  );
}

function OrderCard({ order, busy, vm }: { order: AdminOrder; busy: boolean; vm: AdminViewModel }) {
  const date = new Date(order.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <View style={[styles.row, { borderLeftColor: STATUS_COLOR[order.status] }]}>
      <View style={styles.rowTop}>
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle}>{order.reference ?? order.id}</Text>
          <Text style={styles.rowMeta}>
            {order.customerName} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'} · {formatPrice(order.total)}
          </Text>
          <Text style={styles.rowMeta}>{busy ? 'updating…' : date}</Text>
        </View>
        <Text style={[styles.pill, { color: STATUS_COLOR[order.status], borderColor: STATUS_COLOR[order.status] }]}>
          {ORDER_STATUSES.find((s) => s.id === order.status)?.label.toUpperCase()}
        </Text>
      </View>
      <Text style={styles.smallLabel}>set status</Text>
      <View style={styles.chips}>
        {ORDER_STATUSES.map((s) => (
          <Chip
            key={s.id}
            label={s.label}
            color={STATUS_COLOR[s.id]}
            selected={order.status === s.id}
            disabled={busy}
            onPress={() => vm.setOrderStatus(order, s.id)}
          />
        ))}
      </View>
    </View>
  );
}

// ---------- Stock ----------

function StockTab({ vm }: { vm: AdminViewModel }) {
  if (vm.productsStatus === 'loading') return <LoadingState message="Loading stock…" />;
  if (vm.productsStatus === 'error') return <ErrorState message={vm.productsError ?? ''} onRetry={vm.retryProducts} />;

  return (
    <FlatList
      data={vm.stockList}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <Text style={styles.prompt}>
          # sold out first · low = {vm.lowStockLimit} units or fewer · customers see "Only X left"
        </Text>
      }
      ListEmptyComponent={<EmptyState icon="cube-outline" title="No products yet" />}
      renderItem={({ item }) => {
        const level = LEVEL[stockLevel(item.stockCount, item.inStock)];
        const busy = vm.busyId === item.id;
        const editing = vm.stockEditId === item.id;
        return (
          <View style={[styles.row, { borderLeftColor: level.color }]}>
            <View style={styles.rowTop}>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.rowMeta, { color: level.color }]}>{level.label}</Text>
              </View>
              {editing ? (
                <View style={styles.stockEdit}>
                  <TextInput
                    value={vm.stockText}
                    onChangeText={vm.setStockText}
                    keyboardType="number-pad"
                    maxLength={4}
                    autoFocus
                    accessibilityLabel={`Units of ${item.name}`}
                    style={[styles.stockInput, vm.stockError ? { borderColor: colors.danger } : null]}
                    onSubmitEditing={vm.saveStockEdit}
                  />
                  <ConsoleButton icon="checkmark" label="save" onPress={vm.saveStockEdit} />
                  <Pressable onPress={vm.cancelStockEdit} accessibilityRole="button" accessibilityLabel="Cancel" hitSlop={8}>
                    <Ionicons name="close" size={20} color={colors.muted} />
                  </Pressable>
                </View>
              ) : (
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => vm.changeStock(item, -1)}
                    disabled={busy || (item.stockCount ?? 0) <= 0}
                    accessibilityRole="button"
                    accessibilityLabel={`One less ${item.name}`}
                    style={({ pressed }) => [styles.stepButton, (pressed || busy) && styles.dim]}
                  >
                    <Text style={styles.stepText}>−</Text>
                  </Pressable>
                  <Pressable onPress={() => vm.startStockEdit(item)} accessibilityRole="button" accessibilityLabel="Type a number of units">
                    <Text style={styles.stockCount}>{busy ? '…' : item.stockCount ?? 0}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => vm.changeStock(item, 1)}
                    disabled={busy}
                    accessibilityRole="button"
                    accessibilityLabel={`One more ${item.name}`}
                    style={({ pressed }) => [styles.stepButton, styles.stepPlus, (pressed || busy) && styles.dim]}
                  >
                    <Text style={[styles.stepText, { color: colors.accentInk }]}>+</Text>
                  </Pressable>
                </View>
              )}
            </View>
            {editing && vm.stockError ? <Text style={styles.error}>{vm.stockError}</Text> : null}
          </View>
        );
      }}
    />
  );
}

// ---------- Tools ----------

function ToolsTab({ vm }: { vm: AdminViewModel }) {
  const tiles = [
    { label: 'ORDERS TODAY', value: vm.stats.ordersToday, color: colors.ink },
    { label: 'OPEN ORDERS', value: vm.stats.openOrders, color: colors.gold },
    { label: 'SOLD OUT', value: vm.stats.soldOut, color: colors.danger },
    { label: 'LOW STOCK', value: vm.stats.lowStock, color: colors.warning },
  ];
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Text style={styles.prompt}>$ status --today</Text>
      <View style={styles.tiles}>
        {tiles.map((t) => (
          <View key={t.label} style={styles.tile}>
            <Text style={styles.tileLabel}>{t.label}</Text>
            <Text style={[styles.tileValue, { color: t.color }]}>{t.value}</Text>
          </View>
        ))}
      </View>
      <View style={styles.tile}>
        <Text style={styles.tileLabel}>REVENUE (DELIVERED)</Text>
        <Text style={[styles.tileValue, { color: colors.accent }]}>{formatPrice(vm.stats.revenueDelivered)}</Text>
      </View>

      <Text style={[styles.prompt, styles.toolsHeading]}>$ demo-tools</Text>
      <View style={styles.row}>
        <View style={styles.rowTop}>
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle}>Simulate network errors</Text>
            <Text style={styles.rowMeta}>Shop screens show their friendly error state (for the demo).</Text>
          </View>
          <Switch
            value={vm.simulateErrors}
            onValueChange={vm.toggleSimulateErrors}
            trackColor={{ false: colors.border, true: colors.accentSoft }}
            thumbColor={vm.simulateErrors ? colors.accent : colors.muted}
            accessibilityLabel="Simulate network errors"
          />
        </View>
      </View>
      <PrimaryButton label="$ refresh --all" icon="refresh" variant="secondary" onPress={() => { vm.retryProducts(); vm.retryOrders(); }} />
    </ScrollView>
  );
}

// ---------- Product form (add / edit) ----------

function ProductForm({ vm }: { vm: AdminViewModel }) {
  return (
    <Modal visible={vm.formOpen} animationType="slide" transparent onRequestClose={vm.closeForm}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={vm.closeForm} accessibilityLabel="Close form" />
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{vm.isEditing ? '$ edit-product' : '$ add-product'}</Text>
              <Pressable onPress={vm.closeForm} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>

            <FormField
              label="Product name"
              value={vm.draft.name}
              onChangeText={(text) => vm.updateDraft({ name: text })}
              placeholder="e.g. Gold Whey Isolate"
              maxLength={60}
              error={vm.errors.name}
            />
            <FormField
              label="Brand"
              value={vm.draft.brand}
              onChangeText={(text) => vm.updateDraft({ brand: text })}
              placeholder="e.g. IronCore"
              maxLength={40}
              error={vm.errors.brand}
            />

            <Text style={[typography.label, styles.fieldLabel]}>Category</Text>
            <View style={styles.chips}>
              {CATEGORIES.map((c) => (
                <Chip
                  key={c.id}
                  label={c.label}
                  selected={vm.draft.category === c.id}
                  onPress={() => vm.updateDraft({ category: c.id })}
                />
              ))}
            </View>
            {vm.errors.category ? <Text style={styles.error}>{vm.errors.category}</Text> : null}

            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <FormField
                  label="Price (EGP)"
                  value={vm.draft.price}
                  onChangeText={(text) => vm.updateDraft({ price: text })}
                  placeholder="3150"
                  keyboardType="number-pad"
                  maxLength={6}
                  error={vm.errors.price}
                />
              </View>
              <View style={styles.column}>
                <FormField
                  label="Size"
                  value={vm.draft.sizeLabel}
                  onChangeText={(text) => vm.updateDraft({ sizeLabel: text })}
                  placeholder="2 lb"
                  maxLength={15}
                  error={vm.errors.sizeLabel}
                />
              </View>
            </View>

            <FormField
              label="Description"
              value={vm.draft.description}
              onChangeText={(text) => vm.updateDraft({ description: text })}
              placeholder="What is it and who is it for?"
              multiline
              maxLength={300}
              error={vm.errors.description}
            />
            
            <Text style={[styles.mono, styles.sectionTitle]}># nutrition facts (per serving)</Text>
            <FormField
              label="Serving size"
              value={vm.draft.nutrition.servingSize}
              onChangeText={(text) => vm.updateNutrition({ servingSize: text })}
              placeholder="e.g. 1 scoop (31 g)"
              maxLength={30}
              error={vm.errors.nutrition?.servingSize}
            />
            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <FormField
                  label="Calories (kcal)"
                  value={vm.draft.nutrition.calories}
                  onChangeText={(text) => vm.updateNutrition({ calories: text })}
                  placeholder="120"
                  keyboardType="decimal-pad"
                  maxLength={6}
                  error={vm.errors.nutrition?.calories}
                />
              </View>
              <View style={styles.column}>
                <FormField
                  label="Protein (g)"
                  value={vm.draft.nutrition.protein}
                  onChangeText={(text) => vm.updateNutrition({ protein: text })}
                  placeholder="27"
                  keyboardType="decimal-pad"
                  maxLength={6}
                  error={vm.errors.nutrition?.protein}
                />
              </View>
            </View>
            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <FormField
                  label="Carbs (g)"
                  value={vm.draft.nutrition.carbs}
                  onChangeText={(text) => vm.updateNutrition({ carbs: text })}
                  placeholder="1"
                  keyboardType="decimal-pad"
                  maxLength={6}
                  error={vm.errors.nutrition?.carbs}
                />
              </View>
              <View style={styles.column}>
                <FormField
                  label="Sugar (g)"
                  value={vm.draft.nutrition.sugar}
                  onChangeText={(text) => vm.updateNutrition({ sugar: text })}
                  placeholder="0.5"
                  keyboardType="decimal-pad"
                  maxLength={6}
                  error={vm.errors.nutrition?.sugar}
                />
              </View>
            </View>
            <FormField
              label="Fat (g)"
              value={vm.draft.nutrition.fat}
              onChangeText={(text) => vm.updateNutrition({ fat: text })}
              placeholder="0.5"
              keyboardType="decimal-pad"
              maxLength={6}
              error={vm.errors.nutrition?.fat}
            />

            {vm.actionError ? <Text style={styles.error}>{vm.actionError}</Text> : null}

            <View style={styles.formButtons}>
              <PrimaryButton
                label={vm.saving ? 'Saving…' : vm.isEditing ? 'Save changes' : 'Save product'}
                onPress={vm.saveProduct}
                variant="accent"
                disabled={vm.saving}
              />
            </View>

            {vm.isEditing ? (
              <Pressable
                onPress={vm.deleteEditing}
                disabled={vm.saving}
                accessibilityRole="button"
                style={({ pressed }) => [styles.deleteButton, (pressed || vm.saving) && { opacity: 0.5 }]}
              >
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                <Text style={styles.deleteText}>{vm.confirmDelete ? 'Tap again to delete' : 'Delete product'}</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.consoleBg },
  mono: { fontFamily: fonts.mono, color: colors.ink },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm, gap: spacing.xs },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.display },
  online: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accent, borderWidth: 1, borderColor: colors.accent, paddingHorizontal: 8, paddingVertical: 3 },
  prompt: { fontFamily: fonts.mono, fontSize: 12, color: colors.muted },
  tabs: { flexDirection: 'row', marginTop: spacing.md, borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  tabSelected: { backgroundColor: colors.accent },
  tabText: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.ink },
  tabTextSelected: { color: colors.accentInk },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.md, borderWidth: 1, borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  errorBannerText: { flex: 1, fontFamily: fonts.mono, fontSize: 12, color: colors.ink },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl * 2, gap: spacing.md },
  row: { borderWidth: 1, borderColor: colors.border, borderLeftWidth: 4, backgroundColor: colors.consoleSurface, padding: spacing.md, gap: spacing.sm },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.monoBold, fontSize: 14, color: colors.ink },
  rowMeta: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted },
  pill: { fontFamily: fonts.monoBold, fontSize: 10, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 3, overflow: 'hidden' },
  rowButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  consoleButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 40, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  consoleButtonText: { fontFamily: fonts.mono, fontSize: 12, color: colors.ink },
  dim: { opacity: 0.45 },
  smallLabel: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted, marginTop: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepButton: { width: 40, height: 40, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  stepPlus: { backgroundColor: colors.accent, borderColor: colors.accent },
  stepText: { fontFamily: fonts.monoBold, fontSize: 18, color: colors.ink },
  stockCount: { fontFamily: fonts.monoBold, fontSize: 18, color: colors.ink, minWidth: 44, textAlign: 'center', textDecorationLine: 'underline' },
  stockEdit: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stockInput: { width: 70, height: 40, borderWidth: 2, borderColor: colors.accent, color: colors.ink, fontFamily: fonts.monoBold, fontSize: 16, textAlign: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { flexGrow: 1, flexBasis: '45%', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.consoleSurface, padding: spacing.md, gap: spacing.xs },
  tileLabel: { fontFamily: fonts.mono, fontSize: 10, color: colors.muted },
  tileValue: { fontFamily: fonts.monoBold, fontSize: 24 },
  toolsHeading: { marginTop: spacing.lg },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: colors.surface, borderTopWidth: 2, borderTopColor: colors.accent, padding: spacing.lg, maxHeight: '92%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { fontFamily: fonts.monoBold, fontSize: 18, color: colors.accent },
  sectionTitle: { marginTop: spacing.xxl, fontSize: 13, color: colors.muted },
  fieldLabel: { marginTop: spacing.lg, marginBottom: spacing.sm },
  twoColumns: { flexDirection: 'row', gap: spacing.md },
  column: { flex: 1 },
  error: { fontFamily: fonts.bodyMedium, color: colors.danger, fontSize: 13, marginTop: spacing.xs },
  formButtons: { marginTop: spacing.xl },
  deleteButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, minHeight: 48, marginTop: spacing.md, marginBottom: spacing.lg },
  deleteText: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.danger },
});
