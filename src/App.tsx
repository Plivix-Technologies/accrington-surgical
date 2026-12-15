/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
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
import { CatalogueView } from './components/CatalogueView.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { BasketDrawer } from './components/BasketDrawer.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { ContactEnquiryView } from './components/ContactEnquiryView.tsx';
import { FaqView } from './components/FaqView.tsx';
import { PolicyView } from './components/PolicyView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { AdminView } from './components/AdminView.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { CompareBarAndModal } from './components/CompareBarAndModal.tsx';
import { OrderTrackingView } from './components/OrderTrackingView.tsx';

function viewToHash(view: AppView): string {
  switch (view.name) {
    case 'home':
      return '#home';
    case 'catalogue': {
      const qs = new URLSearchParams();
      if (view.category) qs.set('category', view.category);
      if (view.search) qs.set('q', view.search);
      const q = qs.toString();
      return q ? `#catalogue?${q}` : '#catalogue';
    }
    case 'product':
      return `#product/${encodeURIComponent(view.slug)}`;
    case 'checkout':
      return '#checkout';
    case 'order-confirmed':
      return '#order-confirmed';
    case 'checkout-result': {
      const qs = new URLSearchParams();
      if (view.status) qs.set('status', view.status);
      if (view.orderNumber) qs.set('order', view.orderNumber);
      const q = qs.toString();
      return q ? `#checkout-result?${q}` : '#checkout-result';
    }
    case 'track-order':
      return '#track-order';
    case 'contact':
      return view.prefillProduct
        ? `#contact?product=${encodeURIComponent(view.prefillProduct)}`
        : '#contact';
    case 'faq':
      return '#faq';
    case 'policy':
      return `#policy/${encodeURIComponent(view.slug)}`;
    case 'account':
      return '#account';
    case 'admin':
      return '#admin';
  }
}

function hashToView(rawHash: string): AppView {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned || cleaned === 'home') return { name: 'home' };

  const [routePart, queryPart] = cleaned.split('?');
  const params = new URLSearchParams(queryPart || '');

  if (routePart === 'catalogue') {
    return {
      name: 'catalogue',
      category: params.get('category') || undefined,
      search: params.get('q') || undefined,
    };
  }
  if (routePart.startsWith('product/')) {
    const slug = decodeURIComponent(routePart.slice('product/'.length));
    return slug ? { name: 'product', slug } : { name: 'catalogue' };
  }
  if (routePart === 'checkout') return { name: 'checkout' };
  if (routePart === 'order-confirmed') return { name: 'order-confirmed' };
  if (routePart === 'checkout-result') {
    return {
      name: 'checkout-result',
      status: params.get('status') || undefined,
      orderNumber: params.get('order') || undefined,
    };
  }
  if (routePart === 'track-order') return { name: 'track-order' };
  if (routePart === 'contact') {
    return {
      name: 'contact',
      prefillProduct: params.get('product') || undefined,
    };
  }
  if (routePart === 'faq') return { name: 'faq' };
  if (routePart.startsWith('policy/')) {
    const slug = decodeURIComponent(routePart.slice('policy/'.length));
    return slug ? { name: 'policy', slug } : { name: 'home' };
  }
  if (routePart === 'account') return { name: 'account' };
  if (routePart === 'admin') return { name: 'admin' };

  return { name: 'home' };
}

function getInitialViewFromUrl(): AppView {
  const params = new URLSearchParams(window.location.search);
  const queryView = params.get('view');
  if (queryView === 'checkout-result') {
    return {
      name: 'checkout-result',
      status: params.get('status') || undefined,
      orderNumber: params.get('order') || undefined,
    };
  }
  if (window.location.hash) {
    return hashToView(window.location.hash);
  }
  return { name: 'home' };
}

function buildHashUrl(hash: string): string {
  const normalized = hash.startsWith('#') ? hash : `#${hash}`;
  return `${window.location.pathname}${window.location.search}${normalized}`;
}

function snapPageToTop(anchorEl?: HTMLElement | null) {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  if (document.scrollingElement) {
    document.scrollingElement.scrollTop = 0;
  }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  if (anchorEl) {
    anchorEl.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
  }
}

type CompletedOrderPayload = {
  order: Order;
  provider: PaymentProvider;
  proformaInstructions?: string;
};

