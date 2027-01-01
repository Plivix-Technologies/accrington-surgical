/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeft, ArrowUp, CheckCircle2, ShoppingCart, X, XCircle } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { formatMinorMoney, type DisplayCurrency } from './shared/money.ts';
import type {
  AuthUser,
  BasketItem,
  Category,
  CmsPage,
  Order,
  PaymentProvider,
  Product,
  ProductVariant,
  PublicRuntimeConfig,
  ShippingZone,
} from './shared/types.ts';
import { api } from './lib/api.ts';
import { Header, type AppView } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { CookieBanner } from './components/CookieBanner.tsx';
import { HomeView } from './components/HomeView.tsx';
import { BasketDrawer } from './components/BasketDrawer.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { CompareBarAndModal } from './components/CompareBarAndModal.tsx';
import { CatalogueSkeleton } from './components/LoadingSkeleton.tsx';
import {
  AccountView,
  AdminView,
  CatalogueView,
  CheckoutView,
  ContactEnquiryView,
  FaqView,
  InfoPagesView,
  OrderTrackingView,
  PolicyView,
  ProductDetailView,
  isViewReady,
  preloadView,
} from './lib/lazyViews.tsx';
import { loadStore, type StoreData } from './lib/loadStore.ts';
import { changePage, flyToCart } from './lib/pageTransition.ts';
import { NotFoundView } from './components/NotFoundView.tsx';
import { applyPageSeo, legacyHashToView, pathToView, viewToPath } from './lib/seo.ts';

export function getInitialViewFromUrl(): AppView {
  if (window.location.hash) {
    const legacy = legacyHashToView(window.location.hash);
    if (legacy) return legacy;
  }
  return pathToView(window.location.pathname, window.location.search);
}

function scrollPageTo(top: number) {
  window.scrollTo({ top, left: 0, behavior: 'instant' as ScrollBehavior });
}

type CompletedOrderPayload = {
  order: Order;
  provider: PaymentProvider;
  proformaInstructions?: string;
};

