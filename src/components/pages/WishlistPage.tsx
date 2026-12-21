import { ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatProductPrice,
  getLocalProductImage,
  isPriceConfigured,
} from '../../data/catalog';
import { ProductImage } from '../common/ProductImage';
import { StoreFooter } from '../layout/StoreFooter';
import type { Product } from '../../types/store';

function getCardSpecs(product: Product): string[] {
  const parts: string[] = [];
  const specs = product.specifications;

  if (specs?.pack_size !== undefined && specs.pack_size !== null && typeof specs.pack_size !== 'boolean') {
    const rawPack = String(specs.pack_size).trim();
    if (rawPack) {
      if (/^\d+$/.test(rawPack)) {
        parts.push(`Set of ${rawPack}`);
      } else if (rawPack.length <= 28) {
        parts.push(rawPack);
      }
    }
  }

  const rawSize =
    specs?.size !== undefined && specs.size !== null && typeof specs.size !== 'boolean'
      ? String(specs.size).trim()
      : '';
  const rawColour =
    specs?.colour !== undefined && specs.colour !== null && typeof specs.colour !== 'boolean'
      ? String(specs.colour).trim()
      : '';

  if (rawSize) {
    parts.push(`Size: ${rawSize}`);
  } else if (rawColour) {
    parts.push(`Colour: ${rawColour}`);
  }

  if (parts.length < 2 && product.brand_name && product.brand_name.trim()) {
    const brand = product.brand_name.trim();
    if (!parts.some((p) => p.toLowerCase().includes(brand.toLowerCase()))) {
      parts.push(`Brand: ${brand}`);
    }
  }

  if (parts.length === 0) {
    parts.push(`SKU: ${product.sku}`);
  }

  return parts.slice(0, 2);
}

