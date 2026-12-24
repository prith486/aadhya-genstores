import { ProductImage } from '../common/ProductImage';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function ServiceSplitBanners() {
  const { setEnquiryType } = useStore();

  return (
    <section
      aria-label="Personalized gifts and printing services"
      className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pb-10 sm:pb-12"
    >
      <div className="border-t border-[#E5E4DF] grid grid-cols-1 lg:grid-cols-2 lg:divide-x lg:divide-[#E5E4DF]">
        {/* Left Feature: Personalized gifts */}
        <div className="py-8 sm:py-10 lg:pr-10 grid grid-cols-1 sm:grid-cols-[1fr_1.05fr] items-center gap-6 border-b border-[#E5E4DF] lg:border-b-0">
          <div className="flex flex-col items-start">
            <h3 className="font-display font-extrabold text-[26px] sm:text-[31px] leading-[1.06] tracking-[-0.03em] text-[#111110]">
              Personalized
              <br />
              gifts for
              <br />
              every occasion.
            </h3>
            <p className="mt-3 text-[14px] leading-[1.45] text-[#403F3C] max-w-[240px]">
              Custom mugs, name diaries, photo gifts and more.
            </p>
            <button
              type="button"
              onClick={() => setEnquiryType('gifts')}
              className="mt-5 inline-flex items-center gap-2 text-left text-[14px] font-semibold text-[#C22719] hover:text-[#A61F13] transition-colors"
            >
              <span>Create a personalized gift</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setEnquiryType('gifts')}
            className="w-full aspect-[4/3] overflow-hidden bg-[#F3F1EC] rounded-none group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
            aria-label="Explore personalized gifts"
          >
            <ProductImage
              src="/src/assets/images/promo_custom_mug_1797837465637.jpg"
              alt="Personalized ceramic mug with kraft gift box tied in red ribbon"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>
        </div>

        {/* Right Feature: Print & Xerox services */}
        <div className="py-8 sm:py-10 lg:pl-10 grid grid-cols-1 sm:grid-cols-[1fr_1.05fr] items-center gap-6">
          <div className="flex flex-col items-start">
            <h3 className="font-display font-extrabold text-[26px] sm:text-[31px] leading-[1.06] tracking-[-0.03em] text-[#111110]">
              Print &amp; Xerox
              <br />
              services.
            </h3>
            <p className="mt-3 text-[14px] leading-[1.45] text-[#403F3C] max-w-[240px]">
              Print, copy, scan and more — quick and reliable.
            </p>
            <button
              type="button"
              onClick={() => setEnquiryType('printing')}
              className="mt-5 inline-flex items-center gap-2 text-[14px] font-semibold text-[#C22719] hover:text-[#A61F13] transition-colors whitespace-nowrap"
            >
              <span>View services</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setEnquiryType('printing')}
            className="w-full aspect-[4/3] overflow-hidden bg-[#F3F1EC] rounded-none group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
            aria-label="View print and Xerox services"
          >
            <ProductImage
              src="/src/assets/images/promo_print_xerox_1797837468066.jpg"
              alt="Office printer outputting a freshly printed document"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>
        </div>
      </div>
    </section>
  );
}