export default function App() {
  const topAnchorRef = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<AppView>(getInitialViewFromUrl);
  const [lastCompletedOrder, setLastCompletedOrder] = useState<CompletedOrderPayload | null>(() => {
    try {
      const saved = window.sessionStorage.getItem('accrington_last_order_v1');
      return saved ? (JSON.parse(saved) as CompletedOrderPayload) : null;
    } catch {
      return null;
    }
  });
  const [runtimeConfig, setRuntimeConfig] = useState<PublicRuntimeConfig | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>([]);
  const [cmsPages, setCmsPages] = useState<CmsPage[]>([]);
  const [loading, setLoading] = useState(true);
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

  // Disable browser auto-scroll restoration and ensure valid initial hash entry in history
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const initialHash = viewToHash(view);
    if (window.location.hash !== initialHash) {
      window.history.replaceState({ view }, '', buildHashUrl(initialHash));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync browser Back / Forward buttons cleanly within the storefront (never exits to blank screen)
  useEffect(() => {
    const syncFromUrl = (event?: PopStateEvent | HashChangeEvent) => {
      const stateView =
        event && 'state' in event && event.state && typeof event.state === 'object' && 'view' in event.state
          ? (event.state.view as AppView)
          : null;
      const next = stateView || hashToView(window.location.hash);
      flushSync(() => {
        setBasketOpen(false);
        setWishlistOpen(false);
        setCompareOpen(false);
        setQuickViewProduct(null);
        setView(next);
      });
      snapPageToTop(topAnchorRef.current);
    };
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  // Snap immediately to top (y=0) synchronously before paint on every view transition
  useLayoutEffect(() => {
    snapPageToTop(topAnchorRef.current);
  }, [view]);

  const loadStoreData = useCallback(async () => {
    try {
      const [cfg, catData] = await Promise.all([api.getPublicConfig(), api.getCatalogue()]);
      setRuntimeConfig(cfg);
      setCategories(catData.categories);
      setProducts(catData.products);
      setShippingZones(catData.shippingZones);
      setCmsPages(catData.cmsPages);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load store catalogue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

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

  const navigate = useCallback((next: AppView, options?: { replace?: boolean }) => {
    // Release focus from the clicked button before switching views so the browser never pulls scroll back down
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    if (next.name === 'product') {
      setRecentlyViewedSlugs((prev) =>
        [next.slug, ...prev.filter((s) => s !== next.slug)].slice(0, 8)
      );
    }

    const nextHash = viewToHash(next);
    const nextUrl = buildHashUrl(nextHash);
    if (options?.replace) {
      window.history.replaceState({ view: next }, '', nextUrl);
    } else if (window.location.hash !== nextHash) {
      window.history.pushState({ view: next }, '', nextUrl);
    }

    // Commit the new view DOM synchronously before the next paint, then snap to top=0 immediately
    flushSync(() => {
      setBasketOpen(false);
      setWishlistOpen(false);
      setCompareOpen(false);
      setQuickViewProduct(null);
      setView(next);
    });
    snapPageToTop(topAnchorRef.current);
  }, []);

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

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#182433]">
      <div ref={topAnchorRef} aria-hidden="true" className="h-0 w-0" />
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

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
            <p className="text-sm text-[#556478]">Loading Accrington Surgical catalogue...</p>
          </div>
        ) : loadError ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <p className="font-display text-lg font-semibold text-[#0B2A52]">
              Unable to load catalogue
            </p>
            <p className="text-sm text-[#4A5B70]">{loadError}</p>
            <button
              type="button"
              onClick={loadStoreData}
              className="px-4 py-2 rounded-md bg-[#0E3B75] text-white text-sm font-medium"
            >
              Retry
            </button>
          </div>
        ) : view.name === 'home' ? (
          <HomeView
            categories={categories}
            products={products}
            shippingZones={shippingZones}
            displayCurrency={displayCurrency}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            recentlyViewedSlugs={recentlyViewedSlugs}
            onNavigate={navigate}
            onBuyNow={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
            onToggleCompare={handleToggleCompare}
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
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            onChangeCountry={setSelectedCountry}
            onChangeCurrency={setDisplayCurrency}
            onSelectProduct={(slug) => navigate({ name: 'product', slug })}
            onBuyNow={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
            onToggleCompare={handleToggleCompare}
          />
        ) : view.name === 'product' && activeProduct ? (
          <ProductDetailView
            product={activeProduct}
            allProducts={products}
            recentlyViewedSlugs={recentlyViewedSlugs}
            shippingZones={shippingZones}
            selectedCountry={selectedCountry}
            displayCurrency={displayCurrency}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            isSaved={wishlistIds.includes(activeProduct.id)}
            isCompared={compareIds.includes(activeProduct.id)}
            onChangeCountry={setSelectedCountry}
            onBack={() => navigate({ name: 'catalogue' })}
            onSelectProduct={(slug) => navigate({ name: 'product', slug })}
            onAddToBasket={handleAddToBasket}
            onBuyNowVariant={handleBuyNowVariant}
            onBuyNowProduct={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
            onToggleCompare={handleToggleCompare}
            onRequestQuote={(productName) => navigate({ name: 'contact', prefillProduct: productName })}
          />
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
              // Turn the current #checkout history entry into #home, then push #order-confirmed on top.
              // That guarantees pressing browser/mobile Back ALWAYS lands directly on the live website (#home)!
              window.history.replaceState({ view: { name: 'home' } }, '', buildHashUrl('#home'));
              window.history.pushState(
                { view: { name: 'order-confirmed' }, orderNumber: result.order.orderNumber },
                '',
                buildHashUrl('#order-confirmed')
              );
              flushSync(() => {
                setLastCompletedOrder(result);
                setBasketOpen(false);
                setWishlistOpen(false);
                setCompareOpen(false);
                setQuickViewProduct(null);
                setView({ name: 'order-confirmed' });
              });
              snapPageToTop(topAnchorRef.current);
            }}
            onConvertToQuote={() => navigate({ name: 'contact' })}
            onGoCatalogue={() => navigate({ name: 'catalogue' })}
          />
        ) : view.name === 'order-confirmed' && lastCompletedOrder ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-5">
            <button
              type="button"
              onClick={() => navigate({ name: 'home' }, { replace: true })}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0E3B75] hover:text-[#0B2A52]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Website
            </button>
            <div className="bg-white border border-[#C3E4D2] rounded-xl p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-[#0E5132] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0E5132]">
                    Order Registered
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2A52]">
                    Order {lastCompletedOrder.order.orderNumber} —{' '}
                    {lastCompletedOrder.order.status.replace(/_/g, ' ')}
                  </h1>
                  <p className="mt-2 text-sm text-[#3D4E63] leading-relaxed">
                    {lastCompletedOrder.proformaInstructions ||
                      'Your order has been created and validated on our server. Final payment verification and fulfilment updates will be sent to your email.'}
                  </p>
                </div>
              </div>

              <div className="border-t border-[#E6ECF4] pt-5 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#4A5B70]">Destination</span>
                  <span className="font-medium text-[#0B2A52]">
                    {lastCompletedOrder.order.destinationCountry}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A5B70]">Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {formatMinorMoney(
                      lastCompletedOrder.order.subtotalMinor,
                      lastCompletedOrder.order.currencyCode
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A5B70]">Delivery</span>
                  <span className="font-mono tabular-nums">
                    {formatMinorMoney(
                      lastCompletedOrder.order.shippingMinor,
                      lastCompletedOrder.order.currencyCode
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4A5B70]">Estimated VAT / Tax</span>
                  <span className="font-mono tabular-nums">
                    {formatMinorMoney(
                      lastCompletedOrder.order.taxMinor,
                      lastCompletedOrder.order.currencyCode
                    )}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E6ECF4] text-base font-semibold text-[#0B2A52]">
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
                  className="px-5 py-2.5 rounded-md bg-[#0E3B75] text-white text-sm font-semibold hover:bg-[#0B2A52]"
                >
                  Back to Home
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'catalogue' }, { replace: true })}
                  className="px-5 py-2.5 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0B2A52] hover:bg-[#F3F6FA]"
                >
                  Continue Shopping
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'track-order' })}
                  className="px-5 py-2.5 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0E3B75] hover:bg-[#F3F6FA]"
                >
                  Track This Order
                </button>
              </div>
            </div>
          </div>
        ) : view.name === 'checkout-result' ? (
          <div className="max-w-2xl mx-auto px-4 py-16">
            <div className="bg-white border border-[#DCE4EF] rounded-xl p-8 text-center space-y-4">
              {view.status === 'success' ? (
                <CheckCircle2 className="w-10 h-10 text-[#0E5132] mx-auto" />
              ) : (
                <XCircle className="w-10 h-10 text-[#991B1B] mx-auto" />
              )}
              <h1 className="font-display text-2xl font-bold text-[#0B2A52]">
                {view.status === 'success'
                  ? `Payment Returned — ${view.orderNumber || 'Order Received'}`
                  : 'Payment Cancelled or Incomplete'}
              </h1>
              <p className="text-sm text-[#4A5B70] leading-relaxed">
                {view.status === 'success'
                  ? 'Final payment status is confirmed server-side via signed payment provider webhooks. Track your dispatch status at any time using your order reference and email.'
                  : 'No payment was captured. Any reserved stock will be released automatically. You may return to checkout or submit a quotation enquiry.'}
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'track-order' })}
                  className="px-5 py-2.5 rounded-md bg-[#0E3B75] text-white text-sm font-medium hover:bg-[#0B2A52]"
                >
                  Track Order Status
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'home' })}
                  className="px-5 py-2.5 rounded-md border border-[#C6D3E3] text-sm font-medium text-[#0B2A52]"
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
            onAuthSuccess={(user, token) => {
              setAuthUser(user);
              setAuthToken(token);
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
            shippingZones={shippingZones}
            displayCurrency={displayCurrency}
            wishlistIds={wishlistIds}
            compareIds={compareIds}
            recentlyViewedSlugs={recentlyViewedSlugs}
            onNavigate={navigate}
            onBuyNow={handleBuyNowProduct}
            onToggleSave={handleToggleSave}
            onQuickView={setQuickViewProduct}
            onToggleCompare={handleToggleCompare}
          />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onOpenCookieSettings={() => setCookieBannerVisible(true)}
      />

      <BasketDrawer
        open={basketOpen}
        items={basket}
        displayCurrency={displayCurrency}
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
    </div>
  );
}