export function WishlistPage() {
  const {
    products,
    wishlistIds,
    loading,
    navigate,
    openProduct,
    addToBag,
    toggleWishlist,
  } = useStore();

  const savedProducts = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <>
      <main className="flex-1 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-5 sm:pt-7 pb-16 sm:pb-20">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[13px] text-[#403F3C]"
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
            <span className="text-[#111110] font-medium">Wishlist</span>
          </nav>

          {/* Header Row */}
          <div className="mt-5 sm:mt-6 mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display font-extrabold text-[40px] sm:text-[54px] lg:text-[64px] leading-[1.02] tracking-[-0.04em] text-[#0E0E0D]">
                Your wishlist
              </h1>
              <p className="mt-2 sm:mt-2.5 text-[16px] sm:text-[18px] text-[#1F1E1C] font-normal tabular-nums">
                {loading
                  ? 'Loading saved items...'
                  : savedProducts.length === 0
                    ? '0 saved items'
                    : `${savedProducts.length} saved ${savedProducts.length === 1 ? 'item' : 'items'}`}
              </p>
            </div>

            <a
              href="/categories"
              onClick={(e) => {
                e.preventDefault();
                navigate('/categories');
              }}
              className="inline-flex items-center gap-2 self-start sm:self-auto pb-0.5 border-b border-[#111110] text-[15px] font-medium text-[#111110] hover:text-[#C22719] hover:border-[#C22719] transition-colors"
            >
              <span>Continue shopping</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </a>
          </div>

          {/* Body */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 sm:gap-x-8 gap-y-12">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="animate-pulse">
                  <div className="aspect-square w-full bg-[#F3F1EC]" />
                  <div className="mt-3.5 h-5 w-3/4 bg-[#ECEBE6]" />
                  <div className="mt-2 h-5 w-1/4 bg-[#ECEBE6]" />
                  <div className="mt-2 h-4 w-2/3 bg-[#F3F1EC]" />
                  <div className="mt-4 h-[44px] w-full bg-[#ECEBE6]" />
                </div>
              ))}
            </div>
          ) : savedProducts.length === 0 ? (
            <div className="border border-[#E5E4DF] bg-[#FAF9F6] px-6 py-16 sm:py-20 text-center">
              <div className="mx-auto mb-4 w-12 h-12 border border-[#DCDAD4] bg-white flex items-center justify-center">
                <Heart className="w-5 h-5 text-[#7A7872]" strokeWidth={1.75} />
              </div>
              <h2 className="font-display text-[22px] sm:text-[26px] font-extrabold tracking-[-0.025em] text-[#111110]">
                Your wishlist is empty
              </h2>
              <p className="mt-2 max-w-[460px] mx-auto text-[14.5px] text-[#555450] leading-relaxed">
                Tap the heart icon on any product while browsing to save your
                favourites here for quick ordering or price enquiries.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="adhya-btn-primary inline-flex items-center gap-2 px-6 h-[44px] text-[14px] font-semibold"
                >
                  <span>Explore all departments</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/categories/bangles-fashion-accessories')}
                  className="inline-flex items-center gap-2 px-6 h-[44px] border border-[#111110] text-[#111110] hover:bg-[#111110] hover:text-white text-[14px] font-semibold transition-colors"
                >
                  <span>Browse Bangles &amp; accessories</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 sm:gap-x-8 gap-y-12">
              {savedProducts.map((product) => {
                const configured = isPriceConfigured(product);
                const specParts = getCardSpecs(product);

                return (
                  <article key={product.id} className="group flex flex-col">
                    {/* Image */}
                    <div className="relative aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none">
                      <button
                        type="button"
                        onClick={() => openProduct(product)}
                        className="block w-full h-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C22719]"
                        aria-label={`View ${product.name}`}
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
                        aria-label={`Remove ${product.name} from wishlist`}
                        title="Remove from wishlist"
                        className="absolute top-3.5 right-3.5 w-9 h-9 flex items-center justify-center rounded-none focus-visible:outline-2 focus-visible:outline-[#C22719]"
                      >
                        <Heart
                          className="w-[22px] h-[22px] fill-[#E11D1D] text-[#E11D1D] drop-shadow-[0_1px_2px_rgba(255,255,255,0.75)] transition-transform duration-150 hover:scale-110"
                          strokeWidth={1.75}
                        />
                      </button>
                    </div>

                    {/* Details */}
                    <div className="mt-3.5 flex flex-col flex-1">
                      <button
                        type="button"
                        onClick={() => openProduct(product)}
                        className="text-left font-display font-bold text-[19px] sm:text-[20px] leading-[1.2] tracking-[-0.02em] text-[#111110] hover:text-[#C22719] transition-colors line-clamp-2"
                      >
                        {product.name}
                      </button>

                      <p
                        className={`mt-1.5 font-display font-bold tabular-nums leading-tight ${
                          configured
                            ? 'text-[18px] sm:text-[19px] text-[#111110]'
                            : 'text-[15.5px] sm:text-[16px] text-[#3B3A37]'
                        }`}
                      >
                        {formatProductPrice(product)}
                      </p>

                      <p className="mt-2 text-[13px] text-[#3A3936] leading-snug flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        {specParts.map((part, i) => (
                          <span key={i} className="inline-flex items-center gap-2.5">
                            {i > 0 && (
                              <span
                                className="text-[#BDBCB6]"
                                aria-hidden="true"
                              >
                                |
                              </span>
                            )}
                            <span>{part}</span>
                          </span>
                        ))}
                      </p>

                      <p className="mt-2 flex items-center gap-2 text-[13.5px]">
                        <span
                          className={`w-[8px] h-[8px] rounded-full shrink-0 ${
                            product.in_stock ? 'bg-[#16A34A]' : 'bg-[#8E8D88]'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={
                            product.in_stock
                              ? 'text-[#1F1E1C] font-medium'
                              : 'text-[#555450]'
                          }
                        >
                          {product.in_stock
                            ? 'In stock'
                            : 'Confirm availability with store'}
                        </span>
                      </p>

                      {/* Actions pinned to bottom of row */}
                      <div className="mt-auto pt-4 flex flex-col items-center">
                        <button
                          type="button"
                          onClick={() => addToBag(product, 1)}
                          className="w-full h-[44px] border border-[#111110] rounded-none bg-white text-[#111110] hover:bg-[#111110] hover:text-white transition-colors inline-flex items-center justify-center gap-2 text-[14px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
                        >
                          <ShoppingBag
                            className="w-[16px] h-[16px]"
                            strokeWidth={1.75}
                          />
                          <span>
                            {configured ? 'Add to bag' : 'Add for quote'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleWishlist(product.id)}
                          className="mt-3 text-[13.5px] font-medium text-[#111110] underline underline-offset-4 hover:text-[#C22719] transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <StoreFooter />
    </>
  );
}
