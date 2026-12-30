import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartItem, Product } from '../types/index.ts';

const CART_STORAGE_KEY = 'city_computer_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  totalSavings: number;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addToCart: (product: Product, quantity?: number, openDrawerAfter?: boolean) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  toastMessage: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawerAfter = false) => {
      if (!product.enabled) return;
      if (product.stock <= 0 && !product.allowBackorder) {
        showToast(`${product.name} is currently out of stock.`);
        return;
      }

      setItems((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        const cap = product.allowBackorder ? 10 : Math.min(product.stock, 20);
        if (existing) {
          const nextQty = Math.min(existing.quantity + quantity, cap);
          return prev.map((item) =>
            item.productId === product.id
              ? {
                  ...item,
                  price: product.price,
                  originalPrice: product.originalPrice,
                  maxStock: product.stock,
                  quantity: nextQty,
                }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            sku: product.sku,
            brandName: product.brandName,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.images[0] || '',
            visualKey: product.visualKey,
            quantity: Math.min(Math.max(1, quantity), cap),
            maxStock: product.stock,
            allowBackorder: product.allowBackorder,
          },
        ];
      });

      if (openDrawerAfter) {
        setDrawerOpen(true);
      } else {
        showToast(`Added to cart: ${product.name}`);
      }
    },
    [showToast]
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.productId !== productId);
      }
      return prev.map((item) => {
        if (item.productId !== productId) return item;
        const cap = item.allowBackorder ? 10 : Math.min(Math.max(1, item.maxStock), 20);
        return { ...item, quantity: Math.min(quantity, cap) };
      });
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const { totalCount, subtotal, totalSavings } = useMemo(() => {
    let count = 0;
    let sub = 0;
    let savings = 0;
    for (const item of items) {
      count += item.quantity;
      sub += item.price * item.quantity;
      if (item.originalPrice > item.price) {
        savings += (item.originalPrice - item.price) * item.quantity;
      }
    }
    return { totalCount: count, subtotal: sub, totalSavings: savings };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      totalCount,
      subtotal,
      totalSavings,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      toastMessage,
    }),
    [
      items,
      totalCount,
      subtotal,
      totalSavings,
      drawerOpen,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      toastMessage,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
