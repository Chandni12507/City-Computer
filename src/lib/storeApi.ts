import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  auth,
  OperationType,
  handleFirestoreError,
  authFetch,
} from './firebase.ts';
import {
  DEFAULT_SETTINGS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from './seedData.ts';
import { generateOrderNumber, safeId } from './format.ts';
import {
  getTempWorkspaceSnapshot,
  isTempWorkspaceActive,
  tempAdjustStock,
  tempDeleteBrand,
  tempDeleteCategory,
  tempDeleteProduct,
  tempFetchOrderHistory,
  tempSaveBrand,
  tempSaveCategory,
  tempSaveProduct,
  tempSaveSettings,
  tempUpdateOrder,
} from './tempAdminStore.ts';
import type {
  Brand,
  CartItem,
  Category,
  CustomerRecord,
  InventoryLog,
  NotificationDispatchResult,
  Order,
  OrderConfirmationSnapshot,
  OrderItemSnapshot,
  OrderStatus,
  OrderStatusHistory,
  PaymentStatus,
  Product,
  StoreSettings,
} from '../types/index.ts';

export interface CatalogBundle {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  settings: StoreSettings;
  isFromFirestore: boolean;
}

export async function fetchStorefrontCatalog(): Promise<CatalogBundle> {
  try {
    const [catSnap, brandSnap, prodSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(60))),
      getDocs(query(collection(db, 'brands'), orderBy('sortOrder', 'asc'), limit(60))),
      getDocs(query(collection(db, 'products'), limit(200))),
      getDoc(doc(db, 'settings', 'store')),
    ]);

    const categories: Category[] = catSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Category, 'id'>),
    }));
    const brands: Brand[] = brandSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Brand, 'id'>),
    }));
    const products: Product[] = prodSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Product, 'id'>),
    }));

    const hasRemoteCatalog = categories.length > 0 || products.length > 0;
    const settings: StoreSettings = settingsSnap.exists()
      ? { ...DEFAULT_SETTINGS, ...(settingsSnap.data() as Partial<StoreSettings>) }
      : DEFAULT_SETTINGS;

    return {
      categories: hasRemoteCatalog ? categories : SEED_CATEGORIES,
      brands: hasRemoteCatalog && brands.length > 0 ? brands : SEED_BRANDS,
      products: hasRemoteCatalog ? products : SEED_PRODUCTS,
      settings,
      isFromFirestore: hasRemoteCatalog,
    };
  } catch (error) {
    console.warn('Loading starter catalog view:', error);
    return {
      categories: SEED_CATEGORIES,
      brands: SEED_BRANDS,
      products: SEED_PRODUCTS,
      settings: DEFAULT_SETTINGS,
      isFromFirestore: false,
    };
  }
}

export interface CheckoutCustomerInput {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  notes: string;
}

