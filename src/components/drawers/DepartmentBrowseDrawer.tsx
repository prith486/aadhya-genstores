import { useEffect, useMemo, useState } from 'react';
import { Search, ShoppingCart, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatProductPrice,
  getLocalProductImage,
  getWhatsAppUrl,
  isPriceConfigured,
} from '../../data/catalog';
import { ProductImage } from '../common/ProductImage';

type SortOption = 'default' | 'name-asc' | 'price-asc' | 'price-desc';

export function DepartmentBrowseDrawer() {
  const {
    browseFilter,
    closeBrowse,
    products,
    selections,
    addToBag,
    openProduct,
    settings,
  } = useStore();

  const [localQuery, setLocalQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('default');
  const [visibleCount, setVisibleCount] = useState(24);

  useEffect(() => {
    setLocalQuery('');
    setSort('default');
    setVisibleCount(24);
  }, [browseFilter]);

  useEffect(() => {
    if (!browseFilter) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBrowse();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [browseFilter, closeBrowse]);

  const filteredProducts = useMemo(() => {
    if (!browseFilter) return [];
    let list = products;

    if (browseFilter.mode === 'category' && browseFilter.slug) {
      list = list.filter((p) => p.category_slug === browseFilter.slug);
    } else if (browseFilter.mode === 'subcategory' && browseFilter.slug) {
      list = list.filter((p) => p.subcategory_slug === browseFilter.slug);
    } else if (browseFilter.mode === 'offers') {
      const dealSet = new Set(selections?.deals_ids || []);
      list = list.filter(
        (p) => dealSet.has(p.id) || isPriceConfigured(p)
      );
    } else if (browseFilter.mode === 'featured') {
      const featSet = new Set(selections?.featured_ids || []);
      list = list.filter((p) => featSet.has(p.id));
    } else if (browseFilter.mode === 'trending') {
      const trendSet = new Set(selections?.trending_ids || []);
      list = list.filter((p) => trendSet.has(p.id));
    } else if (browseFilter.mode === 'search' && browseFilter.query) {
      const q = browseFilter.query.toLowerCase();
      list = list.filter((p) =>
        [
          p.name,
          p.sku,
          p.brand_name || '',
          p.category_name,
          p.subcategory_name || '',
          p.specifications?.colour || '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }

    const qLocal = localQuery.trim().toLowerCase();
    if (qLocal) {
      list = list.filter((p) =>
        [
          p.name,
          p.sku,
          p.brand_name || '',
          p.subcategory_name || '',
          p.specifications?.colour || '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(qLocal)
      );
    }

    const sorted = [...list];
    if (sort === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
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
    }

    return sorted;
  }, [browseFilter, localQuery, products, selections, sort]);

  if (!browseFilter) return null;

  const shown = filteredProducts.slice(0, visibleCount);
  const whatsappNumber = settings?.whatsapp_number || '7676997703';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={browseFilter.title}
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={() => {
          setLocalQuery('');
          setVisibleCount(24);
          closeBrowse();
        }}
      />

      <aside className="relative z-10 w-full max-w-[960px] bg-white h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#E5E4DF] flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[22px] sm:text-[26px] font-extrabold tracking-[-0.025em] text-[#111110]">
              {browseFilter.title}
            </h2>
            {browseFilter.subtitle && (
              <p className="text-[13.5px] text-[#7A7872] mt-0.5">
                {browseFilter.subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setLocalQuery('');
              setVisibleCount(24);
              closeBrowse();
            }}
            aria-label="Close catalogue browser"
            className="p-2 text-[#1A1917] hover:text-[#C22719]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Sort Controls */}
        <div className="px-6 py-3.5 border-b border-[#ECEBE6] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-[340px]">
            <Search className="w-4 h-4 text-[#6B6A65] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => {
                setLocalQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder="Filter within this list..."
              className="w-full h-9 pl-9 pr-3 bg-white border border-[#D2D1CC] rounded-[2px] text-[13px] focus:outline-none focus:border-[#111110]"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[12.5px] text-[#7A7872] tabular-nums whitespace-nowrap">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'product' : 'products'}
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-9 px-2.5 bg-white border border-[#D2D1CC] rounded-[2px] text-[13px] text-[#111110] focus:outline-none focus:border-[#111110]"
            >
              <option value="default">Sort: Featured order</option>
              <option value="name-asc">Name: A to Z</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Products Grid */}
        <div data-lenis-prevent className="flex-1 overflow-y-auto px-6 py-6">
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center max-w-[420px] mx-auto">
              <p className="text-[16px] font-semibold text-[#111110]">
                No online catalogue listings in this department yet
              </p>
              <p className="mt-2 text-[13.5px] text-[#555450] leading-relaxed">
                This department is part of Adhya Fancy &amp; General Store’s
                in-store assortment. Message us on WhatsApp to check current
                stock and pricing.
              </p>
              <a
                href={getWhatsAppUrl(
                  whatsappNumber,
                  `Hello Adhya Fancy & General Store, please share availability and prices for ${browseFilter.title}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="adhya-btn-primary mt-5 inline-flex items-center justify-center px-5 py-2.5 text-[13.5px] font-semibold"
              >
                Enquire on WhatsApp
              </a>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7">
                {shown.map((product) => {
                  const priced = isPriceConfigured(product);
                  return (
                    <article key={product.id} className="group flex flex-col">
                      <button
                        type="button"
                        onClick={() => {
                          closeBrowse();
                          openProduct(product);
                        }}
                        className="aspect-square w-full overflow-hidden bg-[#F3F1EC] text-left"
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
                        onClick={() => {
                          closeBrowse();
                          openProduct(product);
                        }}
                        className="mt-2.5 text-left text-[13px] font-semibold leading-[1.3] text-[#141413] hover:text-[#C22719] line-clamp-2 min-h-[2.6em]"
                      >
                        {product.name}
                      </button>

                      <p className="mt-0.5 text-[11.5px] text-[#7A7872] truncate">
                        {product.sku}
                        {product.brand_name ? ` · ${product.brand_name}` : ''}
                      </p>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span
                          className={`tabular-nums ${
                            priced
                              ? 'text-[14.5px] font-bold text-[#111110]'
                              : 'text-[12.5px] font-semibold text-[#555450]'
                          }`}
                        >
                          {formatProductPrice(product)}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToBag(product, 1)}
                          aria-label={`Add ${product.name} to bag`}
                          className="p-1 text-[#1A1917] hover:text-[#C22719] transition-colors"
                        >
                          <ShoppingCart className="w-4 h-4" strokeWidth={1.7} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredProducts.length > visibleCount && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 24)}
                    className="px-6 py-2.5 border border-[#111110] text-[13.5px] font-semibold text-[#111110] hover:bg-[#111110] hover:text-white transition-colors rounded-[3px]"
                  >
                    Load more ({filteredProducts.length - visibleCount}{' '}
                    remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
