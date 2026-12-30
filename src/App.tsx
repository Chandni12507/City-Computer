import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { RouterProvider, useRouter } from './components/RouterContext.tsx';
import { CartProvider, useCart } from './components/CartContext.tsx';
import { StoreHeader } from './components/StoreHeader.tsx';
import { StoreFooter } from './components/StoreFooter.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { ContactPage, PolicyPage } from './pages/ContactPolicyPages.tsx';
import { CustomPcPage } from './pages/CustomPcPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { fetchStorefrontCatalog } from './lib/storeApi.ts';
import {
  DEFAULT_SETTINGS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from './lib/seedData.ts';
import type {
  Brand,
  Category,
  OrderConfirmationSnapshot,
  Product,
  StoreSettings,
} from './types/index.ts';

function ToastNotification() {
  const { toastMessage } = useCart();
  if (!toastMessage) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 bg-obsidian text-white px-5 py-3.5 text-xs font-medium flex items-center gap-2.5 border border-obsidian-rule shadow-xl"
    >
      <CheckCircle2 className="w-4 h-4 text-signal shrink-0" />
      <span>{toastMessage}</span>
    </div>
  );
}

function AppShell() {
  const { pathname, navigate } = useRouter();
  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [brands, setBrands] = useState<Brand[]>(SEED_BRANDS);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [isCatalogSeeded, setIsCatalogSeeded] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderConfirmationSnapshot | null>(null);

  const refreshCatalog = useCallback(async () => {
    const bundle = await fetchStorefrontCatalog();
    setCategories(bundle.categories);
    setBrands(bundle.brands);
    setProducts(bundle.products);
    setSettings(bundle.settings);
    setIsCatalogSeeded(bundle.isFromFirestore);
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Isolated private owner admin dashboard (zero storefront chrome)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <AdminDashboardPage
        categories={categories}
        brands={brands}
        products={products}
        settings={settings}
        isCatalogSeeded={isCatalogSeeded}
        onRefreshCatalog={refreshCatalog}
      />
    );
  }

  let content = (
    <HomePage
      categories={categories}
      brands={brands}
      products={products}
      settings={settings}
    />
  );

  if (pathname === '/shop') {
    content = (
      <ShopPage
        categories={categories}
        brands={brands}
        products={products}
        settings={settings}
      />
    );
  } else if (pathname.startsWith('/category/')) {
    const slug = decodeURIComponent(pathname.slice('/category/'.length).replace(/\/+$/, ''));
    content = (
      <ShopPage
        categories={categories}
        brands={brands}
        products={products}
        settings={settings}
        categorySlug={slug}
      />
    );
  } else if (pathname.startsWith('/product/')) {
    const slug = decodeURIComponent(pathname.slice('/product/'.length).replace(/\/+$/, ''));
    content = (
      <ProductDetailPage slug={slug} products={products} settings={settings} />
    );
  } else if (pathname === '/cart') {
    content = <CartPage settings={settings} />;
  } else if (pathname === '/checkout') {
    content = (
      <CheckoutPage
        settings={settings}
        isCatalogSeeded={isCatalogSeeded}
        onOrderComplete={setLastOrder}
        onRefreshCatalog={refreshCatalog}
      />
    );
  } else if (pathname.startsWith('/order-confirmation/')) {
    const orderNumber = decodeURIComponent(
      pathname.slice('/order-confirmation/'.length).replace(/\/+$/, '')
    );
    content = (
      <OrderConfirmationPage
        orderNumber={orderNumber}
        lastOrder={lastOrder}
        settings={settings}
      />
    );
  } else if (pathname === '/custom-pc') {
    content = <CustomPcPage products={products} settings={settings} />;
  } else if (pathname === '/contact') {
    content = <ContactPage settings={settings} />;
  } else if (pathname.startsWith('/policies/')) {
    const slug = decodeURIComponent(pathname.slice('/policies/'.length).replace(/\/+$/, ''));
    content = <PolicyPage slug={slug} settings={settings} />;
  } else if (pathname !== '/') {
    content = (
      <div className="max-w-xl mx-auto px-4 py-28 text-center">
        <p className="font-mono text-xs text-ink-subtle tabular-nums mb-3">404</p>
        <h1 className="font-display text-3xl font-bold text-ink mb-3">
          Page not found
        </h1>
        <p className="text-sm text-ink-muted mb-8">
          The page you requested does not exist on {settings.storeName}.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="h-11 px-7 bg-obsidian hover:bg-signal text-white text-xs font-semibold tracking-wide transition-colors"
        >
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <StoreHeader settings={settings} />
      <main className="flex-1">{content}</main>
      <StoreFooter settings={settings} categories={categories} />
      <CartDrawer settings={settings} />
      <ToastNotification />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </RouterProvider>
    </ErrorBoundary>
  );
}
