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
import { DEPARTMENT_VISUAL_MAP } from '../../data/departmentMeta';
import { ProductImage } from '../common/ProductImage';
import { StoreFooter } from '../layout/StoreFooter';
import type { Product } from '../../types/store';

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

interface ColourSwatch {
  id: string;
  label: string;
  keywords: string[];
  style: string;
  border?: boolean;
}

const COLOUR_SWATCHES: ColourSwatch[] = [
  {
    id: 'red',
    label: 'Red / Maroon',
    keywords: ['red', 'maroon', 'ruby', 'wine'],
    style: '#D41C1C',
  },
  {
    id: 'pink',
    label: 'Pink / Magenta',
    keywords: ['pink', 'magenta', 'rani', 'peach'],
    style: '#CE245E',
  },
  {
    id: 'green',
    label: 'Green / Emerald',
    keywords: ['green', 'emerald', 'mint', 'mehendi'],
    style: '#0E6B1E',
  },
  {
    id: 'blue',
    label: 'Blue / Teal',
    keywords: ['blue', 'teal', 'navy', 'aqua', 'turquoise'],
    style: '#1837B8',
  },
  {
    id: 'purple',
    label: 'Purple / Violet',
    keywords: ['purple', 'violet', 'lavender', 'amethyst'],
    style: '#6D24B4',
  },
  {
    id: 'yellow',
    label: 'Yellow / Mustard',
    keywords: ['yellow', 'mustard', 'haldi', 'amber'],
    style: '#F5C419',
  },
  {
    id: 'white',
    label: 'White / Pearl',
    keywords: ['white', 'pearl', 'clear', 'ivory'],
    style: '#FFFFFF',
    border: true,
  },
  {
    id: 'black',
    label: 'Black / Oxide',
    keywords: ['black', 'oxide', 'dark'],
    style: '#1F1F1F',
  },
  {
    id: 'gold',
    label: 'Gold / Antique',
    keywords: ['gold', 'antique', 'copper'],
    style: 'linear-gradient(135deg, #F0D078 0%, #B88B2E 60%, #E7C467 100%)',
  },
  {
    id: 'silver',
    label: 'Silver',
    keywords: ['silver', 'rhodium', 'steel'],
    style: 'linear-gradient(135deg, #E8E9EC 0%, #9FA3AA 60%, #D9DBDF 100%)',
  },
];

const PAGE_SIZE = 16;
const PRICE_MAX = 1500;

function matchesColour(product: Product, swatchId: string): boolean {
  const swatch = COLOUR_SWATCHES.find((s) => s.id === swatchId);
  if (!swatch) return true;
  const text = `${product.specifications?.colour || ''} ${product.name}`.toLowerCase();
  return swatch.keywords.some((kw) => text.includes(kw));
}

function getPaginationTokens(
  current: number,
  total: number
): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const tokens: Array<number | 'ellipsis'> = [1];
  if (current > 3) tokens.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) tokens.push(i);
  if (current < total - 2) tokens.push('ellipsis');
  tokens.push(total);
  return tokens;
}

