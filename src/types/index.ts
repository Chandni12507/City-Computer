export type ProductCondition = 'New' | 'Refurbished';

export type OrderStatus =
  | 'New'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Dispatch'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';

export const ORDER_STATUSES: OrderStatus[] = [
  'New',
  'Confirmed',
  'Processing',
  'Ready for Dispatch',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const PAYMENT_STATUSES: PaymentStatus[] = ['Pending', 'Paid', 'Refunded'];

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  iconKey?: string;
  sortOrder: number;
  enabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string;
  enabled: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  brandId: string;
  brandName: string;
  price: number;
  originalPrice: number;
  stock: number;
  soldCount: number;
  condition: ProductCondition;
  warranty: string;
  shortSpecs: string;
  description: string;
  images: string[];
  specs: Record<string, string>;
  visualKey?: string;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  enabled: boolean;
  allowBackorder: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  brandName: string;
  price: number;
  originalPrice: number;
  image: string;
  visualKey?: string;
  quantity: number;
  maxStock: number;
  allowBackorder: boolean;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  sku: string;
  brandName: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  notes: string;
  internalNotes: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderStatusHistory {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  note: string;
  updatedBy: string;
  createdAt?: unknown;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  previousStock: number;
  newStock: number;
  delta: number;
  reason: string;
  updatedBy: string;
  createdAt?: unknown;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  ordersCount: number;
  totalValue: number;
  lastOrderAt?: unknown;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  storeEmail: string;
  notificationEmail: string;
  storePhone: string;
  whatsappNumber: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  gstNumber: string;
  currency: string;
  shippingCharge: number;
  freeShippingThreshold: number;
  lowStockThreshold: number;
  heroTitle: string;
  heroSubtitle: string;
  heroPromoLabel: string;
  shippingPolicy: string;
  warrantyPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  updatedAt?: unknown;
}

export interface NotificationDispatchResult {
  orderNumber: string;
  email: { sent: boolean; configured: boolean; provider: string; message: string };
  whatsapp: { sent: boolean; configured: boolean; message: string };
}

export interface OrderConfirmationSnapshot {
  orderId: string;
  orderNumber: string;
  customerName: string;
  city: string;
  state: string;
  pinCode: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAtIso: string;
  notifications?: NotificationDispatchResult;
}
