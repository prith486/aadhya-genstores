import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Heart,
  LayoutGrid,
  List,
  MessageCircle,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatINR,
  formatProductPrice,
  getLocalProductImage,
  getWhatsAppUrl,
  isPriceConfigured,
} from '../../data/catalog';
import {
  DEPARTMENT_VISUAL_META,
  type DepartmentVisualMeta,
} from '../../data/departmentMeta';
import { ProductImage } from '../common/ProductImage';
import { StoreFooter } from '../layout/StoreFooter';
import type { Product } from '../../types/store';

type SortMode = 'relevance' | 'price-asc' | 'price-desc' | 'name-asc';
type ResultTab = 'all' | 'products' | 'departments';

const PRICE_MAX = 2000;
const PAGE_SIZE = 12;

const SUGGESTED_SEARCHES = [
  'Bangles',
  'Kemp choker',
  'Bridal set',
  'Ammavari',
  'Pouch',
];

function scoreProduct(product: Product, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const tokens = q.split(/\s+/).filter(Boolean);
  const name = product.name.toLowerCase();
  const sku = product.sku.toLowerCase();
  const brand = (product.brand_name || '').toLowerCase();
  const cat = product.category_name.toLowerCase();
  const sub = (product.subcategory_name || '').toLowerCase();
  const col = (product.specifications?.colour || '').toLowerCase();
  const haystack = `${name} ${sku} ${brand} ${cat} ${sub} ${col}`;

  if (!tokens.every((t) => haystack.includes(t))) return 0;

  let score = 1;
  if (name.includes(q)) score += 10;
  if (sku === q || sku.includes(q)) score += 12;
  if (brand.includes(q)) score += 5;
  if (sub.includes(q)) score += 4;
  if (col.includes(q)) score += 3;
  if (isPriceConfigured(product)) score += 1;
  if (product.is_featured) score += 1;
  return score;
}

function matchesDepartment(meta: DepartmentVisualMeta, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = `${meta.title} ${meta.heroTitle} ${meta.subtitle} ${meta.heroTagline}`.toLowerCase();
  return tokens.some((t) => t.length >= 3 && haystack.includes(t));
}

function getPaginationTokens(
  current: number,
  total: number
): Array<number | 'ellipsis'> {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const tokens: Array<number | 'ellipsis'> = [1];
  if (current > 3) tokens.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) tokens.push(i);
  if (current < total - 2) tokens.push('ellipsis');
  tokens.push(total);
  return tokens;
}