export async function placeStoreOrder(
  customer: CheckoutCustomerInput,
  cartItems: CartItem[],
  settings: StoreSettings,
  isCatalogSeeded: boolean
): Promise<OrderConfirmationSnapshot> {
  if (cartItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const orderId = safeId('ord');
  const orderNumber = generateOrderNumber();

  // If the owner hasn't loaded the starter catalog into Firestore yet,
  // validate against the starter catalog and save the order directly.
  let authoritativeItems: OrderItemSnapshot[] = [];
  let subtotal = 0;
  let totalDiscount = 0;

  if (isCatalogSeeded) {
    try {
      await runTransaction(db, async (tx) => {
        // 1. Read all products first (Firestore transaction requirement)
        const reads = await Promise.all(
          cartItems.map((ci) => tx.get(doc(db, 'products', ci.productId)))
        );

        authoritativeItems = [];
        subtotal = 0;
        totalDiscount = 0;

        reads.forEach((snap, idx) => {
          const ci = cartItems[idx];
          if (!snap.exists()) {
            throw new Error(`Product "${ci.name}" is no longer available.`);
          }
          const prod = snap.data() as Product;
          if (!prod.enabled) {
            throw new Error(`Product "${prod.name}" is currently unavailable.`);
          }
          if (prod.stock < ci.quantity && !prod.allowBackorder) {
            throw new Error(
              prod.stock === 0
                ? `"${prod.name}" is out of stock.`
                : `Only ${prod.stock} unit(s) left for "${prod.name}".`
            );
          }

          const lineTotal = prod.price * ci.quantity;
          subtotal += lineTotal;
          if (prod.originalPrice > prod.price) {
            totalDiscount += (prod.originalPrice - prod.price) * ci.quantity;
          }

          authoritativeItems.push({
            productId: snap.id,
            name: prod.name,
            sku: prod.sku,
            brandName: prod.brandName,
            price: prod.price,
            quantity: ci.quantity,
            lineTotal,
          });
        });

        const shippingFee =
          subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingCharge;
        const total = subtotal + shippingFee;

        // 2. Write order document
        const orderRef = doc(db, 'orders', orderId);
        tx.set(orderRef, {
          orderNumber,
          customerName: customer.customerName.trim(),
          customerPhone: customer.customerPhone.trim(),
          customerEmail: customer.customerEmail.trim(),
          address: customer.address.trim(),
          city: customer.city.trim(),
          state: customer.state.trim(),
          pinCode: customer.pinCode.trim(),
          notes: customer.notes.trim(),
          internalNotes: '',
          items: authoritativeItems,
          subtotal,
          discount: totalDiscount,
          shippingFee,
          total,
          status: 'New' as OrderStatus,
          paymentStatus: 'Pending' as PaymentStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 3. Write immutable order item snapshots & atomically decrement stock
        reads.forEach((snap, idx) => {
          const ci = cartItems[idx];
          const prod = snap.data() as Product;
          const itemSnap = authoritativeItems[idx];

          tx.set(doc(db, 'orders', orderId, 'items', safeId('item')), itemSnap);

          if (prod.stock >= ci.quantity && ci.quantity > 0) {
            tx.update(doc(db, 'products', snap.id), {
              stock: prod.stock - ci.quantity,
              soldCount: (prod.soldCount || 0) + ci.quantity,
              updatedAt: serverTimestamp(),
            });
          }
        });
      });
    } catch (error) {
      if (error instanceof Error && (
        error.message.includes('out of stock') ||
        error.message.includes('no longer available') ||
        error.message.includes('Only ') ||
        error.message.includes('currently unavailable')
      )) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
    }
  } else {
    // Starter catalog mode: validate items against bundled defaults and store order
    for (const ci of cartItems) {
      const seedProd = SEED_PRODUCTS.find((p) => p.id === ci.productId);
      if (!seedProd) {
        throw new Error(`Product "${ci.name}" is unavailable.`);
      }
      if (seedProd.stock < ci.quantity && !seedProd.allowBackorder) {
        throw new Error(`Only ${seedProd.stock} unit(s) available for "${seedProd.name}".`);
      }
      const lineTotal = seedProd.price * ci.quantity;
      subtotal += lineTotal;
      if (seedProd.originalPrice > seedProd.price) {
        totalDiscount += (seedProd.originalPrice - seedProd.price) * ci.quantity;
      }
      authoritativeItems.push({
        productId: seedProd.id,
        name: seedProd.name,
        sku: seedProd.sku,
        brandName: seedProd.brandName,
        price: seedProd.price,
        quantity: ci.quantity,
        lineTotal,
      });
    }

    const shippingFee =
      subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingCharge;
    const total = subtotal + shippingFee;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), {
        orderNumber,
        customerName: customer.customerName.trim(),
        customerPhone: customer.customerPhone.trim(),
        customerEmail: customer.customerEmail.trim(),
        address: customer.address.trim(),
        city: customer.city.trim(),
        state: customer.state.trim(),
        pinCode: customer.pinCode.trim(),
        notes: customer.notes.trim(),
        internalNotes: '',
        items: authoritativeItems,
        subtotal,
        discount: totalDiscount,
        shippingFee,
        total,
        status: 'New' as OrderStatus,
        paymentStatus: 'Pending' as PaymentStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      authoritativeItems.forEach((itemSnap) => {
        batch.set(doc(db, 'orders', orderId, 'items', safeId('item')), itemSnap);
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
    }
  }

  const shippingFee =
    subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingCharge;
  const total = subtotal + shippingFee;

  // Dispatch server-side email & WhatsApp notifications (reports real config status)
  let notifications: NotificationDispatchResult | undefined;
  try {
    const resp = await fetch('/api/notifications/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber,
        orderId,
        customerName: customer.customerName.trim(),
        customerPhone: customer.customerPhone.trim(),
        customerEmail: customer.customerEmail.trim(),
        address: customer.address.trim(),
        city: customer.city.trim(),
        state: customer.state.trim(),
        pinCode: customer.pinCode.trim(),
        notes: customer.notes.trim(),
        subtotal,
        shippingFee,
        total,
        items: authoritativeItems.map((i) => ({
          name: i.name,
          sku: i.sku,
          quantity: i.quantity,
          price: i.price,
          lineTotal: i.lineTotal,
        })),
      }),
    });
    if (resp.ok) {
      notifications = (await resp.json()) as NotificationDispatchResult;
    }
  } catch (err) {
    console.warn('Notification dispatch call failed:', err);
  }

  const confirmation: OrderConfirmationSnapshot = {
    orderId,
    orderNumber,
    customerName: customer.customerName.trim(),
    city: customer.city.trim(),
    state: customer.state.trim(),
    pinCode: customer.pinCode.trim(),
    items: authoritativeItems,
    subtotal,
    shippingFee,
    total,
    status: 'New',
    paymentStatus: 'Pending',
    createdAtIso: new Date().toISOString(),
    notifications,
  };

  try {
    localStorage.setItem(
      `city_computer_order_${orderNumber}`,
      JSON.stringify(confirmation)
    );
  } catch {
    // ignore storage errors
  }

  return confirmation;
}

// ==========================================
// ADMIN-ONLY API FUNCTIONS
// ==========================================

export async function adminFetchOrders(): Promise<Order[]> {
  if (isTempWorkspaceActive()) {
    return getTempWorkspaceSnapshot().orders;
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function adminFetchOrderHistory(orderId: string): Promise<OrderStatusHistory[]> {
  if (isTempWorkspaceActive()) {
    return tempFetchOrderHistory(orderId);
  }
  try {
    const snap = await getDocs(
      query(
        collection(db, 'orders', orderId, 'history'),
        orderBy('createdAt', 'desc'),
        limit(50)
      )
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OrderStatusHistory, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `orders/${orderId}/history`);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  updates: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    internalNotes: string;
  },
  historyNote: string
): Promise<void> {
  if (isTempWorkspaceActive()) {
    tempUpdateOrder(orderId, updates, historyNote);
    return;
  }
  const actor = auth.currentUser?.email || 'owner';
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      internalNotes: updates.internalNotes.slice(0, 1500),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'orders', orderId, 'history', safeId('hist')), {
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      note: (historyNote || `Updated to ${updates.status} (${updates.paymentStatus})`).slice(0, 500),
      updatedBy: actor,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function adminSeedStarterCatalog(): Promise<void> {
  try {
    const batch = writeBatch(db);
    SEED_CATEGORIES.forEach((cat) => {
      batch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        iconKey: cat.iconKey || 'package',
        sortOrder: cat.sortOrder,
        enabled: cat.enabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    SEED_BRANDS.forEach((brand) => {
      batch.set(doc(db, 'brands', brand.id), {
        name: brand.name,
        slug: brand.slug,
        description: brand.description || '',
        enabled: brand.enabled,
        sortOrder: brand.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    SEED_PRODUCTS.forEach((prod) => {
      batch.set(doc(db, 'products', prod.id), {
        name: prod.name,
        slug: prod.slug,
        sku: prod.sku,
        categoryId: prod.categoryId,
        categoryName: prod.categoryName,
        categorySlug: prod.categorySlug,
        brandId: prod.brandId,
        brandName: prod.brandName,
        price: prod.price,
        originalPrice: prod.originalPrice,
        stock: Math.trunc(prod.stock),
        soldCount: Math.trunc(prod.soldCount),
        condition: prod.condition,
        warranty: prod.warranty,
        shortSpecs: prod.shortSpecs,
        description: prod.description,
        images: prod.images,
        specs: prod.specs,
        visualKey: prod.visualKey || 'hardware',
        featured: prod.featured,
        bestSeller: prod.bestSeller,
        newArrival: prod.newArrival,
        enabled: prod.enabled,
        allowBackorder: prod.allowBackorder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.set(doc(db, 'settings', 'store'), {
      ...DEFAULT_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'catalog_seed');
  }
}

export async function adminSaveProduct(
  product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  if (isTempWorkspaceActive()) {
    return tempSaveProduct(product, existingId);
  }
  const id = existingId || safeId('prod');
  const payload = {
    name: product.name.trim().slice(0, 140),
    slug: product.slug.trim().slice(0, 160),
    sku: product.sku.trim().slice(0, 50),
    categoryId: product.categoryId,
    categoryName: product.categoryName.slice(0, 80),
    categorySlug: product.categorySlug.slice(0, 90),
    brandId: product.brandId,
    brandName: product.brandName.slice(0, 60),
    price: Number(product.price),
    originalPrice: Number(product.originalPrice),
    stock: Math.max(0, Math.trunc(Number(product.stock))),
    soldCount: Math.max(0, Math.trunc(Number(product.soldCount || 0))),
    condition: product.condition,
    warranty: product.warranty.slice(0, 120),
    shortSpecs: product.shortSpecs.slice(0, 180),
    description: product.description.slice(0, 4000),
    images: product.images.filter(Boolean).slice(0, 8),
    specs: product.specs,
    visualKey: product.visualKey || 'hardware',
    featured: Boolean(product.featured),
    bestSeller: Boolean(product.bestSeller),
    newArrival: Boolean(product.newArrival),
    enabled: Boolean(product.enabled),
    allowBackorder: Boolean(product.allowBackorder),
    updatedAt: serverTimestamp(),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'products', existingId), payload);
    } else {
      await setDoc(doc(db, 'products', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `products/${id}`);
  }
}

export async function adminDeleteProduct(id: string): Promise<void> {
  if (isTempWorkspaceActive()) {
    tempDeleteProduct(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
  }
}

export async function adminAdjustStock(
  product: Product,
  newStock: number,
  reason: string
): Promise<void> {
  if (isTempWorkspaceActive()) {
    tempAdjustStock(product, newStock, reason);
    return;
  }
  const sanitized = Math.max(0, Math.trunc(newStock));
  const delta = sanitized - product.stock;
  const actor = auth.currentUser?.email || 'owner';
  try {
    await updateDoc(doc(db, 'products', product.id), {
      stock: sanitized,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'inventoryLogs', safeId('inv')), {
      productId: product.id,
      productName: product.name.slice(0, 140),
      sku: product.sku.slice(0, 50),
      previousStock: Math.trunc(product.stock),
      newStock: sanitized,
      delta,
      reason: (reason || 'Manual stock adjustment').slice(0, 240),
      updatedBy: actor,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
  }
}

export async function adminFetchInventoryLogs(): Promise<InventoryLog[]> {
  if (isTempWorkspaceActive()) {
    return getTempWorkspaceSnapshot().inventoryLogs;
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'inventoryLogs'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<InventoryLog, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inventoryLogs');
  }
}

export async function adminSaveCategory(
  category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  if (isTempWorkspaceActive()) {
    return tempSaveCategory(category, existingId);
  }
  const id = existingId || safeId('cat');
  const payload = {
    name: category.name.trim().slice(0, 80),
    slug: category.slug.trim().slice(0, 90),
    description: category.description.trim().slice(0, 400),
    imageUrl: category.imageUrl?.trim() || '',
    iconKey: category.iconKey || 'package',
    sortOrder: Number(category.sortOrder || 0),
    enabled: Boolean(category.enabled),
    updatedAt: serverTimestamp(),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'categories', existingId), payload);
    } else {
      await setDoc(doc(db, 'categories', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `categories/${id}`);
  }
}

export async function adminDeleteCategory(id: string): Promise<void> {
  if (isTempWorkspaceActive()) {
    tempDeleteCategory(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function adminSaveBrand(
  brand: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  if (isTempWorkspaceActive()) {
    return tempSaveBrand(brand, existingId);
  }
  const id = existingId || safeId('br');
  const payload = {
    name: brand.name.trim().slice(0, 60),
    slug: brand.slug.trim().slice(0, 70),
    description: (brand.description || '').trim().slice(0, 300),
    enabled: Boolean(brand.enabled),
    sortOrder: Number(brand.sortOrder || 0),
    updatedAt: serverTimestamp(),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'brands', existingId), payload);
    } else {
      await setDoc(doc(db, 'brands', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, `brands/${id}`);
  }
}

export async function adminDeleteBrand(id: string): Promise<void> {
  if (isTempWorkspaceActive()) {
    tempDeleteBrand(id);
    return;
  }
  try {
    await deleteDoc(doc(db, 'brands', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `brands/${id}`);
  }
}

export async function adminSaveSettings(settings: StoreSettings): Promise<void> {
  if (isTempWorkspaceActive()) {
    tempSaveSettings(settings);
    return;
  }
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      storeName: settings.storeName.slice(0, 100),
      tagline: settings.tagline.slice(0, 180),
      storeEmail: settings.storeEmail.slice(0, 160),
      notificationEmail: settings.notificationEmail.slice(0, 160),
      storePhone: settings.storePhone.slice(0, 30),
      whatsappNumber: settings.whatsappNumber.slice(0, 30),
      address: settings.address.slice(0, 300),
      city: settings.city.slice(0, 80),
      state: settings.state.slice(0, 80),
      pinCode: settings.pinCode.slice(0, 10),
      gstNumber: settings.gstNumber.slice(0, 30),
      currency: settings.currency.slice(0, 8),
      shippingCharge: Math.max(0, Number(settings.shippingCharge)),
      freeShippingThreshold: Math.max(0, Number(settings.freeShippingThreshold)),
      lowStockThreshold: Math.max(0, Math.trunc(Number(settings.lowStockThreshold))),
      heroTitle: settings.heroTitle.slice(0, 120),
      heroSubtitle: settings.heroSubtitle.slice(0, 300),
      heroPromoLabel: settings.heroPromoLabel.slice(0, 100),
      shippingPolicy: settings.shippingPolicy.slice(0, 2500),
      warrantyPolicy: settings.warrantyPolicy.slice(0, 2500),
      returnPolicy: settings.returnPolicy.slice(0, 2500),
      privacyPolicy: settings.privacyPolicy.slice(0, 2500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/store');
  }
}

export function deriveCustomersFromOrders(orders: Order[]): CustomerRecord[] {
  const map = new Map<string, CustomerRecord>();
  for (const ord of orders) {
    const key = (ord.customerPhone || ord.customerEmail).replace(/\s+/g, '').toLowerCase();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        id: key,
        name: ord.customerName,
        phone: ord.customerPhone,
        email: ord.customerEmail,
        city: ord.city,
        state: ord.state,
        ordersCount: 1,
        totalValue: ord.status === 'Cancelled' ? 0 : ord.total,
        lastOrderAt: ord.createdAt,
      });
    } else {
      existing.ordersCount += 1;
      if (ord.status !== 'Cancelled') {
        existing.totalValue += ord.total;
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.totalValue - a.totalValue);
}

export interface IntegrationStatus {
  email: { configured: boolean; provider: string; recipientConfigured: boolean };
  whatsapp: { configured: boolean; templateConfigured: boolean; apiVersion: string };
  cloudinary: { configured: boolean };
}

export async function adminFetchIntegrationStatus(
  sessionToken: string
): Promise<IntegrationStatus | null> {
  try {
    const resp = await authFetch('/api/notifications/status', {
      headers: { 'X-Admin-Session': sessionToken },
    });
    if (!resp.ok) return null;
    return (await resp.json()) as IntegrationStatus;
  } catch {
    return null;
  }
}

export interface PasscodeStatus {
  envConfigured: boolean;
  isClaimed: boolean;
  needsSetup: boolean;
  unlocked: boolean;
}

export async function adminFetchPasscodeStatus(
  sessionToken?: string
): Promise<PasscodeStatus> {
  const resp = await authFetch('/api/admin/passcode-status', {
    headers: sessionToken ? { 'X-Admin-Session': sessionToken } : undefined,
  });
  if (!resp.ok) {
    throw new Error('Unauthorized admin session.');
  }
  return (await resp.json()) as PasscodeStatus;
}

export async function adminSetupPasscode(passcode: string): Promise<string> {
  const resp = await authFetch('/api/admin/passcode-setup', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
  const data = (await resp.json()) as { sessionToken?: string; error?: string };
  if (!resp.ok || !data.sessionToken) {
    throw new Error(data.error || 'Could not set owner passcode.');
  }
  return data.sessionToken;
}

export async function adminVerifyPasscode(passcode: string): Promise<string> {
  const resp = await authFetch('/api/admin/passcode-verify', {
    method: 'POST',
    body: JSON.stringify({ passcode }),
  });
  const data = (await resp.json()) as { sessionToken?: string; error?: string };
  if (!resp.ok || !data.sessionToken) {
    throw new Error(data.error || 'Incorrect owner passcode.');
  }
  return data.sessionToken;
}

export async function adminLockSession(sessionToken: string): Promise<void> {
  try {
    await authFetch('/api/admin/passcode-lock', {
      method: 'POST',
      headers: { 'X-Admin-Session': sessionToken },
    });
  } catch {
    // ignore lock errors
  }
}

export type TempRole = 'temp-owner' | 'temp-staff';

export interface TempStatus {
  configured: boolean;
  needsSetup: boolean;
  count: number;
}

export interface TempSessionInfo {
  accountId: string;
  username: string;
  displayName: string;
  role: TempRole;
  exp: number;
}

export interface TempAccountSummary {
  id: string;
  username: string;
  displayName: string;
  role: TempRole;
  source: 'env' | 'temporary';
  createdAt: number;
  expiresAt: number | null;
}

export async function fetchTempStatus(): Promise<TempStatus> {
  const resp = await fetch('/api/admin/temp-status');
  if (!resp.ok) {
    throw new Error('Could not check temporary login status.');
  }
  return (await resp.json()) as TempStatus;
}

export async function setupFirstTempAccount(input: {
  username: string;
  displayName?: string;
  password: string;
  expiryHours: number;
}): Promise<{ tempSessionToken: string; session: TempSessionInfo }> {
  const resp = await fetch('/api/admin/temp-setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = (await resp.json()) as {
    tempSessionToken?: string;
    session?: TempSessionInfo;
    error?: string;
  };
  if (!resp.ok || !data.tempSessionToken || !data.session) {
    throw new Error(data.error || 'Could not create temporary login.');
  }
  return { tempSessionToken: data.tempSessionToken, session: data.session };
}

export async function loginWithTempAccount(input: {
  username: string;
  password: string;
}): Promise<{ tempSessionToken: string; session: TempSessionInfo }> {
  const resp = await fetch('/api/admin/temp-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = (await resp.json()) as {
    tempSessionToken?: string;
    session?: TempSessionInfo;
    error?: string;
  };
  if (!resp.ok || !data.tempSessionToken || !data.session) {
    throw new Error(data.error || 'Invalid temporary username or password.');
  }
  return { tempSessionToken: data.tempSessionToken, session: data.session };
}

export async function logoutTempAccount(tempSessionToken: string): Promise<void> {
  try {
    await fetch('/api/admin/temp-logout', {
      method: 'POST',
      headers: { 'X-Temp-Session': tempSessionToken },
    });
  } catch {
    // ignore logout errors
  }
}

async function tempManagerFetch(
  url: string,
  authCtx: { sessionToken?: string | null; tempSessionToken?: string | null },
  init: RequestInit = {}
): Promise<Response> {
  if (authCtx.tempSessionToken) {
    const headers = new Headers(init.headers);
    headers.set('X-Temp-Session', authCtx.tempSessionToken);
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...init, headers });
  }
  const headers = new Headers(init.headers);
  if (authCtx.sessionToken) {
    headers.set('X-Admin-Session', authCtx.sessionToken);
  }
  return authFetch(url, { ...init, headers });
}

export async function fetchTempAccounts(authCtx: {
  sessionToken?: string | null;
  tempSessionToken?: string | null;
}): Promise<TempAccountSummary[]> {
  const resp = await tempManagerFetch('/api/admin/temp-accounts', authCtx);
  if (!resp.ok) {
    throw new Error('Could not load temporary logins.');
  }
  const data = (await resp.json()) as { accounts?: TempAccountSummary[] };
  return data.accounts || [];
}

export async function createTempAccount(
  authCtx: { sessionToken?: string | null; tempSessionToken?: string | null },
  input: {
    username: string;
    displayName?: string;
    password: string;
    role: TempRole;
    expiryHours: number;
  }
): Promise<TempAccountSummary> {
  const resp = await tempManagerFetch('/api/admin/temp-accounts', authCtx, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  const data = (await resp.json()) as { account?: TempAccountSummary; error?: string };
  if (!resp.ok || !data.account) {
    throw new Error(data.error || 'Could not create temporary login.');
  }
  return data.account;
}

export async function deleteTempAccount(
  authCtx: { sessionToken?: string | null; tempSessionToken?: string | null },
  id: string
): Promise<void> {
  const resp = await tempManagerFetch(`/api/admin/temp-accounts/${encodeURIComponent(id)}`, authCtx, {
    method: 'DELETE',
  });
  const data = (await resp.json()) as { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || 'Could not remove temporary login.');
  }
}
