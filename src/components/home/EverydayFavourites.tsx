import { useMemo } from 'react';
import { ShoppingCart } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatProductPrice,
  getLocalProductImage,
  isPriceConfigured,
} from '../../data/catalog';
import { ProductImage } from '../common/ProductImage';

// Real products featuring newly added priced bangles plus an existing priced jewellery bestseller.
const EVERYDAY_FAVOURITE_IDS = [515, 520, 517, 380];

export function EverydayFavourites() {
  const { products, loading, addToBag, openProduct } = useStore();

  const favouriteProducts = useMemo(() => {
    if (products.length === 0) return [];
    const byId = new Map(products.map((p) => [p.id, p]));
    return EVERYDAY_FAVOURITE_IDS.map((id) => byId.get(id)).filter(
      (p): p is NonNullable<typeof p> => Boolean(p)
    );
  }, [products]);

  return (
    <section
      aria-labelledby="everyday-favourites-heading"
      className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-6 sm:pt-4 pb-10 sm:pb-12"
    >
      <div className="mb-5 sm:mb-6">
        <h2
          id="everyday-favourites-heading"
          className="font-display font-extrabold text-[26px] sm:text-[34px] leading-[1.08] tracking-[-0.03em] text-[#111110]"
        >
          Everyday favourites
        </h2>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="animate-pulse">
              <div className="aspect-square w-full bg-[#F3F1EC]" />
              <div className="h-4 bg-[#F3F1EC] mt-3 w-4/5" />
              <div className="h-4 bg-[#F3F1EC] mt-2 w-1/3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8">
          {favouriteProducts.map((product) => {
            const priced = isPriceConfigured(product);
            return (
              <article key={product.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => openProduct(product)}
                  className="aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
                >
                  <ProductImage
                    src={getLocalProductImage(product)}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openProduct(product)}
                  className="mt-3 text-left text-[13.5px] sm:text-[14px] font-semibold leading-[1.32] text-[#141413] hover:text-[#C22719] transition-colors line-clamp-2 min-h-[2.64em]"
                >
                  {product.name}
                </button>

                <div className="mt-1.5 flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
                    <span
                      className={`tabular-nums ${
                        priced
                          ? 'text-[16px] sm:text-[17px] font-bold text-[#111110]'
                          : 'text-[13px] sm:text-[13.5px] font-semibold text-[#555450]'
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
                    title={priced ? 'Add to bag' : 'Add for price quote'}
                    className="p-1.5 -mr-1.5 text-[#1A1917] hover:text-[#C22719] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
                  >
                    <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={1.65} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
