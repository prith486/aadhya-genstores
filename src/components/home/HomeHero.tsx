import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface MobileSlide {
  kicker: string;
  headlineTop: string;
  headlineBottomPrefix: string;
  headlineAccent: string;
  description: string;
  cta: string;
  image: string;
  imageAlt: string;
  action: 'catalogue' | 'bangles' | 'gifts';
}

const MOBILE_SLIDES: MobileSlide[] = [
  {
    kicker: 'YOUR NEIGHBOURHOOD STORE,',
    headlineTop: 'Everything you',
    headlineBottomPrefix: 'need, in ',
    headlineAccent: 'one place.',
    description:
      'Daily essentials, stationery, fancy items, gifts and much more.',
    cta: 'Explore the store',
    image: '/src/assets/images/mobile_hero_bag_1797937340792.jpg',
    imageAlt: 'Adhya kraft paper shopping bag on display pedestal',
    action: 'catalogue',
  },
  {
    kicker: 'FASHION & ACCESSORIES,',
    headlineTop: 'Bangles & looks',
    headlineBottomPrefix: 'for ',
    headlineAccent: 'every day.',
    description:
      'Glass bangles, kemp sets, bridal picks and everyday accessories.',
    cta: 'Shop bangles',
    image: '/src/assets/images/mobile_hero_bangles_1797937685933.jpg',
    imageAlt: 'Traditional red and gold glass bangles on display pedestal',
    action: 'bangles',
  },
  {
    kicker: 'GIFTING & SERVICES,',
    headlineTop: 'Custom gifts &',
    headlineBottomPrefix: 'quick ',
    headlineAccent: 'printing.',
    description:
      'Personalized mugs, photo gifts, Xerox and document printing.',
    cta: 'Enquire now',
    image: '/src/assets/images/mobile_hero_gifts_1797937688640.jpg',
    imageAlt: 'Minimalist ribbon gift box and ceramic mug on display pedestal',
    action: 'gifts',
  },
];

const AUTO_SLIDE_MS = 4200;