export function CategoryListingPage({ slug }: { slug: string }) {
  const {
    categories,
    products,
    loading,
    settings,
    navigate,
    addToBag,
    toggleWishlist,
    isWishlisted,
    openProduct,
    setEnquiryType,
  } = useStore();

  const department = useMemo(
    () => categories.find((c) => c.slug === slug) || null,
    [categories, slug]
  );

  const meta = DEPARTMENT_VISUAL_MAP[slug] || {
    slug,
    title: department?.name || 'Department',
    heroTitle: department?.name || 'Department',
    subtitle: 'Recovered catalogue department',
    heroTagline: department?.description || 'Explore items in this department.',
    image: '/assets/aistudio/page_050_b0c766d2.webp',
  };

  const departmentProducts = useMemo(
    () => products.filter((p) => p.category_slug === slug),
    [products, slug]
  );

  // Filter states
  const [selectedSubSlugs, setSelectedSubSlugs] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX);
  const [selectedColours, setSelectedColours] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'in_stock' | 'configured' | 'confirm' | null
  >(null);
  const [sort, setSort] = useState<SortMode>('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Accordion open states
  const [openSections, setOpenSections] = useState({
    category: true,
    price: true,
    colour: true,
    brand: true,
    availability: true,
  });

  // Reset filters when navigating between departments
  useEffect(() => {
    setSelectedSubSlugs([]);
    setMinPrice(0);
    setMaxPrice(PRICE_MAX);
    setSelectedColours([]);
    setSelectedBrands([]);
    setAvailabilityFilter(null);
    setSort('featured');
    setPage(1);
  }, [slug]);

  const subcategories = department?.subcategories || [];

  const realBrandFacets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of departmentProducts) {
      if (!p.brand_name) continue;
      counts.set(p.brand_name, (counts.get(p.brand_name) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [departmentProducts]);

  const inStockCount = useMemo(
    () => departmentProducts.filter((p) => p.in_stock).length,
    [departmentProducts]
  );
  const configuredPriceCount = useMemo(
    () => departmentProducts.filter((p) => isPriceConfigured(p)).length,
    [departmentProducts]
  );

  const isPriceRangeActive = minPrice > 0 || maxPrice < PRICE_MAX;

  const filteredProducts = useMemo(() => {
    let list = departmentProducts;

    if (selectedSubSlugs.length > 0) {
      list = list.filter(
        (p) => p.subcategory_slug && selectedSubSlugs.includes(p.subcategory_slug)
      );
    }

    if (isPriceRangeActive) {
      list = list.filter((p) => {
        if (!isPriceConfigured(p)) return false;
        return p.selling_price >= minPrice && p.selling_price <= maxPrice;
      });
    }

    if (selectedColours.length > 0) {
      list = list.filter((p) =>
        selectedColours.some((cid) => matchesColour(p, cid))
      );
    }

    if (selectedBrands.length > 0) {
      list = list.filter(
        (p) => p.brand_name && selectedBrands.includes(p.brand_name)
      );
    }

    if (availabilityFilter === 'in_stock') {
      list = list.filter((p) => p.in_stock);
    } else if (availabilityFilter === 'configured') {
      list = list.filter((p) => isPriceConfigured(p));
    } else if (availabilityFilter === 'confirm') {
      list = list.filter((p) => !p.in_stock);
    }

    const sorted = [...list];
    if (sort === 'featured') {
      sorted.sort((a, b) => {
        const score = (p: Product) =>
          (p.is_featured ? 4 : 0) +
          (isPriceConfigured(p) ? 2 : 0) +
          (p.is_trending ? 1 : 0);
        return score(b) - score(a);
      });
    } else if (sort === 'price-asc') {
      sorted.sort((a, b) => {
        const ap = isPriceConfigured(a) ? a.selling_price : Number.MAX_SAFE_INTEGER;
        const bp = isPriceConfigured(b) ? b.selling_price : Number.MAX_SAFE_INTEGER;
        return ap - bp;
      });
    } else if (sort === 'price-desc') {
      sorted.sort((a, b) => {
        const ap = isPriceConfigured(a) ? a.selling_price : -1;
        const bp = isPriceConfigured(b) ? b.selling_price : -1;
        return bp - ap;
      });
    } else if (sort === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    return sorted;
  }, [
    availabilityFilter,
    departmentProducts,
    isPriceRangeActive,
    maxPrice,
    minPrice,
    selectedBrands,
    selectedColours,
    selectedSubSlugs,
    sort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasActiveFilters =
    selectedSubSlugs.length > 0 ||
    isPriceRangeActive ||
    selectedColours.length > 0 ||
    selectedBrands.length > 0 ||
    availabilityFilter !== null;

  const clearAllFilters = () => {
    setSelectedSubSlugs([]);
    setMinPrice(0);
    setMaxPrice(PRICE_MAX);
    setSelectedColours([]);
    setSelectedBrands([]);
    setAvailabilityFilter(null);
    setPage(1);
  };

  const toggleSubcategory = (subSlug: string) => {
    setSelectedSubSlugs((prev) =>
      prev.includes(subSlug)
        ? prev.filter((s) => s !== subSlug)
        : [...prev, subSlug]
    );
    setPage(1);
  };

  const selectSingleTab = (subSlug: string | null) => {
    setSelectedSubSlugs(subSlug ? [subSlug] : []);
    setPage(1);
  };

  const toggleColour = (cid: string) => {
    setSelectedColours((prev) =>
      prev.includes(cid) ? prev.filter((c) => c !== cid) : [...prev, cid]
    );
    setPage(1);
  };

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
    setPage(1);
  };

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allTabLabel =
    slug === 'bangles-fashion-accessories' ? 'All accessories' : 'All items';
  const isAllTabActive = selectedSubSlugs.length === 0;
  const whatsappNumber = settings?.whatsapp_number || '7676997703';

  const priceLeftPct = (minPrice / PRICE_MAX) * 100;
  const priceRightPct = (maxPrice / PRICE_MAX) * 100;

  const renderFiltersContent = () => (
    <div className="space-y-0">
      <div className="flex items-center justify-between pb-4">
        <h2 className="font-display text-[19px] font-extrabold tracking-[-0.02em] text-[#111110]">
          Filters
        </h2>
        <button
          type="button"
          onClick={clearAllFilters}
          className={`text-[12.5px] font-medium transition-colors ${
            hasActiveFilters
              ? 'text-[#C22719] underline underline-offset-2 hover:text-[#A61F13]'
              : 'text-[#C22719] underline underline-offset-2 opacity-75 hover:opacity-100'
          }`}
        >
          Clear all
        </button>
      </div>

      {/* Category (Subcategories) */}
      {subcategories.length > 0 && (
        <div className="border-t border-[#E5E4DF] py-4">
          <button
            type="button"
            onClick={() => toggleSection('category')}
            className="w-full flex items-center justify-between text-[14.5px] font-bold text-[#111110]"
            aria-expanded={openSections.category}
          >
            <span>Category</span>
            {openSections.category ? (
              <ChevronUp className="w-4 h-4 text-[#403F3C]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#403F3C]" />
            )}
          </button>

          {openSections.category && (
            <ul className="mt-3 space-y-2.5">
              {subcategories.map((sub) => {
                const checked = selectedSubSlugs.includes(sub.slug);
                return (
                  <li key={sub.id}>
                    <label className="flex items-start gap-2.5 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSubcategory(sub.slug)}
                        className="mt-0.5 w-4 h-4 rounded-[2px] border-[#9A9891] accent-[#C22719] shrink-0 cursor-pointer"
                      />
                      <span className="text-[13px] leading-snug text-[#22211F] group-hover:text-[#111110]">
                        {sub.name}{' '}
                        <span className="text-[#7A7872] tabular-nums">
                          ({sub.product_count})
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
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

            {/* Dual-thumb brick-red slider */}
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
                  const val = Math.min(Number(e.target.value), maxPrice - 50);
                  setMinPrice(Math.max(0, val));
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
                  const val = Math.max(Number(e.target.value), minPrice + 50);
                  setMaxPrice(Math.min(PRICE_MAX, val));
                  setPage(1);
                }}
                className="adhya-range absolute inset-0 w-full h-full m-0"
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[12px] text-[#555450] tabular-nums">
              <span>₹0</span>
              <span>₹1,500</span>
            </div>

            {isPriceRangeActive && (
              <p className="mt-2 text-[11.5px] text-[#7A7872] leading-snug">
                Showing items with confirmed prices in range.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Colour */}
      <div className="border-t border-[#E5E4DF] py-4">
        <button
          type="button"
          onClick={() => toggleSection('colour')}
          className="w-full flex items-center justify-between text-[14.5px] font-bold text-[#111110]"
          aria-expanded={openSections.colour}
        >
          <span>Colour</span>
          {openSections.colour ? (
            <ChevronUp className="w-4 h-4 text-[#403F3C]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#403F3C]" />
          )}
        </button>

        {openSections.colour && (
          <div className="mt-3.5 grid grid-cols-5 gap-2.5 max-w-[196px]">
            {COLOUR_SWATCHES.map((swatch) => {
              const active = selectedColours.includes(swatch.id);
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => toggleColour(swatch.id)}
                  title={swatch.label}
                  aria-label={`Filter by ${swatch.label}`}
                  aria-pressed={active}
                  className={`w-[26px] h-[26px] rounded-full transition-transform ${
                    active
                      ? 'ring-2 ring-offset-2 ring-[#111110] scale-105'
                      : 'hover:scale-105'
                  } ${swatch.border ? 'border border-[#C9C7C1]' : ''}`}
                  style={{ background: swatch.style }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Brand (real brands from recovered catalogue) */}
      {realBrandFacets.length > 0 && (
        <div className="border-t border-[#E5E4DF] py-4">
          <button
            type="button"
            onClick={() => toggleSection('brand')}
            className="w-full flex items-center justify-between text-[14.5px] font-bold text-[#111110]"
            aria-expanded={openSections.brand}
          >
            <span>Brand</span>
            {openSections.brand ? (
              <ChevronUp className="w-4 h-4 text-[#403F3C]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#403F3C]" />
            )}
          </button>

          {openSections.brand && (
            <ul className="mt-3 space-y-2.5">
              {realBrandFacets.map(([brandName, count]) => (
                <li key={brandName}>
                  <label className="flex items-start gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brandName)}
                      onChange={() => toggleBrand(brandName)}
                      className="mt-0.5 w-4 h-4 rounded-[2px] border-[#9A9891] accent-[#C22719] shrink-0 cursor-pointer"
                    />
                    <span className="text-[13px] leading-snug text-[#22211F] group-hover:text-[#111110]">
                      {brandName}{' '}
                      <span className="text-[#7A7872] tabular-nums">
                        ({count})
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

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
                    ({departmentProducts.length - inStockCount})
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
            className="flex flex-wrap items-center gap-1.5 text-[12.5px] sm:text-[13px] text-[#403F3C]"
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
            <a
              href="/categories"
              onClick={(e) => {
                e.preventDefault();
                navigate('/categories');
              }}
              className="hover:text-[#C22719] transition-colors"
            >
              {meta.navLabel || 'All categories'}
            </a>
            <span className="text-[#9A9891]" aria-hidden="true">
              /
            </span>
            <span className="text-[#111110] font-medium">
              {meta.heroTitle}
            </span>
          </nav>

          {/* 2-Column Editorial Hero */}
          <div className="mt-4 sm:mt-5 grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] items-center gap-6 lg:gap-10 pb-6 sm:pb-7">
            <div>
              <h1 className="font-display font-extrabold text-[clamp(30px,9.5vw,40px)] sm:text-[52px] lg:text-[62px] leading-[1.0] tracking-[-0.04em] text-[#0E0E0D]">
                {meta.heroTitle}
              </h1>
              <p className="mt-3 sm:mt-3.5 text-[16px] sm:text-[19px] text-[#1F1E1C] font-normal">
                {meta.heroTagline}
              </p>
            </div>

            <div className="w-full aspect-[2.1/1] sm:aspect-[2.35/1] overflow-hidden bg-[#F3F1EC] rounded-none">
              <ProductImage
                src={meta.bannerImage || meta.image}
                alt={meta.title}
                className={`w-full h-full object-cover ${
                  meta.bannerImage ? 'object-center' : meta.imageClassName || ''
                }`}
              />
            </div>
          </div>

          {/* Horizontal Subcategory Tab Bar */}
          <div className="border-b border-[#E5E4DF] overflow-x-auto no-scrollbar">
            <div
              role="tablist"
              aria-label="Subcategories"
              className="flex items-center gap-6 sm:gap-9 min-w-max"
            >
              <button
                type="button"
                role="tab"
                aria-selected={isAllTabActive}
                onClick={() => selectSingleTab(null)}
                className={`relative pb-3 pt-2 text-[14px] whitespace-nowrap transition-colors ${
                  isAllTabActive
                    ? 'font-bold text-[#C22719]'
                    : 'font-medium text-[#1A1917] hover:text-[#C22719]'
                }`}
              >
                {allTabLabel}
                {isAllTabActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#C22719]"
                  />
                )}
              </button>

              {subcategories.map((sub) => {
                const active =
                  selectedSubSlugs.length === 1 &&
                  selectedSubSlugs[0] === sub.slug;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectSingleTab(sub.slug)}
                    className={`relative pb-3 pt-2 text-[14px] whitespace-nowrap transition-colors ${
                      active
                        ? 'font-bold text-[#C22719]'
                        : 'font-medium text-[#1A1917] hover:text-[#C22719]'
                    }`}
                  >
                    {sub.name}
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

          {/* 2-Column Filters + Products Layout */}
          <div className="pt-6 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 lg:gap-9 items-start">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block lg:border-r lg:border-[#ECEBE6] lg:pr-7">
              {renderFiltersContent()}
            </aside>

            {/* Right Column: Toolbar + Product Grid + Pagination */}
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
                    {filteredProducts.length}{' '}
                    {filteredProducts.length === 1 ? 'product' : 'products'}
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
                      <option value="featured">Featured</option>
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
                    title={viewMode === 'grid' ? 'List view' : 'Grid view'}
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

              {/* Loading / Empty / Grid */}
              {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="aspect-square w-full bg-[#F3F1EC]" />
                      <div className="h-4 bg-[#F3F1EC] mt-2.5 w-4/5" />
                      <div className="h-4 bg-[#F3F1EC] mt-2 w-1/3" />
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="border border-[#ECEBE6] bg-[#FAF9F6] px-6 py-14 text-center">
                  <h3 className="font-display text-[20px] font-bold text-[#111110]">
                    {departmentProducts.length === 0
                      ? 'In-store assortment — online items coming soon'
                      : 'No products match your current filters'}
                  </h3>
                  <p className="mt-2 text-[14px] text-[#555450] max-w-[440px] mx-auto leading-relaxed">
                    {departmentProducts.length === 0
                      ? `${meta.title} is part of Adhya Fancy & General Store's offerings. Reach out on WhatsApp to check today's stock and pricing.`
                      : 'Try clearing one or more filters to browse the rest of this department.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    {hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="adhya-btn-primary px-5 py-2.5 text-[13.5px] font-semibold"
                      >
                        Clear all filters
                      </button>
                    ) : meta.serviceModal ? (
                      <button
                        type="button"
                        onClick={() => setEnquiryType(meta.serviceModal!)}
                        className="adhya-btn-primary px-5 py-2.5 text-[13.5px] font-semibold"
                      >
                        Request service quote
                      </button>
                    ) : null}
                    <a
                      href={getWhatsAppUrl(
                        whatsappNumber,
                        `Hello Adhya Fancy & General Store, please share availability and prices for ${meta.title}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#111110] text-[#111110] hover:bg-[#111110] hover:text-white text-[13.5px] font-semibold rounded-[3px] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Enquire on WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8">
                  {pageProducts.map((product) => {
                    const priced = isPriceConfigured(product);
                    const saved = isWishlisted(product.id);
                    return (
                      <article key={product.id} className="group flex flex-col">
                        <div className="relative aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none">
                          <button
                            type="button"
                            onClick={() => openProduct(product)}
                            className="w-full h-full block text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
                          >
                            <ProductImage
                              loading="lazy"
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
                            className="absolute top-2.5 right-2.5 p-1.5 text-[#111110] bg-white/75 backdrop-blur-[2px] hover:bg-white hover:text-[#C22719] transition-colors"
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
                          className="mt-2.5 text-left text-[13.5px] sm:text-[14px] font-bold leading-[1.3] text-[#111110] hover:text-[#C22719] transition-colors line-clamp-2 min-h-[2.6em]"
                        >
                          {product.name}
                        </button>

                        <div className="mt-1.5 flex items-center justify-between gap-2 pt-0.5">
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
                            <span
                              className={`tabular-nums ${
                                priced
                                  ? 'text-[16px] font-extrabold text-[#111110]'
                                  : 'text-[12.5px] sm:text-[13px] font-semibold text-[#555450]'
                              }`}
                            >
                              {formatProductPrice(product)}
                            </span>
                            {priced && product.mrp > product.selling_price && (
                              <>
                                <span className="text-[12px] text-[#7A7872] line-through tabular-nums">
                                  ₹{product.mrp}
                                </span>
                                {product.discount_percentage > 0 && (
                                  <span className="text-[11px] font-bold text-[#C22719] tabular-nums">
                                    {product.discount_percentage}% off
                                  </span>
                                )}
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => addToBag(product, 1)}
                            aria-label={
                              priced
                                ? `Add ${product.name} to bag`
                                : `Add ${product.name} to quote bag`
                            }
                            className="shrink-0 p-1 sm:-mr-1 text-[#111110] hover:text-[#C22719] transition-colors"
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
                  {pageProducts.map((product) => {
                    const priced = isPriceConfigured(product);
                    const saved = isWishlisted(product.id);
                    return (
                      <li
                        key={product.id}
                        className="py-4 grid grid-cols-[5rem_1fr] gap-x-3 gap-y-2 sm:flex sm:items-center sm:gap-6"
                      >
                        <button
                          type="button"
                          onClick={() => openProduct(product)}
                          className="row-span-2 w-20 h-20 sm:w-28 sm:h-28 bg-[#F3F1EC] shrink-0 overflow-hidden"
                        >
                          <ProductImage
                            loading="lazy"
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
                          <p className="mt-1 text-[12.5px] text-[#7A7872]">
                            {product.sku}
                            {product.subcategory_name
                              ? ` · ${product.subcategory_name}`
                              : ''}
                            {product.brand_name
                              ? ` · ${product.brand_name}`
                              : ''}
                          </p>
                          <div className="mt-2 flex flex-wrap items-baseline gap-2">
                            <span className="text-[15px] font-extrabold tabular-nums text-[#111110]">
                              {formatProductPrice(product)}
                            </span>
                            {priced && product.mrp > product.selling_price && (
                              <>
                                <span className="text-[12.5px] text-[#7A7872] line-through tabular-nums">
                                  ₹{product.mrp}
                                </span>
                                {product.discount_percentage > 0 && (
                                  <span className="text-[11.5px] font-bold text-[#C22719] tabular-nums">
                                    {product.discount_percentage}% off
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            aria-label="Toggle saved"
                            className={`p-2 border border-[#D2D1CC] hover:border-[#111110] transition-colors ${
                              saved ? 'text-[#C22719]' : 'text-[#111110]'
                            }`}
                          >
                            <Heart
                              className="w-4 h-4"
                              fill={saved ? 'currentColor' : 'none'}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => addToBag(product, 1)}
                            className="adhya-btn-primary px-4 py-2 text-[13px] font-semibold whitespace-nowrap"
                          >
                            {priced ? 'Add to bag' : 'Quote'}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-10 flex items-center justify-center gap-0.5 sm:gap-3"
                >
                  {safePage > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPage(safePage - 1);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 px-1 sm:px-2.5 h-9 text-[13.5px] font-semibold text-[#111110] hover:text-[#C22719] transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span className="max-sm:sr-only">Prev</span>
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
                      className="inline-flex items-center gap-1.5 px-1 sm:px-2.5 h-9 text-[14px] font-bold text-[#111110] hover:text-[#C22719] transition-colors"
                    >
                      <span className="max-sm:sr-only">Next</span>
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
          aria-label="Filters"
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
              Show {filteredProducts.length} products
            </button>
          </aside>
        </div>
      )}

      <StoreFooter />
    </>
  );
}
