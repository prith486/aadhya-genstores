import { ProductImage } from '../common/ProductImage';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function HomeHero() {
  const { openBrowse, products } = useStore();

  return (
    <section
      id="top"
      className="relative w-full overflow-hidden bg-[#F6F5EE]"
      aria-label="Adhya Fancy & General Store showcase"
    >
      {/* Desktop / Tablet: editorial side-by-side full-bleed hero */}
      <div className="relative max-w-[1440px] mx-auto md:min-h-[450px] lg:min-h-[520px] flex flex-col md:flex-row md:items-center">
        {/* Desktop background image + feathered seam scrim */}
        <div
          className="hidden md:block absolute inset-0 pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          <ProductImage
            src="/src/assets/images/hero_adhya_still_life_1797837467254.jpg"
            alt=""
            className="w-full h-full object-cover object-[right_62%]"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #F6F5EE 0%, #F6F5EE 44%, rgba(246,245,238,0.96) 49%, rgba(246,245,238,0.22) 53.5%, rgba(246,245,238,0) 58%)',
            }}
          />
        </div>

        {/* Editorial Headline Column */}
        <div className="relative z-10 w-full px-6 sm:px-8 lg:px-10 py-14 sm:py-16 md:py-16 lg:py-20">
          <div className="max-w-[520px] mx-auto md:mx-0 flex flex-col items-center md:items-start text-center md:text-left">
            <h1 className="font-display font-extrabold text-[clamp(36px,11.6vw,44px)] sm:text-[56px] md:text-[clamp(44px,6.5vw,56px)] lg:text-[72px] leading-[0.98] tracking-[-0.04em] text-[#0E0E0D]">
              Little things.
              <br />
              Big everyday
              <br />
              joys.
            </h1>

            <p className="mt-5 sm:mt-6 max-w-[340px] md:max-w-[43vw] lg:max-w-[390px] text-[15.5px] sm:text-[16px] leading-[1.52] text-[#2B2A27] font-normal">
              From daily essentials to thoughtful gifts, everything you need in
              one happy store.
            </p>

            <button
              type="button"
              onClick={() =>
                openBrowse({
                  title: 'Full Store Catalogue',
                  subtitle: `Explore all ${products.length || 324} recovered products across our departments`,
                  mode: 'all',
                })
              }
              className="group adhya-btn-primary mt-8 inline-flex items-center justify-center gap-2.5 font-semibold text-[15.5px] px-8 py-3.5"
            >
              <span>Explore the store</span>
              <ArrowRight
                className="w-[17px] h-[17px] transition-transform duration-200 ease-out group-hover:translate-x-1"
                strokeWidth={2.2}
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
