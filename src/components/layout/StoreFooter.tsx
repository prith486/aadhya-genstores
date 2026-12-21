import { useStore } from '../../context/StoreContext';
import { getWhatsAppUrl } from '../../data/catalog';

function InstagramOutlineIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[20px] h-[20px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function YouTubeOutlineIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[22px] h-[22px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" />
      <path d="M10.2 9.4l4.8 2.6-4.8 2.6V9.4z" />
    </svg>
  );
}

function FacebookOutlineIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[20px] h-[20px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M13.5 8.5h1.5V6.5h-1.8c-1.8 0-2.7 1.1-2.7 2.8v1.2H8.8v2h1.7V18h2.3v-5.5h1.9l.3-2h-2.2V9.4c0-.6.2-.9.7-.9z" />
    </svg>
  );
}

export function StoreFooter() {
  const {
    navigate,
    openBrowse,
    setEnquiryType,
    setAccountOpen,
    settings,
    showToast,
  } = useStore();

  const whatsappUrl = getWhatsAppUrl(
    settings?.whatsapp_number || '7676997703',
    'Hello Adhya Fancy & General Store, I have a question.'
  );

  const handleInfoPlaceholder = (label: string) => {
    showToast(`${label} page will be added with its reference layout`);
  };

  return (
    <footer className="w-full bg-white border-t border-[#E5E4DF]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.55fr_0.95fr_0.95fr_0.95fr_1fr] gap-8 lg:gap-0">
          {/* Column 1: Brand Lockup & Tagline */}
          <div className="lg:pr-8">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-flex flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C22719]"
              aria-label="Adhya Fancy & General Store Home"
            >
              <span className="font-display text-[28px] font-extrabold leading-[0.86] tracking-[-0.045em] text-[#111110]">
                adhya<span className="text-[#C22719]">.</span>
              </span>
              <span className="text-[8px] font-bold tracking-[0.145em] text-[#1C1B19] mt-[5px] whitespace-nowrap">
                FANCY &amp; GENERAL STORE
              </span>
            </a>
            <p className="mt-3.5 max-w-[260px] text-[13.5px] leading-[1.48] text-[#2B2A27]">
              Your everyday store for fashion, beauty, home, stationery and
              more.
            </p>
          </div>

          {/* Column 2: Shop */}
          <div className="lg:border-l lg:border-[#ECEBE6] lg:px-7">
            <h3 className="text-[14px] font-bold text-[#111110] mb-3">Shop</h3>
            <ul className="space-y-2 text-[13.5px] text-[#2B2A27]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  All Categories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openBrowse({
                      title: 'New Arrivals',
                      subtitle: 'Featured additions from our recovered catalogue',
                      mode: 'featured',
                    })
                  }
                  className="hover:text-[#C22719] transition-colors"
                >
                  New Arrivals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openBrowse({
                      title: 'Bestsellers',
                      subtitle: 'Popular picks from Adhya Fancy & General Store',
                      mode: 'trending',
                    })
                  }
                  className="hover:text-[#C22719] transition-colors"
                >
                  Bestsellers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    openBrowse({
                      title: 'Priced Picks & Offers',
                      subtitle: 'Items with configured pouch pricing',
                      mode: 'offers',
                    })
                  }
                  className="hover:text-[#C22719] transition-colors"
                >
                  Offers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/wishlist')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  Wishlist
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Help */}
          <div className="lg:border-l lg:border-[#ECEBE6] lg:px-7">
            <h3 className="text-[14px] font-bold text-[#111110] mb-3">Help</h3>
            <ul className="space-y-2 text-[13.5px] text-[#2B2A27]">
              <li>
                <button
                  type="button"
                  onClick={() => handleInfoPlaceholder('FAQs')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleInfoPlaceholder('Shipping & Delivery')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  Shipping &amp; Delivery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleInfoPlaceholder('Returns & Refunds')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  Returns &amp; Refunds
                </button>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#C22719] transition-colors"
                >
                  Contact Support
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: About */}
          <div className="lg:border-l lg:border-[#ECEBE6] lg:px-7">
            <h3 className="text-[14px] font-bold text-[#111110] mb-3">About</h3>
            <ul className="space-y-2 text-[13.5px] text-[#2B2A27]">
              <li>
                <button
                  type="button"
                  onClick={() => handleInfoPlaceholder('Our Story')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  Our Story
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="hover:text-[#C22719] transition-colors"
                >
                  Stores
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setEnquiryType('printing')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setEnquiryType('wholesale')}
                  className="hover:text-[#C22719] transition-colors"
                >
                  Careers
                </button>
              </li>
            </ul>
          </div>

          {/* Column 5: Stay connected */}
          <div className="lg:border-l lg:border-[#ECEBE6] lg:pl-7">
            <h3 className="text-[14px] font-bold text-[#111110] mb-3.5">
              Stay connected
            </h3>
            <div className="flex items-center gap-4 text-[#1A1917]">
              <button
                type="button"
                onClick={() => handleInfoPlaceholder('Instagram')}
                aria-label="Instagram"
                className="hover:text-[#C22719] transition-colors p-0.5"
              >
                <InstagramOutlineIcon />
              </button>
              <button
                type="button"
                onClick={() => handleInfoPlaceholder('YouTube')}
                aria-label="YouTube"
                className="hover:text-[#C22719] transition-colors p-0.5"
              >
                <YouTubeOutlineIcon />
              </button>
              <button
                type="button"
                onClick={() => handleInfoPlaceholder('Facebook')}
                aria-label="Facebook"
                className="hover:text-[#C22719] transition-colors p-0.5"
              >
                <FacebookOutlineIcon />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
