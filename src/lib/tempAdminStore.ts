import { safeId } from './format.ts';
import type {
  Brand,
  Category,
  InventoryLog,
  Order,
  OrderStatus,
  OrderStatusHistory,
  PaymentStatus,
  Product,
  StoreSettings,
} from '../types/index.ts';

interface TempWorkspaceState {
  active: boolean;
  actor: string;
  categories: Category[];
  brands: Brand[];
  products: Product[];
  settings: StoreSettings | null;
  orders: Order[];
  orderHistory: Record<string, OrderStatusHistory[]>;
  inventoryLogs: InventoryLog[];
}

const state: TempWorkspaceState = {
  active: false,
  actor: 'temp',
  categories: [],
  brands: [],
  products: [],
  settings: null,
  orders: [],
  orderHistory: {},
  inventoryLogs: [],
};

export function activateTempWorkspace(seed: {
  actor: string;
  categories: Category[];
  brands: Brand[];
  products: Product[];
  settings: StoreSettings;
}): void {
  state.active = true;
  state.actor = seed.actor;
  state.categories = seed.categories.map((c) => ({ ...c }));
  state.brands = seed.brands.map((b) => ({ ...b }));
  state.products = seed.products.map((p) => ({ ...p, images: [...p.images], specs: { ...p.specs } }));
  state.settings = { ...seed.settings };
  state.orders = [];
  state.orderHistory = {};
  state.inventoryLogs = [];
}

export function deactivateTempWorkspace(): void {
  state.active = false;
  state.actor = 'temp';
  state.categories = [];
  state.brands = [];
  state.products = [];
  state.settings = null;
  state.orders = [];
  state.orderHistory = {};
  state.inventoryLogs = [];
}

export function isTempWorkspaceActive(): boolean {
  return state.active;
}

export function getTempWorkspaceSnapshot() {
  return {
    categories: state.categories.map((c) => ({ ...c })).sort((a, b) => a.sortOrder - b.sortOrder),
    brands: state.brands.map((b) => ({ ...b })).sort((a, b) => a.sortOrder - b.sortOrder),
    products: state.products.map((p) => ({ ...p, images: [...p.images], specs: { ...p.specs } })),
    settings: state.settings ? { ...state.settings } : null,
    orders: [...state.orders],
    inventoryLogs: [...state.inventoryLogs],
  };
}

export function tempFetchOrderHistory(orderId: string): OrderStatusHistory[] {
  return [...(state.orderHistory[orderId] || [])];
}

export function tempUpdateOrder(
  orderId: string,
  updates: { status: OrderStatus; paymentStatus: PaymentStatus; internalNotes: string },
  historyNote: string
): void {
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return;
  const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
  state.orders[idx] = {
    ...state.orders[idx],
    status: updates.status,
    paymentStatus: updates.paymentStatus,
    internalNotes: updates.internalNotes.slice(0, 1500),
    updatedAt: now,
  };
  const entry: OrderStatusHistory = {
    id: safeId('hist'),
    status: updates.status,
    paymentStatus: updates.paymentStatus,
    note: (historyNote || `Updated to ${updates.status} (${updates.paymentStatus})`).slice(0, 500),
    updatedBy: state.actor,
    createdAt: now,
  };
  state.orderHistory[orderId] = [entry, ...(state.orderHistory[orderId] || [])];
}

export function tempSaveProduct(
  product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): string {
  const id = existingId || safeId('prod');
  const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
  if (existingId) {
    const idx = state.products.findIndex((p) => p.id === existingId);
    if (idx >= 0) {
      state.products[idx] = {
        ...state.products[idx],
        ...product,
        id,
        updatedAt: now,
      };
      return id;
    }
  }
  state.products.unshift({
    ...product,
    id,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

export function tempDeleteProduct(id: string): void {
  state.products = state.products.filter((p) => p.id !== id);
}

export function tempAdjustStock(product: Product, newStock: number, reason: string): void {
  const sanitized = Math.max(0, Math.trunc(newStock));
  const delta = sanitized - product.stock;
  const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
  const idx = state.products.findIndex((p) => p.id === product.id);
  if (idx >= 0) {
    state.products[idx] = { ...state.products[idx], stock: sanitized, updatedAt: now };
  }
  state.inventoryLogs.unshift({
    id: safeId('inv'),
    productId: product.id,
    productName: product.name.slice(0, 140),
    sku: product.sku.slice(0, 50),
    previousStock: Math.trunc(product.stock),
    newStock: sanitized,
    delta,
    reason: (reason || 'Manual stock adjustment').slice(0, 240),
    updatedBy: state.actor,
    createdAt: now,
  });
}

export function tempSaveCategory(
  category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): string {
  const id = existingId || safeId('cat');
  const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
  if (existingId) {
    const idx = state.categories.findIndex((c) => c.id === existingId);
    if (idx >= 0) {
      state.categories[idx] = { ...state.categories[idx], ...category, id, updatedAt: now };
      return id;
    }
  }
  state.categories.push({ ...category, id, createdAt: now, updatedAt: now });
  return id;
}

export function tempDeleteCategory(id: string): void {
  state.categories = state.categories.filter((c) => c.id !== id);
}

export function tempSaveBrand(
  brand: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): string {
  const id = existingId || safeId('br');
  const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };
  if (existingId) {
    const idx = state.brands.findIndex((b) => b.id === existingId);
    if (idx >= 0) {
      state.brands[idx] = { ...state.brands[idx], ...brand, id, updatedAt: now };
      return id;
    }
  }
  state.brands.push({ ...brand, id, createdAt: now, updatedAt: now });
  return id;
}

export function tempDeleteBrand(id: string): void {
  state.brands = state.brands.filter((b) => b.id !== id);
}

export function tempSaveSettings(settings: StoreSettings): void {
  state.settings = { ...settings };
}
