import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { loadCatalog, isPriceConfigured } from '../data/catalog';
import {
  applyInventoryOverridesToProducts,
  readLocalOverridesCache,
  saveLocalOverridesCache,
  type InventoryOverride,
} from '../lib/sheetsSync';
import {
  fetchLiveProductsFromSupabase,
  isSupabaseConfigured,
  productRowToInventoryOverride,
} from '../lib/supabase';
import type {
  BagItem,
  BrowseFilter,
  Category,
  Product,
  ProductVariant,
  StoreSettings,
  StorefrontSelections,
} from '../types/store';

export type EnquiryType = 'gifts' | 'printing' | 'wholesale';
export type AppRoute = string;

interface StoreContextValue {
  route: AppRoute;
  activeCategorySlug: string | null;
  activeProductSlug: string | null;
  searchQuery: string;
  navigate: (path: string) => void;
  openProduct: (product: Product) => void;
  openSearch: (query: string) => void;

  settings: StoreSettings | null;
  categories: Category[];
  products: Product[];
  rawProducts: Product[];
  inventoryOverrides: Record<string, InventoryOverride>;
  applyInventoryOverrides: (overrides: Record<string, InventoryOverride>) => void;
  refreshLiveCatalog: () => Promise<number>;
  liveCatalogSource: 'supabase' | 'local';
  selections: StorefrontSelections | null;
  loading: boolean;
  error: string | null;

  bag: BagItem[];
  bagCount: number;
  bagConfiguredSubtotal: number;
  bagQuoteItemCount: number;
  addToBag: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  updateBagQty: (productId: number, variantId: number, quantity: number) => void;
  removeFromBag: (productId: number, variantId: number) => void;
  clearBag: () => void;

  wishlistIds: number[];
  toggleWishlist: (productId: number) => void;
  isWishlisted: (productId: number) => boolean;

  isBagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  isCategoriesOpen: boolean;
  setCategoriesOpen: (open: boolean) => void;
  isAccountOpen: boolean;
  setAccountOpen: (open: boolean) => void;
  activeProduct: Product | null;
  setActiveProduct: (product: Product | null) => void;
  browseFilter: BrowseFilter | null;
  openBrowse: (filter: BrowseFilter) => void;
  closeBrowse: () => void;
  enquiryType: EnquiryType | null;
  setEnquiryType: (type: EnquiryType | null) => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const BAG_STORAGE_KEY = 'adhya_store_bag_v1';
const WISHLIST_STORAGE_KEY = 'adhya_store_wishlist_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

interface StoredBagEntry {
  productId: number;
  variantId: number;
  quantity: number;
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') return '/';
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (
    path === '/categories' ||
    path === '/search' ||
    path === '/wishlist' ||
    path === '/owner' ||
    path.startsWith('/categories/') ||
    path.startsWith('/products/')
  ) {
    return path;
  }
  return '/';
}

function readSearchQuery(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('q') || '';
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => readCurrentRoute());
  const [searchQuery, setSearchQuery] = useState<string>(() => readSearchQuery());
  const activeCategorySlug = useMemo(() => {
    if (route.startsWith('/categories/')) {
      return decodeURIComponent(route.slice('/categories/'.length)).split('/')[0] || null;
    }
    return null;
  }, [route]);
  const activeProductSlug = useMemo(() => {
    if (route.startsWith('/products/')) {
      return decodeURIComponent(route.slice('/products/'.length)).split('/')[0] || null;
    }
    return null;
  }, [route]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [baseProducts, setBaseProducts] = useState<Product[]>([]);
  const [inventoryOverrides, setInventoryOverrides] = useState<
    Record<string, InventoryOverride>
  >(() => readLocalOverridesCache());
  const products = useMemo(
    () => applyInventoryOverridesToProducts(baseProducts, inventoryOverrides),
    [baseProducts, inventoryOverrides]
  );
  const [selections, setSelections] = useState<StorefrontSelections | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [liveCatalogSource, setLiveCatalogSource] = useState<'supabase' | 'local'>('local');

  const applyInventoryOverrides = useCallback(
    (nextOverrides: Record<string, InventoryOverride>) => {
      setInventoryOverrides(nextOverrides);
      saveLocalOverridesCache(nextOverrides);
    },
    []
  );

  const refreshLiveCatalog = useCallback(async (): Promise<number> => {
    if (!isSupabaseConfigured) return 0;
    const rows = await fetchLiveProductsFromSupabase();
    if (rows.length === 0) return 0;
    const liveOverrides: Record<string, InventoryOverride> = {};
    for (const row of rows) {
      if (!row?.sku) continue;
      liveOverrides[row.sku] = productRowToInventoryOverride(row);
    }
    setInventoryOverrides((prev) => {
      const merged = { ...prev, ...liveOverrides };
      saveLocalOverridesCache(merged);
      return merged;
    });
    setLiveCatalogSource('supabase');
    return rows.length;
  }, []);

  const [bag, setBag] = useState<BagItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>(() =>
    readLocalJson<number[]>(WISHLIST_STORAGE_KEY, [])
  );

  const [isBagOpen, setBagOpen] = useState(false);
  const [isCategoriesOpen, setCategoriesOpen] = useState(false);
  const [isAccountOpen, setAccountOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [browseFilter, setBrowseFilter] = useState<BrowseFilter | null>(null);
  const [enquiryType, setEnquiryType] = useState<EnquiryType | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const navigate = useCallback((path: string) => {
    const normalized = path.replace(/\/+$/, '') || '/';
    if (window.location.pathname + window.location.search !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setRoute(normalized);
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    const target = trimmed
      ? `/search?q=${encodeURIComponent(trimmed)}`
      : '/search';
    if (window.location.pathname + window.location.search !== target) {
      window.history.pushState({}, '', target);
    }
    setRoute('/search');
    setSearchQuery(trimmed);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openProduct = useCallback(
    (product: Product) => {
      navigate(`/products/${encodeURIComponent(product.slug)}`);
    },
    [navigate]
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(readCurrentRoute());
      setSearchQuery(readSearchQuery());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    let active = true;
    loadCatalog()
      .then((catalog) => {
        if (!active) return;
        setSettings(catalog.settings);
        setCategories(catalog.categories);
        setBaseProducts(catalog.products);
        setSelections(catalog.selections);

        const initialOverrides = readLocalOverridesCache();
        const hydratedCatalogProducts = applyInventoryOverridesToProducts(
          catalog.products,
          initialOverrides
        );

        const storedBag = readLocalJson<StoredBagEntry[]>(BAG_STORAGE_KEY, []);
        if (storedBag.length > 0) {
          const map = new Map(hydratedCatalogProducts.map((p) => [p.id, p]));
          const hydrated: BagItem[] = [];
          for (const entry of storedBag) {
            const product = map.get(entry.productId);
            if (!product) continue;
            const variant =
              product.variants.find((v) => v.id === entry.variantId) ||
              product.variants[0];
            if (!variant) continue;
            hydrated.push({
              product,
              variant,
              quantity: Math.max(1, entry.quantity),
            });
          }
          setBag(hydrated);
        }
        setLoading(false);

        // Hydrate live prices, stock & uploaded images from Supabase in the background.
        // If offline or unreachable, keep the bundled 404-item catalogue silently.
        if (isSupabaseConfigured) {
          refreshLiveCatalog().catch(() => {
            // Silent fallback to local/cached catalogue when offline or unreachable.
          });
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load store catalogue');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshLiveCatalog]);

  useEffect(() => {
    if (loading) return;
    try {
      const compact: StoredBagEntry[] = bag.map((item) => ({
        productId: item.product.id,
        variantId: item.variant.id,
        quantity: item.quantity,
      }));
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore storage quota errors
    }
  }, [bag, loading]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlistIds]);

  // Keep items currently inside the bag synced with live price/stock overrides.
  useEffect(() => {
    if (products.length === 0) return;
    const byId = new Map(products.map((p) => [p.id, p]));
    setBag((prev) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((item) => {
        const updatedProduct = byId.get(item.product.id);
        if (!updatedProduct) return item;
        const updatedVariant =
          updatedProduct.variants.find((v) => v.id === item.variant.id) ||
          updatedProduct.variants[0];
        if (!updatedVariant) return item;
        if (
          updatedProduct !== item.product ||
          updatedVariant !== item.variant
        ) {
          changed = true;
          return {
            ...item,
            product: updatedProduct,
            variant: updatedVariant,
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, [products]);

  const addToBag = useCallback(
    (product: Product, quantity = 1, variant?: ProductVariant) => {
      const chosenVariant = variant || product.variants[0];
      if (!chosenVariant) return;
      setBag((prev) => {
        const idx = prev.findIndex(
          (item) =>
            item.product.id === product.id &&
            item.variant.id === chosenVariant.id
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: next[idx].quantity + quantity,
          };
          return next;
        }
        return [...prev, { product, variant: chosenVariant, quantity }];
      });
      const label = isPriceConfigured(product)
        ? `Added "${product.name}" to bag`
        : `Added "${product.name}" for price quote`;
      showToast(label);
    },
    [showToast]
  );

  const updateBagQty = useCallback(
    (productId: number, variantId: number, quantity: number) => {
      if (quantity <= 0) {
        setBag((prev) =>
          prev.filter(
            (item) =>
              !(item.product.id === productId && item.variant.id === variantId)
          )
        );
        return;
      }
      setBag((prev) =>
        prev.map((item) =>
          item.product.id === productId && item.variant.id === variantId
            ? { ...item, quantity }
            : item
        )
      );
    },
    []
  );

  const removeFromBag = useCallback((productId: number, variantId: number) => {
    setBag((prev) =>
      prev.filter(
        (item) =>
          !(item.product.id === productId && item.variant.id === variantId)
      )
    );
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: number) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Removed from saved items' : 'Saved to your list');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (productId: number) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const openBrowse = useCallback((filter: BrowseFilter) => {
    setBrowseFilter(filter);
  }, []);

  const closeBrowse = useCallback(() => {
    setBrowseFilter(null);
  }, []);

  const { bagCount, bagConfiguredSubtotal, bagQuoteItemCount } = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    let quoteItems = 0;
    for (const item of bag) {
      count += item.quantity;
      if (isPriceConfigured(item.product)) {
        subtotal += item.variant.selling_price * item.quantity;
      } else {
        quoteItems += item.quantity;
      }
    }
    return {
      bagCount: count,
      bagConfiguredSubtotal: subtotal,
      bagQuoteItemCount: quoteItems,
    };
  }, [bag]);

  const value = useMemo<StoreContextValue>(
    () => ({
      route,
      activeCategorySlug,
      activeProductSlug,
      searchQuery,
      navigate,
      openProduct,
      openSearch,
      settings,
      categories,
      products,
      rawProducts: baseProducts,
      inventoryOverrides,
      applyInventoryOverrides,
      refreshLiveCatalog,
      liveCatalogSource,
      selections,
      loading,
      error,
      bag,
      bagCount,
      bagConfiguredSubtotal,
      bagQuoteItemCount,
      addToBag,
      updateBagQty,
      removeFromBag,
      clearBag,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      isBagOpen,
      setBagOpen,
      isCategoriesOpen,
      setCategoriesOpen,
      isAccountOpen,
      setAccountOpen,
      activeProduct,
      setActiveProduct,
      browseFilter,
      openBrowse,
      closeBrowse,
      enquiryType,
      setEnquiryType,
      toastMessage,
      showToast,
    }),
    [
      route,
      activeCategorySlug,
      activeProductSlug,
      searchQuery,
      navigate,
      openProduct,
      openSearch,
      settings,
      categories,
      products,
      baseProducts,
      inventoryOverrides,
      applyInventoryOverrides,
      refreshLiveCatalog,
      liveCatalogSource,
      selections,
      loading,
      error,
      bag,
      bagCount,
      bagConfiguredSubtotal,
      bagQuoteItemCount,
      addToBag,
      updateBagQty,
      removeFromBag,
      clearBag,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      isBagOpen,
      isCategoriesOpen,
      isAccountOpen,
      activeProduct,
      browseFilter,
      openBrowse,
      closeBrowse,
      enquiryType,
      toastMessage,
      showToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