export function SearchResultsPage() {
  const {
    searchQuery,
    products,
    settings,
    navigate,
    openProduct,
    openSearch,
    addToBag,
    toggleWishlist,
    isWishlisted,
    setEnquiryType,
  } = useStore();

  const trimmedQuery = searchQuery.trim();

  const [tab, setTab] = useState<ResultTab>('all');
  const [selectedDeptSlugs, setSelectedDeptSlugs] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX);
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'in_stock' | 'configured' | 'confirm' | null
  >(null);
  const [sort, setSort] = useState<SortMode>('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [openSections, setOpenSections] = useState({
    department: true,
    price: true,
    availability: true,
  });

  useEffect(() => {
    setTab('all');
    setSelectedDeptSlugs([]);
    setMinPrice(0);
    setMaxPrice(PRICE_MAX);
    setAvailabilityFilter(null);
    setSort('relevance');
    setPage(1);
  }, [trimmedQuery]);

  // All matching products ranked by relevance
  const rankedProducts = useMemo(() => {
    if (!trimmedQuery) {
      return [...products].sort(
        (a, b) =>
          (isPriceConfigured(b) ? 2 : 0) +
          (b.is_featured ? 1 : 0) -
          ((isPriceConfigured(a) ? 2 : 0) + (a.is_featured ? 1 : 0))
      );
    }
    return products
      .map((product) => ({ product, score: scoreProduct(product, trimmedQuery) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.product);
  }, [products, trimmedQuery]);

  // Matching departments / services (e.g. "gift" finds Customized Gifts & Gift Wrapping)
  const matchingDepartments = useMemo(() => {
    if (!trimmedQuery) return [];
    return DEPARTMENT_VISUAL_META.filter((d) =>
      matchesDepartment(d, trimmedQuery)
    );
  }, [trimmedQuery]);

  // Department facet counts combining products + matching departments
  const departmentFacets = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const p of rankedProducts) {
      const existing = counts.get(p.category_slug);
      counts.set(p.category_slug, {
        label: p.category_name,
        count: (existing?.count || 0) + 1,
      });
    }
    for (const d of matchingDepartments) {
      if (!counts.has(d.slug)) {
        counts.set(d.slug, { label: d.title, count: 1 });
      }
    }
    return [...counts.entries()].sort((a, b) => b[1].count - a[1].count);
  }, [matchingDepartments, rankedProducts]);

  const isPriceRangeActive = minPrice > 0 || maxPrice < PRICE_MAX;

  const filteredProducts = useMemo(() => {
    let list = rankedProducts;

    if (selectedDeptSlugs.length > 0) {
      list = list.filter((p) => selectedDeptSlugs.includes(p.category_slug));
    }

    if (isPriceRangeActive) {
      list = list.filter((p) => {
        if (!isPriceConfigured(p)) return false;
        return p.selling_price >= minPrice && p.selling_price <= maxPrice;
      });
    }

    if (availabilityFilter === 'in_stock') {
      list = list.filter((p) => p.in_stock);
    } else if (availabilityFilter === 'configured') {
      list = list.filter((p) => isPriceConfigured(p));
    } else if (availabilityFilter === 'confirm') {
      list = list.filter((p) => !p.in_stock);
    }

    if (sort === 'price-asc') {
      return [...list].sort((a, b) => {
        const ap = isPriceConfigured(a) ? a.selling_price : Number.MAX_SAFE_INTEGER;
        const bp = isPriceConfigured(b) ? b.selling_price : Number.MAX_SAFE_INTEGER;
        return ap - bp;
      });
    }
    if (sort === 'price-desc') {
      return [...list].sort((a, b) => {
        const ap = isPriceConfigured(a) ? a.selling_price : -1;
        const bp = isPriceConfigured(b) ? b.selling_price : -1;
        return bp - ap;
      });
    }
    if (sort === 'name-asc') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [
    availabilityFilter,
    isPriceRangeActive,
    maxPrice,
    minPrice,
    rankedProducts,
    selectedDeptSlugs,
    sort,
  ]);

  const filteredDepartments = useMemo(() => {
    if (isPriceRangeActive || availabilityFilter === 'in_stock' || availabilityFilter === 'configured') {
      return [];
    }
    if (selectedDeptSlugs.length === 0) return matchingDepartments;
    return matchingDepartments.filter((d) =>
      selectedDeptSlugs.includes(d.slug)
    );
  }, [availabilityFilter, isPriceRangeActive, matchingDepartments, selectedDeptSlugs]);

  type CombinedItem =
    | { kind: 'department'; data: DepartmentVisualMeta }
    | { kind: 'product'; data: Product };

  const visibleItems = useMemo<CombinedItem[]>(() => {
    if (tab === 'products') {
      return filteredProducts.map((p) => ({ kind: 'product', data: p }));
    }
    if (tab === 'departments') {
      return filteredDepartments.map((d) => ({ kind: 'department', data: d }));
    }
    return [
      ...filteredDepartments.map((d): CombinedItem => ({ kind: 'department', data: d })),
      ...filteredProducts.map((p): CombinedItem => ({ kind: 'product', data: p })),
    ];
  }, [filteredDepartments, filteredProducts, tab]);

  const totalAllCount = filteredProducts.length + filteredDepartments.length;
  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = visibleItems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const inStockCount = useMemo(
    () => rankedProducts.filter((p) => p.in_stock).length,
    [rankedProducts]
  );
  const configuredPriceCount = useMemo(
    () => rankedProducts.filter((p) => isPriceConfigured(p)).length,
    [rankedProducts]
  );

  const hasActiveFilters =
    selectedDeptSlugs.length > 0 ||
    isPriceRangeActive ||
    availabilityFilter !== null;

  const clearAllFilters = () => {
    setSelectedDeptSlugs([]);
    setMinPrice(0);
    setMaxPrice(PRICE_MAX);
    setAvailabilityFilter(null);
    setPage(1);
  };

  const toggleDept = (slug: string) => {
    setSelectedDeptSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
    setPage(1);
  };

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const priceLeftPct = (minPrice / PRICE_MAX) * 100;
  const priceRightPct = (maxPrice / PRICE_MAX) * 100;
  const whatsappNumber = settings?.whatsapp_number || '7676997703';

  const renderFiltersContent = () => (
    <div>
      <div className="flex items-center justify-between pb-4">
        <h2 className="font-display text-[19px] font-extrabold tracking-[-0.02em] text-[#111110]">
          Filters
        </h2>
        <button
          type="button"
          onClick={clearAllFilters}
          className={`text-[12.5px] font-medium text-[#C22719] underline underline-offset-2 transition-opacity ${
            hasActiveFilters ? 'opacity-100 hover:text-[#A61F13]' : 'opacity-75 hover:opacity-100'
          }`}
        >
          Clear all
        </button>
      </div>

      {/* Department */}
      {departmentFacets.length > 0 && (
        <div className="border-t border-[#E5E4DF] py-4">
          <button
            type="button"
            onClick={() => toggleSection('department')}
            className="w-full flex items-center justify-between text-[14.5px] font-bold text-[#111110]"
            aria-expanded={openSections.department}
          >
            <span>Department</span>
            {openSections.department ? (
              <ChevronUp className="w-4 h-4 text-[#403F3C]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#403F3C]" />
            )}
          </button>

          {openSections.department && (
            <ul className="mt-3 space-y-2.5">
              {departmentFacets.map(([slug, info]) => (
                <li key={slug}>
                  <label className="flex items-start gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedDeptSlugs.includes(slug)}
                      onChange={() => toggleDept(slug)}
                      className="mt-0.5 w-4 h-4 rounded-[2px] border-[#9A9891] accent-[#C22719] shrink-0 cursor-pointer"
                    />
                    <span className="text-[13px] leading-snug text-[#22211F] group-hover:text-[#111110]">
                      {info.label}{' '}
                      <span className="text-[#7A7872] tabular-nums">
                        ({info.count})
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Price */}
      <div className="border-t border-[#E5E4DF] py-4">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between text-[14.5px] font-bold text-[#111110]"
          aria-expanded={openSections.price}
        >
          <span>Price</span>
          {openSections.price ? (
            <ChevronUp className="w-4 h-4 text-[#403F3C]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#403F3C]" />
          )}
        </button>

        {openSections.price && (
          <div className="mt-3">
            <p className="text-[13px] text-[#22211F] tabular-nums mb-3">
              {formatINR(minPrice)} – {formatINR(maxPrice)}
            </p>
            <div className="relative h-5 flex items-center">
              <div className="w-full h-[3px] bg-[#E2E1DC] rounded-full" />
              <div
                className="absolute h-[3px] bg-[#C22719] rounded-full"
                style={{
                  left: `${priceLeftPct}%`,
                  right: `${100 - priceRightPct}%`,
                }}
              />
              <input
                type="range"
                min={0}
                max={PRICE_MAX}
                step={50}
                value={minPrice}
                aria-label="Minimum price"
                onChange={(e) => {
                  setMinPrice(Math.min(Number(e.target.value), maxPrice - 50));
                  setPage(1);
                }}
                className="adhya-range absolute inset-0 w-full h-full m-0"
              />
              <input
                type="range"
                min={0}
                max={PRICE_MAX}
                step={50}
                value={maxPrice}
                aria-label="Maximum price"
                onChange={(e) => {
                  setMaxPrice(Math.max(Number(e.target.value), minPrice + 50));
                  setPage(1);
                }}
                className="adhya-range absolute inset-0 w-full h-full m-0"
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[12px] text-[#555450] tabular-nums">
              <span>₹0</span>
              <span>₹2,000</span>
            </div>
            {isPriceRangeActive && (
              <p className="mt-2 text-[11.5px] text-[#7A7872] leading-snug">
                Showing items with confirmed prices in range.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Availability */}
      <div className="border-t border-[#E5E4DF] py-4">
        <button
          type="button"
          onClick={() => toggleSection('availability')}
          className="w-full flex items-center justify-between text-[14.5px] font-bold text-[#111110]"
          aria-expanded={openSections.availability}
        >
          <span>Availability</span>
          {openSections.availability ? (
            <ChevronUp className="w-4 h-4 text-[#403F3C]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#403F3C]" />
          )}
        </button>

        {openSections.availability && (
          <ul className="mt-3 space-y-2.5">
            <li>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={availabilityFilter === 'in_stock'}
                  onChange={() => {
                    setAvailabilityFilter((prev) =>
                      prev === 'in_stock' ? null : 'in_stock'
                    );
                    setPage(1);
                  }}
                  className="mt-0.5 w-4 h-4 rounded-[2px] border-[#9A9891] accent-[#C22719] shrink-0 cursor-pointer"
                />
                <span className="text-[13px] text-[#22211F]">
                  In stock{' '}
                  <span className="text-[#7A7872] tabular-nums">
                    ({inStockCount})
                  </span>
                </span>
              </label>
            </li>
            {configuredPriceCount > 0 && (
              <li>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={availabilityFilter === 'configured'}
                    onChange={() => {
                      setAvailabilityFilter((prev) =>
                        prev === 'configured' ? null : 'configured'
                      );
                      setPage(1);
                    }}
                    className="mt-0.5 w-4 h-4 rounded-[2px] border-[#9A9891] accent-[#C22719] shrink-0 cursor-pointer"
                  />
                  <span className="text-[13px] text-[#22211F]">
                    Price listed{' '}
                    <span className="text-[#7A7872] tabular-nums">
                      ({configuredPriceCount})
                    </span>
                  </span>
                </label>
              </li>
            )}
            <li>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={availabilityFilter === 'confirm'}
                  onChange={() => {
                    setAvailabilityFilter((prev) =>
                      prev === 'confirm' ? null : 'confirm'
                    );
                    setPage(1);
                  }}
                  className="mt-0.5 w-4 h-4 rounded-[2px] border-[#9A9891] accent-[#C22719] shrink-0 cursor-pointer"
                />
                <span className="text-[13px] text-[#22211F]">
                  Confirm with store{' '}
                  <span className="text-[#7A7872] tabular-nums">
                    ({rankedProducts.length - inStockCount})
                  </span>
                </span>
              </label>
            </li>
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      <main className="flex-1 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-5 pb-14">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[12.5px] sm:text-[13px] text-[#403F3C]"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="hover:text-[#C22719] transition-colors"
            >
              Home
            </a>
            <span className="text-[#9A9891]" aria-hidden="true">
              /
            </span>
            <span className="text-[#111110] font-medium">Search</span>
          </nav>

          {/* Search Title & Suggestions */}
          <div className="mt-4 sm:mt-5 pb-6">
            <h1 className="font-display font-extrabold text-[36px] sm:text-[50px] lg:text-[60px] leading-[1.03] tracking-[-0.04em] text-[#0E0E0D]">
              {trimmedQuery ? `Results for “${trimmedQuery}”` : 'Search catalogue'}
            </h1>
            <p className="mt-2 text-[16px] sm:text-[18px] text-[#1F1E1C] tabular-nums">
              {rankedProducts.length + matchingDepartments.length}{' '}
              {rankedProducts.length + matchingDepartments.length === 1
                ? 'result'
                : 'results'}{' '}
              across {departmentFacets.length}{' '}
              {departmentFacets.length === 1 ? 'category' : 'categories'}
            </p>

            <div className="mt-3.5 flex flex-wrap items-center gap-y-1.5 text-[13.5px]">
              <span className="font-bold text-[#111110] mr-3">Suggested:</span>
              {SUGGESTED_SEARCHES.map((term, idx) => (
                <span key={term} className="inline-flex items-center">
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="mx-3 h-3.5 w-px bg-[#D4D3CD]"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => openSearch(term)}
                    className="font-semibold text-[#C22719] underline underline-offset-2 hover:text-[#A61F13] transition-colors"
                  >
                    {term}
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Result Type Tabs */}
          <div className="border-b border-[#E5E4DF] overflow-x-auto no-scrollbar">
            <div
              role="tablist"
              aria-label="Search result types"
              className="flex items-center gap-7 sm:gap-9 min-w-max"
            >
              {[
                { id: 'all' as const, label: `All results (${totalAllCount})` },
                {
                  id: 'products' as const,
                  label: `Products (${filteredProducts.length})`,
                },
                ...(matchingDepartments.length > 0
                  ? [
                      {
                        id: 'departments' as const,
                        label: `Departments & services (${filteredDepartments.length})`,
                      },
                    ]
                  : []),
              ].map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTab(t.id);
                      setPage(1);
                    }}
                    className={`relative pb-3 pt-1 text-[14px] whitespace-nowrap transition-colors ${
                      active
                        ? 'font-bold text-[#C22719]'
                        : 'font-semibold text-[#1A1917] hover:text-[#C22719]'
                    }`}
                  >
                    {t.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#C22719]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filters + Results Grid */}
          <div className="pt-6 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 lg:gap-9 items-start">
            <aside className="hidden lg:block lg:border-r lg:border-[#ECEBE6] lg:pr-7">
              {renderFiltersContent()}
            </aside>

            <div className="min-w-0">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="lg:hidden inline-flex items-center gap-1.5 border border-[#D2D1CC] px-3 py-1.5 text-[13px] font-semibold text-[#111110]"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Filters</span>
                  </button>
                  <p className="text-[14px] font-medium text-[#1F1E1C] tabular-nums">
                    {visibleItems.length}{' '}
                    {visibleItems.length === 1 ? 'result' : 'results'}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 text-[13.5px] text-[#1F1E1C]">
                    <span className="text-[#555450]">Sort by:</span>
                    <select
                      value={sort}
                      onChange={(e) => {
                        setSort(e.target.value as SortMode);
                        setPage(1);
                      }}
                      className="font-semibold text-[#111110] bg-transparent pr-1 focus:outline-none cursor-pointer"
                    >
                      <option value="relevance">Relevance</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="name-asc">Name: A to Z</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setViewMode((m) => (m === 'grid' ? 'list' : 'grid'))
                    }
                    aria-label={
                      viewMode === 'grid'
                        ? 'Switch to list view'
                        : 'Switch to grid view'
                    }
                    className="p-1 text-[#111110] hover:text-[#C22719] transition-colors"
                  >
                    {viewMode === 'grid' ? (
                      <LayoutGrid className="w-[19px] h-[19px]" strokeWidth={1.7} />
                    ) : (
                      <List className="w-[19px] h-[19px]" strokeWidth={1.7} />
                    )}
                  </button>
                </div>
              </div>

              {/* Empty State */}
              {visibleItems.length === 0 ? (
                <div className="border border-[#ECEBE6] bg-[#FAF9F6] px-6 py-14 text-center">
                  <h3 className="font-display text-[20px] font-bold text-[#111110]">
                    No exact matches found for “{trimmedQuery}”
                  </h3>
                  <p className="mt-2 text-[14px] text-[#555450] max-w-[440px] mx-auto leading-relaxed">
                    Try searching by product type (like bangles, choker, pouch,
                    or ammavari), or check in-store availability directly with
                    us on WhatsApp.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="adhya-btn-primary px-5 py-2.5 text-[13.5px] font-semibold"
                      >
                        Clear filters
                      </button>
                    )}
                    <a
                      href={getWhatsAppUrl(
                        whatsappNumber,
                        `Hello Adhya Fancy & General Store, do you have "${trimmedQuery}" in stock?`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#111110] text-[#111110] hover:bg-[#111110] hover:text-white text-[13.5px] font-semibold rounded-[3px] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Ask store on WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8">
                  {pageItems.map((item) => {
                    if (item.kind === 'department') {
                      const d = item.data;
                      const isService = Boolean(d.serviceModal);
                      return (
                        <article
                          key={`dept-${d.slug}`}
                          className="group flex flex-col"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              isService
                                ? setEnquiryType(d.serviceModal!)
                                : navigate(`/categories/${d.slug}`)
                            }
                            className="aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none text-left"
                          >
                            <ProductImage
                              src={d.image}
                              alt={d.title}
                              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                                d.imageClassName || ''
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isService
                                ? setEnquiryType(d.serviceModal!)
                                : navigate(`/categories/${d.slug}`)
                            }
                            className="mt-2.5 text-left text-[13.5px] sm:text-[14px] font-bold leading-[1.3] text-[#111110] hover:text-[#C22719] line-clamp-2 min-h-[2.6em]"
                          >
                            {d.title}
                          </button>
                          <div className="mt-1.5 flex items-center justify-between gap-2 pt-0.5">
                            <span className="text-[12.5px] text-[#555450] font-medium truncate">
                              {isService ? 'Custom service' : 'Department'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                isService
                                  ? setEnquiryType(d.serviceModal!)
                                  : navigate(`/categories/${d.slug}`)
                              }
                              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#111110] hover:text-[#C22719] whitespace-nowrap shrink-0"
                            >
                              <span>{isService ? 'Customize' : 'Explore'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    }

                    const product = item.data;
                    const priced = isPriceConfigured(product);
                    const saved = isWishlisted(product.id);
                    return (
                      <article key={product.id} className="group flex flex-col">
                        <div className="relative aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none">
                          <button
                            type="button"
                            onClick={() => openProduct(product)}
                            className="w-full h-full block text-left"
                          >
                            <ProductImage
                              src={getLocalProductImage(product)}
                              alt={product.name}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            aria-label={
                              saved
                                ? `Remove ${product.name} from saved items`
                                : `Save ${product.name}`
                            }
                            className="absolute top-2.5 right-2.5 p-1.5 bg-white/75 backdrop-blur-[2px] text-[#111110] hover:bg-white hover:text-[#C22719] transition-colors"
                          >
                            <Heart
                              className={`w-[17px] h-[17px] ${
                                saved ? 'text-[#C22719]' : ''
                              }`}
                              strokeWidth={1.7}
                              fill={saved ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => openProduct(product)}
                          className="mt-2.5 text-left text-[13.5px] sm:text-[14px] font-bold leading-[1.3] text-[#111110] hover:text-[#C22719] line-clamp-2 min-h-[2.6em]"
                        >
                          {product.name}
                        </button>
                        <div className="mt-1.5 flex items-center justify-between gap-2 pt-0.5">
                          <span
                            className={`tabular-nums ${
                              priced
                                ? 'text-[16px] font-extrabold text-[#111110]'
                                : 'text-[12.5px] sm:text-[13px] font-semibold text-[#555450]'
                            }`}
                          >
                            {formatProductPrice(product)}
                          </span>
                          <button
                            type="button"
                            onClick={() => addToBag(product, 1)}
                            aria-label={`Add ${product.name} to bag`}
                            className="p-1 -mr-1 text-[#111110] hover:text-[#C22719] transition-colors"
                          >
                            <ShoppingCart
                              className="w-[18px] h-[18px]"
                              strokeWidth={1.65}
                            />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <ul className="divide-y divide-[#ECEBE6] border-t border-[#ECEBE6]">
                  {pageItems.map((item) => {
                    if (item.kind === 'department') {
                      const d = item.data;
                      const isService = Boolean(d.serviceModal);
                      return (
                        <li
                          key={`dept-${d.slug}`}
                          className="py-4 grid grid-cols-[5rem_1fr] gap-x-3 gap-y-2 sm:flex sm:items-center sm:gap-6"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              isService
                                ? setEnquiryType(d.serviceModal!)
                                : navigate(`/categories/${d.slug}`)
                            }
                            className="row-span-2 w-20 h-20 sm:w-24 sm:h-24 bg-[#F3F1EC] shrink-0 overflow-hidden"
                          >
                            <ProductImage
                              src={d.image}
                              alt={d.title}
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="flex-1 min-w-0">
                            <p className="text-[12px] text-[#7A7872]">
                              {isService ? 'Service' : 'Department'}
                            </p>
                            <p className="text-[15px] font-bold text-[#111110]">
                              {d.title}
                            </p>
                            <p className="text-[13px] text-[#555450] mt-0.5">
                              {d.heroTagline}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              isService
                                ? setEnquiryType(d.serviceModal!)
                                : navigate(`/categories/${d.slug}`)
                            }
                            className="px-4 py-2 border border-[#111110] text-[13px] font-semibold hover:bg-[#111110] hover:text-white rounded-[3px] whitespace-nowrap"
                          >
                            {isService ? 'Customize' : 'Explore'}
                          </button>
                        </li>
                      );
                    }

                    const product = item.data;
                    const priced = isPriceConfigured(product);
                    return (
                      <li
                        key={product.id}
                        className="py-4 grid grid-cols-[5rem_1fr] gap-x-3 gap-y-2 sm:flex sm:items-center sm:gap-6"
                      >
                        <button
                          type="button"
                          onClick={() => openProduct(product)}
                          className="row-span-2 w-20 h-20 sm:w-24 sm:h-24 bg-[#F3F1EC] shrink-0 overflow-hidden"
                        >
                          <ProductImage
                            src={getLocalProductImage(product)}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => openProduct(product)}
                            className="text-left text-[15px] font-bold text-[#111110] hover:text-[#C22719] line-clamp-2"
                          >
                            {product.name}
                          </button>
                          <p className="text-[12.5px] text-[#7A7872] mt-1">
                            {product.sku} · {product.category_name}
                          </p>
                          <p className="mt-1.5 text-[15px] font-extrabold tabular-nums text-[#111110]">
                            {formatProductPrice(product)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToBag(product, 1)}
                          className="adhya-btn-primary px-4 py-2 text-[13px] font-semibold whitespace-nowrap"
                        >
                          {priced ? 'Add to bag' : 'Quote'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label="Search pagination"
                  className="mt-10 flex items-center justify-center gap-2 sm:gap-3"
                >
                  {safePage > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPage(safePage - 1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 h-9 text-[13.5px] font-semibold text-[#111110] hover:text-[#C22719]"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Prev</span>
                    </button>
                  )}

                  {getPaginationTokens(safePage, totalPages).map(
                    (token, idx) =>
                      token === 'ellipsis' ? (
                        <span
                          key={`el-${idx}`}
                          className="w-8 text-center text-[#7A7872] text-[14px]"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          key={token}
                          type="button"
                          onClick={() => {
                            setPage(token);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-current={token === safePage ? 'page' : undefined}
                          className={`w-9 h-9 text-[14px] font-bold tabular-nums rounded-[7px] transition-all ${
                            token === safePage
                              ? 'adhya-chip-active'
                              : 'text-[#111110] hover:bg-[#F3F1EC]'
                          }`}
                        >
                          {token}
                        </button>
                      )
                  )}

                  {safePage < totalPages && (
                    <button
                      type="button"
                      onClick={() => {
                        setPage(safePage + 1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 h-9 text-[14px] font-bold text-[#111110] hover:text-[#C22719]"
                    >
                      <span>Next</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={2} />
                    </button>
                  )}
                </nav>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Search filters"
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside data-lenis-prevent className="relative z-10 w-[86%] max-w-[340px] bg-white h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 text-[#111110]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFiltersContent()}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="adhya-btn-primary mt-6 w-full py-3 text-[14px] font-semibold"
            >
              Show {visibleItems.length} results
            </button>
          </aside>
        </div>
      )}

      <StoreFooter />
    </>
  );
}