export function HomeHero() {
  const { openBrowse, products, navigate, setEnquiryType } = useStore();
  const [mobileSlide, setMobileSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (
      isPaused ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setMobileSlide((prev) => (prev + 1) % MOBILE_SLIDES.length);
    }, AUTO_SLIDE_MS);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handleMobileCta = (action: MobileSlide['action']) => {
    if (action === 'bangles') {
      navigate('/categories/bangles-fashion-accessories');
      return;
    }
    if (action === 'gifts') {
      setEnquiryType('gifts');
      return;
    }
    openBrowse({
      title: 'Full Store Catalogue',
      subtitle: `Browse all ${products.length || 404} items across our departments`,
      mode: 'all',
    });
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    setIsPaused(true);
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const delta = endX - startX;
      if (Math.abs(delta) > 40) {
        if (delta < 0) {
          setMobileSlide((prev) => (prev + 1) % MOBILE_SLIDES.length);
        } else {
          setMobileSlide(
            (prev) => (prev - 1 + MOBILE_SLIDES.length) % MOBILE_SLIDES.length
          );
        }
      }
    }
    touchStartX.current = null;
    setIsPaused(false);
  };

  return (
    <section
      id="top"
      className="relative w-full overflow-hidden bg-white md:bg-[#F6F5EE] md:block md:min-h-0"
      aria-label="Adhya Fancy & General Store showcase"
    >
      {/* Mobile-only Continuous 3-Slide Hero Carousel */}
      <div
        className="md:hidden relative w-full bg-white border-b border-[#E8E8E4] overflow-hidden h-[272px] min-[390px]:h-[286px] min-[430px]:h-[302px] sm:h-[348px]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Sliding Track */}
        <div
          className="flex h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{ transform: `translateX(-${mobileSlide * 100}%)` }}
        >
          {MOBILE_SLIDES.map((slide, idx) => (
            <div
              key={slide.kicker}
              aria-hidden={idx !== mobileSlide}
              className="relative w-full h-full shrink-0 flex items-stretch overflow-hidden"
            >
              <img
                src={slide.image}
                alt={slide.imageAlt}
                className="absolute inset-0 w-full h-full object-cover object-[84%_50%] sm:object-[86%_50%] pointer-events-none select-none"
              />

              {/* Seamless left feathering dissolving any backdrop tone shift while keeping product sharp */}
              <div
                className="absolute inset-0 pointer-events-none"
                aria-hidden="true"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.88) 38%, rgba(255,255,255,0.38) 54%, rgba(255,255,255,0) 66%)',
                }}
              />

              {/* Editorial Copy */}
              <div className="relative z-10 flex flex-col justify-center w-full px-4 sm:px-6 pt-4 pb-10 min-[360px]:pt-5 min-[360px]:pb-11">
                <div className="max-w-[62%] min-[380px]:max-w-[59%] min-[420px]:max-w-[56%]">
                  <p className="text-[8.5px] min-[360px]:text-[9px] min-[400px]:text-[9.5px] font-semibold uppercase tracking-[0.09em] text-[#8E1616] leading-tight">
                    {slide.kicker}
                  </p>

                  <h1 className="font-serif-editorial mt-1.5 text-[22px] min-[360px]:text-[24px] min-[390px]:text-[26px] min-[430px]:text-[29px] sm:text-[36px] leading-[1.05] tracking-[-0.02em] font-medium text-[#181512]">
                    {slide.headlineTop}
                    <br />
                    {slide.headlineBottomPrefix}
                    <span className="text-[#8E1616]">
                      {slide.headlineAccent}
                    </span>
                  </h1>

                  <div
                    className="mt-2 min-[360px]:mt-2.5 w-7 h-[2px] rounded-full bg-[#8E1616]"
                    aria-hidden="true"
                  />

                  <p className="mt-2 min-[360px]:mt-2.5 max-w-[184px] min-[400px]:max-w-[202px] text-[10.5px] min-[360px]:text-[11px] min-[400px]:text-[12px] sm:text-[13.5px] leading-[1.38] text-[#2F2A25]">
                    {slide.description}
                  </p>

                  <button
                    type="button"
                    tabIndex={idx === mobileSlide ? 0 : -1}
                    onClick={() => handleMobileCta(slide.action)}
                    className="group adhya-pill-crimson mt-3 min-[360px]:mt-3.5 inline-flex items-center gap-1.5 text-[11px] min-[360px]:text-[11.5px] min-[400px]:text-[12.5px] font-semibold px-3.5 min-[360px]:px-4 min-[400px]:px-4.5 py-2 whitespace-nowrap"
                  >
                    <span>{slide.cta}</span>
                    <ArrowRight
                      className="w-[13px] h-[13px] transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                      strokeWidth={2.2}
                    />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Stationary 3-Dot Carousel Indicator */}
        <div
          className="absolute left-4 sm:left-6 bottom-3.5 z-20 flex items-center gap-1.5"
          role="tablist"
          aria-label="Featured store highlights"
        >
          {MOBILE_SLIDES.map((slide, idx) => {
            const active = idx === mobileSlide;
            return (
              <button
                key={slide.kicker}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Show slide ${idx + 1}: ${slide.headlineTop}`}
                onClick={() => setMobileSlide(idx)}
                className={`h-[7px] rounded-full transition-all duration-300 ${
                  active
                    ? 'w-[18px] bg-[#8E1616]'
                    : 'w-[7px] bg-[#D0D0CC] hover:bg-[#9E9E99]'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Desktop / Tablet: editorial side-by-side full-bleed hero (unchanged) */}
      <div className="hidden md:flex relative max-w-[1440px] mx-auto md:min-h-[450px] lg:min-h-[520px] items-center">
        <div
          className="absolute inset-0 pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          <img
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

        <div className="relative z-10 w-full px-8 lg:px-10 py-16 lg:py-20">
          <div className="max-w-[520px] flex flex-col items-start text-left">
            <h1 className="font-display font-extrabold text-[54px] lg:text-[72px] leading-[0.98] tracking-[-0.04em] text-[#0E0E0D]">
              Little things.
              <br />
              Big everyday
              <br />
              joys.
            </h1>

            <p className="mt-6 max-w-[390px] text-[16px] leading-[1.5] text-[#353430] font-normal">
              From daily essentials to thoughtful gifts, everything you need in
              one happy store.
            </p>

            <button
              type="button"
              onClick={() =>
                openBrowse({
                  title: 'Full Store Catalogue',
                  subtitle: `Browse all ${products.length || 404} items across our departments`,
                  mode: 'all',
                })
              }
              className="group adhya-btn-primary mt-7 inline-flex items-center justify-center gap-2.5 font-semibold text-[15px] px-7 py-3.5"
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
