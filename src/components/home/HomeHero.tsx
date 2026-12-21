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
      {/* Background still-life image anchored to the right with seamless fade into the left cream canvas */}
      <div className="relative max-w-[1440px] mx-auto sm:min-h-[450px] lg:min-h-[520px] flex flex-col-reverse sm:flex-row sm:items-center">
        <div
          className="relative w-full h-[65vw] sm:absolute sm:inset-0 sm:h-auto pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          <ProductImage
            src="/src/assets/images/hero_adhya_still_life_1797837467254.jpg"
            alt=""
            className="w-full h-full object-cover object-[right_77%] max-sm:w-[200%] max-sm:max-w-none max-sm:-translate-x-1/2 sm:object-[right_62%]"
          />
          {/* Feathered scrim to dissolve the photo seam while keeping the brass bowl and bangles crisp */}
          <div
            className="absolute inset-0 hidden sm:block"
            style={{
              background:
                'linear-gradient(90deg, #F6F5EE 0%, #F6F5EE 44%, rgba(246,245,238,0.96) 49%, rgba(246,245,238,0.22) 53.5%, rgba(246,245,238,0) 58%)',
            }}
          />
          {/* Blend the top of the mobile photo into the headline section */}
          <div
            className="absolute inset-0 sm:hidden"
            style={{
              background:
                'linear-gradient(180deg, #F6F5EE, transparent 30%)',
            }}
          />
        </div>

        {/* Editorial Headline Column */}
        <div className="relative z-10 w-full px-5 sm:px-8 lg:px-10 pt-7 sm:py-16 lg:py-20">
          <div className="sm:max-w-[48%] lg:max-w-[520px]">
            <h1 className="font-display font-extrabold text-[clamp(36px,11.6vw,48px)] sm:text-[clamp(38px,6.5vw,58px)] lg:text-[72px] leading-[1.06] lg:leading-[0.98] tracking-[-0.04em] text-[#0E0E0D]">
              Little things.
              <br />
              Big everyday
              <br />
              joys.
            </h1>

            <p className="mt-4 sm:mt-6 max-w-[390px] text-[15px] sm:text-[16px] leading-[1.48] text-[#22211F] font-normal">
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
              className="mt-5 sm:mt-7 inline-flex items-center gap-2.5 bg-[#C22719] hover:bg-[#A61F13] text-white font-semibold text-[15px] px-6 py-3 rounded-[3px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
            >
              <span>Explore the store</span>
              <ArrowRight className="w-[17px] h-[17px]" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