export default function App({ initialStore = null }: { initialStore?: StoreData | null }) {
  const [view, setView] = useState<AppView>(getInitialViewFromUrl);
  const [lastCompletedOrder, setLastCompletedOrder] = useState<CompletedOrderPayload | null>(() => {
    try {
      const saved = window.sessionStorage.getItem('accrington_last_order_v1');
      return saved ? (JSON.parse(saved) as CompletedOrderPayload) : null;
    } catch {
      return null;
    }
  });
  const [runtimeConfig, setRuntimeConfig] = useState<PublicRuntimeConfig | null>(
    initialStore?.config ?? null
  );
  const [categories, setCategories] = useState<Category[]>(initialStore?.catalogue.categories ?? []);
  const [products, setProducts] = useState<Product[]>(initialStore?.catalogue.products ?? []);
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>(initialStore?.catalogue.shippingZones ?? []);
  const [cmsPages, setCmsPages] = useState<CmsPage[]>(initialStore?.catalogue.cmsPages ?? []);
  const [loading, setLoading] = useState(!initialStore);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedCountry, setSelectedCountry] = useState<string>(() => {
    try {
      return window.localStorage.getItem('accrington_country_v1') || 'GB';
    } catch {
      return 'GB';
    }
  });
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>(() => {
    try {
      const saved = window.localStorage.getItem('accrington_currency_v1');
      if (saved === 'GBP' || saved === 'EUR' || saved === 'USD' || saved === 'AUD') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'GBP';
  });
  const [basketOpen, setBasketOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [cartToast, setCartToast] = useState<{ id: number; name: string } | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  // Where to go back to after logging in from a product, the shop or the cart
  const returnAfterLoginRef = useRef<AppView | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  // Only the newest click counts when several land while a page is still loading
  const navigationRef = useRef(0);

  const [basket, setBasket] = useState<BasketItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('accrington_basket_v2');
      return saved ? (JSON.parse(saved) as BasketItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('accrington_wishlist_v1');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [recentlyViewedSlugs, setRecentlyViewedSlugs] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('accrington_recent_v1');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Auth tokens are held strictly in React memory (never persisted to localStorage)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  // Cookie preference state
  const [cookieBannerVisible, setCookieBannerVisible] = useState(() => {
    try {
      return !window.localStorage.getItem('accrington_cookie_pref_v1');
    } catch {
      return true;
    }
  });
  const [analyticsAllowed, setAnalyticsAllowed] = useState(false);

  // Disable browser auto-scroll restoration and canonicalize URL (converts legacy /#about → /about)
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const targetPath = viewToPath(view);
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentUrl !== targetPath) {
      window.history.replaceState({ view, idx: 0 }, '', targetPath);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Waits for the page's code if needed, then swaps pages with a transition. */
  const showView = useCallback(
    async (next: AppView, direction: 'forward' | 'back', scrollTop: number, onStart?: () => void) => {
      const ticket = ++navigationRef.current;
      if (!isViewReady(next.name)) {
        await preloadView(next.name).catch(() => undefined);
        if (ticket !== navigationRef.current) return;
      }
      onStart?.();
      changePage({
        from: viewRef.current,
        to: next,
        direction,
        update: () => {
          setBasketOpen(false);
          setWishlistOpen(false);
          setCompareOpen(false);
          setQuickViewProduct(null);
          setView(next);
        },
        afterUpdate: () => scrollPageTo(scrollTop),
      });
    },
    []
  );

  // Browser Back / Forward: same transition the other way, at the place you left
  const historyIndexRef = useRef<number>(window.history.state?.idx ?? 0);
  useEffect(() => {
    const syncFromUrl = (event: PopStateEvent) => {
      const state = event.state as { view?: AppView; idx?: number; scrollTop?: number } | null;
      const next =
        state?.view ||
        (window.location.hash ? legacyHashToView(window.location.hash) : null) ||
        pathToView(window.location.pathname, window.location.search);
      const index = state?.idx ?? 0;
      const direction = index > historyIndexRef.current ? 'forward' : 'back';
      historyIndexRef.current = index;
      showView(next, direction, state?.scrollTop ?? 0);
    };
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [showView]);

  // Update document title, meta description, canonical, og:* and JSON-LD on every route
  useEffect(() => {
    if (!loading) applyPageSeo(view, { categories, products, cmsPages });
  }, [loading, view, categories, products, cmsPages]);

  const loadStoreData = useCallback(async () => {
    try {
      const { config, catalogue } = await loadStore();
      setRuntimeConfig(config);
      setCategories(catalogue.categories);
      setProducts(catalogue.products);
      setShippingZones(catalogue.shippingZones);
      setCmsPages(catalogue.cmsPages);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load store catalogue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialStore) loadStoreData();
  }, [initialStore, loadStoreData]);

  useEffect(() => {
    try {
      window.localStorage.setItem('accrington_basket_v2', JSON.stringify(basket));
    } catch {
      // ignore storage errors
    }
  }, [basket]);

  useEffect(() => {
    try {
      window.localStorage.setItem('accrington_wishlist_v1', JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem('accrington_recent_v1', JSON.stringify(recentlyViewedSlugs));
    } catch {
      // ignore storage errors
    }
  }, [recentlyViewedSlugs]);

  useEffect(() => {
    try {
      window.localStorage.setItem('accrington_country_v1', selectedCountry);
    } catch {
      // ignore storage errors
    }
  }, [selectedCountry]);

  useEffect(() => {
    try {
      window.localStorage.setItem('accrington_currency_v1', displayCurrency);
    } catch {
      // ignore storage errors
    }
  }, [displayCurrency]);

  useEffect(() => {
    if (!cartToast) return;
    const timer = window.setTimeout(() => setCartToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [cartToast]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 620);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const commitNavigation = useCallback(
    (next: AppView, replace?: boolean) => {
      if (next.name === 'product') {
        setRecentlyViewedSlugs((prev) =>
          [next.slug, ...prev.filter((s) => s !== next.slug)].slice(0, 8)
        );
      }

      showView(next, 'forward', 0, () => {
        const nextPath = viewToPath(next);
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (replace) {
          window.history.replaceState({ view: next, idx: historyIndexRef.current }, '', nextPath);
        } else if (currentUrl !== nextPath) {
          // Remember where this page was scrolled to, for the Back button
          window.history.replaceState(
            { view: viewRef.current, idx: historyIndexRef.current, scrollTop: window.scrollY },
            ''
          );
          historyIndexRef.current += 1;
          window.history.pushState({ view: next, idx: historyIndexRef.current }, '', nextPath);
        }
      });
    },
    [showView]
  );

  const navigate = useCallback(
    (next: AppView, options?: { replace?: boolean }) => {
      // Release focus from the clicked link so the browser never scrolls back to it
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (next.name !== 'account') returnAfterLoginRef.current = null;
      commitNavigation(next, options?.replace);
    },
    [commitNavigation]
  );

  const requireLogin = useCallback(() => {
    navigate({ name: 'account', mode: 'login' });
    returnAfterLoginRef.current = view;
  }, [navigate, view]);

  const handleAddToBasket = (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    mode: 'order' | 'quote',
    openDrawer = true
  ) => {
    const primaryImage =
      product.images.find((i) => i.variantId === variant.id) ||
      product.images.find((i) => i.isPrimary) ||
      product.images[0] ||
      null;

    setBasket((prev) => {
      const idx = prev.findIndex((item) => item.variantId === variant.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          quantity: copy[idx].quantity + quantity,
          mode,
          unitPriceMinor: variant.priceMinor,
          imageUrl: primaryImage?.approvalStatus === 'approved' ? primaryImage.url : copy[idx].imageUrl,
        };
        return copy;
      }
      return [
        ...prev,
        {
          productId: product.id,
          productSlug: product.slug,
          productName: product.name,
          variantId: variant.id,
          variantLabel: variant.label,
          sku: variant.sku,
          quantity,
          mode,
          unitPriceMinor: variant.priceMinor,
          currencyCode: variant.currencyCode,
          assetCode: primaryImage?.assetCode || 'ASSET-PENDING',
          imageUrl: primaryImage?.approvalStatus === 'approved' ? primaryImage.url : null,
        },
      ];
    });
    if (openDrawer) setBasketOpen(true);
  };

  const handleBuyNowProduct = (product: Product) => {
    const variant = product.variants[0];
    if (!variant) return;
    const isOnlineOrder =
      product.onlineSaleEnabled &&
      product.pricingMode === 'fixed_price' &&
      variant.priceMinor !== null;
    handleAddToBasket(product, variant, 1, isOnlineOrder ? 'order' : 'quote', false);
    navigate(
      isOnlineOrder
        ? { name: 'checkout' }
        : { name: 'contact', prefillProduct: `${product.name} (${variant.sku})` }
    );
  };

  const handleBuyNowVariant = (
    product: Product,
    variant: ProductVariant,
    quantity: number,
    mode: 'order' | 'quote'
  ) => {
    handleAddToBasket(product, variant, quantity, mode, false);
    navigate(
      mode === 'order'
        ? { name: 'checkout' }
        : { name: 'contact', prefillProduct: `${product.name} (${variant.sku})` }
    );
  };

  const handleQuickAction = (product: Product) => {
    const variant = product.variants[0];
    if (!variant) return;
    const isOnlineOrder =
      product.onlineSaleEnabled &&
      product.pricingMode === 'fixed_price' &&
      variant.priceMinor !== null;
    handleAddToBasket(product, variant, 1, isOnlineOrder ? 'order' : 'quote');
  };

  const handleAddToCartProduct = (product: Product) => {
    const variant = product.variants[0];
    if (!variant) return;
    const isOnlineOrder =
      product.onlineSaleEnabled &&
      product.pricingMode === 'fixed_price' &&
      variant.priceMinor !== null;
    handleAddToBasket(product, variant, 1, isOnlineOrder ? 'order' : 'quote', false);
    flyToCart(product.slug);
    setCartToast({ id: Date.now(), name: product.name });
  };

  const handleAddAllSavedToBasket = (savedProducts: Product[]) => {
    for (const p of savedProducts) {
      const variant = p.variants[0];
      if (!variant) continue;
      const isOnlineOrder =
        p.onlineSaleEnabled && p.pricingMode === 'fixed_price' && variant.priceMinor !== null;
      handleAddToBasket(p, variant, 1, isOnlineOrder ? 'order' : 'quote', false);
    }
    setBasketOpen(true);
  };

  const handleRequestQuoteForSaved = (savedProducts: Product[]) => {
    const summary = savedProducts.map((p) => `${p.sku} ${p.name}`).join(', ');
    navigate({ name: 'contact', prefillProduct: summary });
  };

  const handleToggleSave = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [productId, ...prev]
    );
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId);
      if (prev.length >= 3) return [...prev.slice(1), productId];
      return [...prev, productId];
    });
  };

  const handleUpdateQty = (variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setBasket((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setBasket((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(5000, quantity) } : i))
    );
  };

  const handleRemoveFromBasket = (variantId: string) => {
    setBasket((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  const handleSaveCookiePref = (allowAnalytics: boolean) => {
    setAnalyticsAllowed(allowAnalytics);
    setCookieBannerVisible(false);
    try {
      window.localStorage.setItem(
        'accrington_cookie_pref_v1',
        JSON.stringify({ essential: true, analytics: allowAnalytics, savedAt: new Date().toISOString() })
      );
    } catch {
      // ignore storage errors
    }
  };

  const basketCount = basket.reduce((acc, item) => acc + item.quantity, 0);
  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));
  const compareProducts = products.filter((p) => compareIds.includes(p.id));

  const activeProduct =
    view.name === 'product' ? products.find((p) => p.slug === view.slug) || null : null;
  const activePolicy =
    view.name === 'policy' ? cmsPages.find((p) => p.slug === view.slug) || null : null;

  const viewTransitionKey =
    view.name === 'product'
      ? `product:${view.slug}`
      : view.name === 'policy'
        ? `policy:${view.slug}`
        : view.name === 'catalogue'
          ? 'catalogue'
          : view.name;

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#F3F6FA] text-[#0A1E33]">
      <Header
        currentView={view}
        products={products}
        displayCurrency={displayCurrency}
        onChangeCurrency={setDisplayCurrency}
        onNavigate={navigate}
        basketCount={basketCount}
        wishlistCount={wishlistProducts.length}
        onOpenBasket={() => setBasketOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        authUser={authUser}
      />

      <main className="flex-1 pt-[112px] lg:pt-[116px]">
        <div key={viewTransitionKey}>
        <Suspense fallback={<CatalogueSkeleton />}>
        {loading && view.name !== 'home' ? (
          <CatalogueSkeleton />
        ) : loadError ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <p className="font-display text-lg font-semibold text-[#0B4C8C]">
              Unable to load catalogue
            </p>
            <p className="text-sm text-[#4A5B70]">{loadError}</p>
            <button
              type="button"
              onClick={loadStoreData}
              className="px-4 py-2 rounded-md bg-[#0B4C8C] text-white text-sm font-medium"
            >
              Retry
            </button>
          </div>
        ) : view.name === 'about' ||
          view.name === 'services' ||
          view.name === 'quality' ||
          view.name === 'news' ||
          view.name === 'payment-options' ||
          view.name === 'credit-account' ? (
          <InfoPagesView page={view.name} onNavigate={navigate} />
        ) : view.name === 'home' ? (
          <HomeView
            categories={categories}
            products={products}
            displayCurrency={displayCurrency}
            isAuthenticated={Boolean(authUser)}
            onRequireAuth={requireLogin}
            wishlistIds={wishlistIds}
            onNavigate={navigate}
            onAddToCart={handleAddToCartProduct}
            onBuyNow={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
          />
        ) : view.name === 'catalogue' ? (
          <CatalogueView
            categories={categories}
            products={products}
            shippingZones={shippingZones}
            initialCategory={view.category}
            initialSearch={view.search}
            selectedCountry={selectedCountry}
            displayCurrency={displayCurrency}
            isAuthenticated={Boolean(authUser)}
            onRequireAuth={requireLogin}
            wishlistIds={wishlistIds}
            onChangeCountry={setSelectedCountry}
            onOpenCategory={(category, search) => navigate({ name: 'catalogue', category, search })}
            onSelectProduct={(slug) => navigate({ name: 'product', slug })}
            onAddToCart={handleAddToCartProduct}
            onBuyNow={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
          />
        ) : view.name === 'product' && activeProduct ? (
          <ProductDetailView
            product={activeProduct}
            allProducts={products}
            recentlyViewedSlugs={recentlyViewedSlugs}
            shippingZones={shippingZones}
            selectedCountry={selectedCountry}
            displayCurrency={displayCurrency}
            isAuthenticated={Boolean(authUser)}
            onRequireAuth={requireLogin}
            wishlistIds={wishlistIds}
            isSaved={wishlistIds.includes(activeProduct.id)}
            isCompared={compareIds.includes(activeProduct.id)}
            onChangeCountry={setSelectedCountry}
            onOpenCategory={() => navigate({ name: 'catalogue', category: activeProduct.categorySlug })}
            onOpenShop={() => navigate({ name: 'catalogue' })}
            onSelectProduct={(slug) => navigate({ name: 'product', slug })}
            onAddToBasket={handleAddToBasket}
            onAddToCart={handleAddToCartProduct}
            onBuyNowVariant={handleBuyNowVariant}
            onBuyNowProduct={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
            onToggleCompare={handleToggleCompare}
            onRequestQuote={(productName) => navigate({ name: 'contact', prefillProduct: productName })}
          />
        ) : view.name === 'not-found' || view.name === 'product' ? (
          <NotFoundView onNavigate={navigate} />
        ) : view.name === 'track-order' ? (
          <OrderTrackingView onContactSupport={() => navigate({ name: 'contact' })} />
        ) : view.name === 'checkout' ? (
          <CheckoutView
            items={basket}
            shippingZones={shippingZones}
            selectedCountry={selectedCountry}
            onChangeCountry={setSelectedCountry}
            authUser={authUser}
            authToken={authToken}
            onClearOrderItems={() =>
              setBasket((prev) => prev.filter((i) => i.mode === 'quote' || i.unitPriceMinor === null))
            }
            onOrderComplete={(result) => {
              try {
                window.sessionStorage.setItem('accrington_last_order_v1', JSON.stringify(result));
              } catch {
                // ignore storage errors
              }
              // Turn the current /checkout history entry into /, then push /order-confirmed on top.
              window.history.replaceState({ view: { name: 'home' }, idx: historyIndexRef.current }, '', '/');
              historyIndexRef.current += 1;
              window.history.pushState(
                { view: { name: 'order-confirmed' }, idx: historyIndexRef.current, orderNumber: result.order.orderNumber },
                '',
                '/order-confirmed'
              );
              flushSync(() => {
                setLastCompletedOrder(result);
                setBasketOpen(false);
                setWishlistOpen(false);
                setCompareOpen(false);
                setQuickViewProduct(null);
                setView({ name: 'order-confirmed' });
              });
              scrollPageTo(0);
            }}
            onConvertToQuote={() => navigate({ name: 'contact' })}
            onGoCatalogue={() => navigate({ name: 'catalogue' })}
          />
        ) : view.name === 'order-confirmed' && lastCompletedOrder ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-5">
            <button
              type="button"
              onClick={() => navigate({ name: 'home' }, { replace: true })}
              className="editorial-link inline-flex items-center gap-1.5 text-sm font-medium text-[#485E75] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Website
            </button>
            <div className="bg-white border border-[#D4DEEA] rounded-3xl p-7 sm:p-10 space-y-6 shadow-xs">
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="w-7 h-7 text-[#15803D] shrink-0 mt-1" />
                <div>
                  <p className="text-xs font-semibold text-[#15803D]">
                    Order Registered
                  </p>
                  <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#0A1E33] leading-[1.15]">
                    Order {lastCompletedOrder.order.orderNumber} —{' '}
                    <span className="text-[#0A6AB8]">
                      {lastCompletedOrder.order.status.replace(/_/g, ' ')}
                    </span>
                  </h1>
                  <p className="mt-2.5 text-sm text-[#485E75] leading-relaxed">
                    {lastCompletedOrder.proformaInstructions ||
                      'Your order has been created and validated on our server. Final payment verification and fulfilment updates will be sent to your email.'}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E2E8F0] pt-5 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#475569]">Destination</span>
                  <span className="font-medium text-[#0A1E33]">
                    {lastCompletedOrder.order.destinationCountry}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Subtotal</span>
                  <span className="font-mono text-[#0A1E33] tabular-nums">
                    {formatMinorMoney(
                      lastCompletedOrder.order.subtotalMinor,
                      lastCompletedOrder.order.currencyCode
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Delivery</span>
                  <span className="font-mono text-[#0A1E33] tabular-nums">
                    {formatMinorMoney(
                      lastCompletedOrder.order.shippingMinor,
                      lastCompletedOrder.order.currencyCode
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569]">Estimated VAT / Tax</span>
                  <span className="font-mono text-[#0A1E33] tabular-nums">
                    {formatMinorMoney(
                      lastCompletedOrder.order.taxMinor,
                      lastCompletedOrder.order.currencyCode
                    )}
                  </span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-[#CBD5E1] text-base font-bold text-[#0A1E33]">
                  <span>Total ({lastCompletedOrder.order.currencyCode})</span>
                  <span className="font-mono tabular-nums">
                    {formatMinorMoney(
                      lastCompletedOrder.order.totalMinor,
                      lastCompletedOrder.order.currencyCode
                    )}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'home' }, { replace: true })}
                  className="btn-curtain px-6 py-2.5 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold transition-all cursor-pointer"
                >
                  Back to Home
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'catalogue' }, { replace: true })}
                  className="btn-outline-curtain px-6 py-2.5 rounded-md border border-[#0B4C8C]/35 bg-white text-sm font-semibold text-[#0B4C8C] transition-all cursor-pointer"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'track-order' })}
                  className="px-6 py-2.5 rounded-full border border-[#D4DEEA] bg-white text-sm font-medium text-[#0A1E33] hover:border-[#0A6AB8] transition-colors cursor-pointer"
                >
                  Track This Order
                </button>
              </div>
            </div>
          </div>
        ) : view.name === 'checkout-result' ? (
          <div className="max-w-2xl mx-auto px-4 py-16">
            <div className="bg-white border border-[#D4DEEA] rounded-3xl p-8 sm:p-10 text-center space-y-5 shadow-xs">
              {view.status === 'success' ? (
                <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
              ) : (
                <XCircle className="w-10 h-10 text-[#B91C1C] mx-auto" />
              )}
              <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0A1E33] leading-tight">
                {view.status === 'success'
                  ? `Payment Returned — ${view.orderNumber || 'Order Received'}`
                  : 'Payment Cancelled or Incomplete'}
              </h1>
              <p className="text-sm text-[#485E75] leading-relaxed">
                {view.status === 'success'
                  ? 'Final payment status is confirmed server-side via signed payment provider webhooks. Track your dispatch status at any time using your order reference and email.'
                  : 'No payment was captured. Any reserved stock will be released automatically. You may return to checkout or submit a quotation enquiry.'}
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'track-order' })}
                  className="btn-curtain px-6 py-2.5 rounded-md bg-[#0B4C8C] text-white text-sm font-semibold transition-all cursor-pointer"
                >
                  Track Order Status
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'home' })}
                  className="btn-outline-curtain px-6 py-2.5 rounded-md border border-[#0B4C8C]/35 bg-white text-sm font-semibold text-[#0B4C8C] transition-all cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            </div>
          </div>
        ) : view.name === 'contact' ? (
          <ContactEnquiryView
            prefillProduct={view.prefillProduct}
            quoteItems={basket.filter((i) => i.mode === 'quote' || i.unitPriceMinor === null)}
            shippingZones={shippingZones}
            authUser={authUser}
            authToken={authToken}
            onClearQuoteItems={() =>
              setBasket((prev) => prev.filter((i) => i.mode === 'order' && i.unitPriceMinor !== null))
            }
          />
        ) : view.name === 'faq' ? (
          <FaqView onContact={() => navigate({ name: 'contact' })} />
        ) : view.name === 'policy' ? (
          <PolicyView
            page={activePolicy}
            shippingZones={shippingZones}
            onNavigatePolicy={(slug) => navigate({ name: 'policy', slug })}
          />
        ) : view.name === 'account' ? (
          <AccountView
            runtimeConfig={runtimeConfig}
            authUser={authUser}
            authToken={authToken}
            initialMode={view.mode}
            onAuthSuccess={(user, token) => {
              setAuthUser(user);
              setAuthToken(token);
              const back = returnAfterLoginRef.current;
              if (back) navigate(back, { replace: true });
            }}
            onLogout={() => {
              setAuthUser(null);
              setAuthToken(null);
            }}
            onOpenAdmin={() => navigate({ name: 'admin' })}
          />
        ) : view.name === 'admin' ? (
          <AdminView
            runtimeConfig={runtimeConfig}
            authUser={authUser}
            authToken={authToken}
            onAuthSuccess={(user, token) => {
              setAuthUser(user);
              setAuthToken(token);
              loadStoreData();
            }}
            onStoreChanged={loadStoreData}
          />
        ) : (
          <HomeView
            categories={categories}
            products={products}
            displayCurrency={displayCurrency}
            isAuthenticated={Boolean(authUser)}
            onRequireAuth={requireLogin}
            wishlistIds={wishlistIds}
            onNavigate={navigate}
            onAddToCart={handleAddToCartProduct}
            onBuyNow={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
          />
        )}
        </Suspense>
        </div>
      </main>

      <Footer
        onNavigate={navigate}
        onOpenCookieSettings={() => setCookieBannerVisible(true)}
      />

      <BasketDrawer
        open={basketOpen}
        items={basket}
        displayCurrency={displayCurrency}
        isAuthenticated={Boolean(authUser)}
        onRequireAuth={requireLogin}
        onClose={() => setBasketOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveFromBasket}
        onProceedCheckout={() => {
          setBasketOpen(false);
          navigate({ name: 'checkout' });
        }}
        onProceedQuote={() => {
          setBasketOpen(false);
          navigate({ name: 'contact' });
        }}
      />

      <WishlistDrawer
        open={wishlistOpen}
        products={wishlistProducts}
        displayCurrency={displayCurrency}
        isAuthenticated={Boolean(authUser)}
        onRequireAuth={requireLogin}
        onClose={() => setWishlistOpen(false)}
        onRemove={(productId) => setWishlistIds((prev) => prev.filter((id) => id !== productId))}
        onSelectProduct={(slug) => navigate({ name: 'product', slug })}
        onAddProductToBasket={handleQuickAction}
        onAddAllToBasket={handleAddAllSavedToBasket}
        onRequestQuoteForSaved={handleRequestQuoteForSaved}
      />

      <QuickViewModal
        product={quickViewProduct}
        displayCurrency={displayCurrency}
        isAuthenticated={Boolean(authUser)}
        onRequireAuth={requireLogin}
        isSaved={quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false}
        onClose={() => setQuickViewProduct(null)}
        onAddToBasket={handleAddToBasket}
        onBuyNowVariant={handleBuyNowVariant}
        onToggleSave={handleToggleSave}
        onOpenFullPage={(slug) => navigate({ name: 'product', slug })}
      />

      <CompareBarAndModal
        products={compareProducts}
        modalOpen={compareOpen}
        displayCurrency={displayCurrency}
        isAuthenticated={Boolean(authUser)}
        onRequireAuth={requireLogin}
        onOpenModal={() => setCompareOpen(true)}
        onCloseModal={() => setCompareOpen(false)}
        onRemove={(productId) => setCompareIds((prev) => prev.filter((id) => id !== productId))}
        onClearAll={() => {
          setCompareIds([]);
          setCompareOpen(false);
        }}
        onSelectProduct={(slug) => navigate({ name: 'product', slug })}
        onQuickAction={handleQuickAction}
      />

      <CookieBanner
        visible={cookieBannerVisible}
        analyticsAllowed={analyticsAllowed}
        onSave={handleSaveCookiePref}
        onViewPolicy={() => {
          setCookieBannerVisible(false);
          navigate({ name: 'policy', slug: 'cookies' });
        }}
      />
      <AnimatePresence>
        {showScrollTop && view.name !== 'checkout' && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.9 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            className="fixed left-4 sm:left-5 bottom-5 z-30 h-10 w-10 max-lg:hidden rounded-md bg-[#073566] hover:bg-[#0B4C8C] text-white inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {cartToast && (
          <motion.div
            key={cartToast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed right-4 sm:right-5 z-50 flex items-center gap-3 rounded-2xl bg-[#073566] text-white shadow-[0_24px_50px_-18px_rgba(7,27,48,0.65)] px-4 py-3 max-w-[calc(100vw-2rem)] sm:max-w-sm ${
              compareProducts.length > 0 ? 'bottom-20' : 'bottom-5'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-[#15803D]/25 border border-[#4ADE80]/30 flex items-center justify-center shrink-0">
              <ShoppingCart className="w-4 h-4 text-[#4ADE80]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">Added to cart</p>
              <p className="text-[11px] text-[#CBE7FF] truncate">{cartToast.name}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCartToast(null);
                setBasketOpen(true);
              }}
              className="shrink-0 px-3 py-1.5 rounded-md bg-white hover:bg-[#DCEBFA] text-xs font-semibold text-[#073566] transition-colors cursor-pointer"
            >
              View Cart
            </button>
            <button
              type="button"
              onClick={() => setCartToast(null)}
              aria-label="Dismiss notification"
              className="shrink-0 p-1 text-white/60 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
