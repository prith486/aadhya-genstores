import { useState } from 'react';
import { ArrowUpRight, Heart, Mail, MapPin, Phone, Store } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getWhatsAppUrl } from '../../data/catalog';
import { useStoreOpenStatus } from './StoreHoursCard';
import { PWAInstallButton } from '../common/PWAInstallButton';
import {
  StoreInfoModal,
  type StoreInfoTopic,
} from '../common/StoreInfoModal';

function TopDecorativeCurves() {
  return (
    <svg
      viewBox="0 0 600 92"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-[64px] sm:h-[82px] block pointer-events-none select-none"
    >
      {/* Soft neutral ribbon */}
      <path
        d="M0 64 C110 88 210 38 355 20 C460 7 535 0 600 0 V18 C525 18 450 28 345 48 C205 74 96 96 0 80 Z"
        fill="#F4F4F2"
        opacity="0.9"
      />
      {/* Fine neutral sweeping arc */}
      <path
        d="M0 78 C128 84 260 28 420 12 C495 4 552 3 600 5"
        fill="none"
        stroke="#DFDFDB"
        strokeWidth="1.2"
      />
      {/* Crisp deep burgundy accent curve */}
      <path
        d="M175 90 C305 64 435 16 600 10"
        fill="none"
        stroke="#8B0D0F"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function BottomDecorativeCurves() {
  return (
    <svg
      viewBox="0 0 600 84"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-[54px] sm:h-[72px] block pointer-events-none select-none"
    >
      {/* Soft left-to-right neutral wave */}
      <path
        d="M0 34 C95 16 175 56 290 66 C400 76 495 42 600 2 V84 H0 Z"
        fill="#F7F7F5"
        opacity="0.95"
      />
      {/* Subtle lower neutral curve */}
      <path
        d="M0 58 C120 38 235 72 355 72 C465 72 535 48 600 24"
        fill="none"
        stroke="#DFDFDB"
        strokeWidth="1.15"
      />
      {/* Sweeping burgundy signature arc */}
      <path
        d="M205 70 C320 82 448 54 600 26"
        fill="none"
        stroke="#8B0D0F"
        strokeWidth="2.1"
      />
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
  } = useStore();
  const storeStatus = useStoreOpenStatus();
  const [infoTopic, setInfoTopic] = useState<StoreInfoTopic | null>(null);

  const whatsappUrl = getWhatsAppUrl(
    settings?.whatsapp_number || '7676997703',
    'Hello Adhya Fancy & General Store, I have a question.'
  );

  const storeAddress =
    settings?.physical_address ||
    '#108, Pillappa Building, Near Saphalamma Kattemaraya Temple, Yaranadahalli, Karnataka – 560105';
  const storePhone = settings?.contact_number || '7676997703, 6361076303';
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${settings?.store_display_name || 'Adhya Fancy General Store'}, ${storeAddress}`
  )}`;

  return (
    <footer className="relative w-full bg-white text-[#1D1610] overflow-hidden border-t border-[#E8E8E4]">
      {/* Sculptural Top Curves */}
      <TopDecorativeCurves />

      <div className="relative z-10 max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 pt-3 sm:pt-5 pb-7 sm:pb-9">
        {/* Top Row: Brand & Store Details | Shop Links */}
        <div className="grid grid-cols-[1.68fr_1fr] md:grid-cols-[1.6fr_0.9fr] gap-4 sm:gap-10 items-start">
          {/* Left Column: Brand Lockup, Tagline, Address & Phone */}
          <div className="pr-2 sm:pr-6 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-flex flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8B0D0F]"
              aria-label="Adhya Fancy & General Store Home"
            >
              <span className="font-serif-editorial text-[36px] sm:text-[48px] font-semibold leading-[0.88] tracking-[-0.03em] text-[#17120E]">
                adhya<span className="text-[#8B0D0F]">.</span>
              </span>
              <span className="text-[8.5px] sm:text-[10.5px] font-semibold tracking-[0.145em] uppercase text-[#1E1712] mt-2 whitespace-nowrap">
                FANCY &amp; GENERAL STORE
              </span>
            </a>

            <p className="mt-3.5 text-[12.5px] sm:text-[14.5px] leading-[1.48] text-[#322820] max-w-[300px]">
              Digital retail storefront, online printing, custom gifts &amp; B2B
              ordering.
            </p>

            <div className="mt-4 space-y-2.5 text-[11.5px] sm:text-[13.5px] text-[#322820]">
              <p className="flex items-start gap-2 leading-[1.45] max-w-[320px]">
                <MapPin
                  className="w-[15px] h-[15px] sm:w-[16px] sm:h-[16px] text-[#8B0D0F] shrink-0 mt-[2px]"
                  strokeWidth={1.7}
                />
                <span>{storeAddress}</span>
              </p>

              <p className="flex items-center gap-2 tabular-nums">
                <Phone
                  className="w-[14px] h-[14px] sm:w-[15px] sm:h-[15px] text-[#8B0D0F] shrink-0"
                  strokeWidth={1.7}
                />
                <a
                  href={`tel:${(storePhone.split(',')[0] || '').trim()}`}
                  className="hover:text-[#8B0D0F] transition-colors"
                >
                  {storePhone}
                </a>
              </p>
            </div>
          </div>

          {/* Right Column: Shop */}
          <div className="border-l border-[#DFDFDB] pl-4 sm:pl-9 pt-1 min-w-0">
            <h3 className="font-serif-editorial text-[20px] sm:text-[26px] font-bold leading-tight text-[#17120E] mb-3">
              Shop
            </h3>
            <ul className="font-serif-editorial space-y-2.5 text-[14px] sm:text-[17px] leading-[1.3] text-[#261E18]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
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
                      subtitle: 'Featured additions from our store catalogue',
                      mode: 'featured',
                    })
                  }
                  className="hover:text-[#8B0D0F] transition-colors text-left"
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
                  className="hover:text-[#8B0D0F] transition-colors text-left"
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
                      subtitle: 'Items with offer and pouch pricing',
                      mode: 'offers',
                    })
                  }
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Offers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/wishlist')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Wishlist
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Store Status & View on Maps Pill Bar */}
        <div className="mt-7 bg-[#FAFAFA] border border-[#E5E5E2] rounded-full px-2.5 min-[380px]:px-3.5 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-5">
          {/* Left: Store Icon + Live Open/Closed + Hours */}
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1 pl-1 sm:pl-2">
            <Store
              className="w-[19px] h-[19px] sm:w-[26px] sm:h-[26px] text-[#8B0D0F] shrink-0"
              strokeWidth={1.65}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-[8px] h-[8px] rounded-full shrink-0 ${
                    storeStatus.isOpen ? 'bg-[#1D7F25]' : 'bg-[#B91C1C]'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[13.5px] sm:text-[16.5px] font-bold leading-none ${
                    storeStatus.isOpen ? 'text-[#166E1D]' : 'text-[#991B1B]'
                  }`}
                >
                  {storeStatus.isOpen ? 'Open' : 'Closed'}
                </span>
              </div>
              <p className="mt-1 text-[10px] min-[380px]:text-[10.5px] sm:text-[12.5px] font-medium text-[#3A3028] leading-none tabular-nums whitespace-nowrap">
                9 AM – 9 PM
              </p>
            </div>
          </div>

          {/* Vertical Divider */}
          <span
            aria-hidden="true"
            className="w-px h-6 bg-[#DFDFDB] shrink-0"
          />

          {/* Right: View on Maps Button */}
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 min-[380px]:gap-1.5 px-2.5 min-[380px]:px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full border-[1.5px] border-[#8B0D0F] bg-white hover:bg-[#8B0D0F] text-[#8B0D0F] hover:text-white transition-colors text-[11.5px] min-[380px]:text-[12.5px] sm:text-[14.5px] font-semibold whitespace-nowrap shrink-0"
          >
            <MapPin className="w-[13px] h-[13px] sm:w-[15px] sm:h-[15px] shrink-0" strokeWidth={1.85} />
            <span>View on Maps</span>
            <ArrowUpRight
              className="w-[13px] h-[13px] sm:w-[14px] sm:h-[14px] shrink-0"
              strokeWidth={2}
            />
          </a>
        </div>

        {/* Horizontal Divider */}
        <div
          aria-hidden="true"
          className="mt-7 h-px w-full bg-[#DFDFDB]"
        />

        {/* Help & About 2-Column Section */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-10">
          {/* Help */}
          <div className="pr-2 sm:pr-6 min-w-0">
            <h3 className="font-serif-editorial text-[20px] sm:text-[26px] font-bold leading-tight text-[#17120E] mb-3">
              Help
            </h3>
            <ul className="font-serif-editorial space-y-2.5 text-[14px] sm:text-[16.5px] leading-[1.3] text-[#261E18]">
              <li>
                <button
                  type="button"
                  onClick={() => setInfoTopic('faqs')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setInfoTopic('shipping')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Shipping &amp; Delivery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setInfoTopic('returns')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Returns &amp; Refunds
                </button>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#8B0D0F] transition-colors"
                >
                  Contact Support
                </a>
              </li>
            </ul>
          </div>

          {/* About */}
          <div className="border-l border-[#DFDFDB] pl-5 sm:pl-9 min-w-0">
            <h3 className="font-serif-editorial text-[20px] sm:text-[26px] font-bold leading-tight text-[#17120E] mb-3">
              About
            </h3>
            <ul className="font-serif-editorial space-y-2.5 text-[14px] sm:text-[16.5px] leading-[1.3] text-[#261E18]">
              <li>
                <button
                  type="button"
                  onClick={() => setInfoTopic('story')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Our Story
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Stores
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setEnquiryType('printing')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setEnquiryType('wholesale')}
                  className="hover:text-[#8B0D0F] transition-colors text-left"
                >
                  Careers
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Horizontal Divider */}
        <div
          aria-hidden="true"
          className="mt-7 h-px w-full bg-[#DFDFDB]"
        />

        {/* Creator Credit Block */}
        <div className="pt-6 text-center max-w-[400px] mx-auto px-2">
          <p className="font-serif-editorial italic text-[16px] sm:text-[17.5px] text-[#241C16]">
            Made with love by
          </p>

          <p className="font-serif-editorial mt-1 text-[23px] sm:text-[26px] font-bold text-[#8B0D0F] inline-flex items-center justify-center gap-2 tracking-[-0.01em]">
            <span>Prithviraj Sherikar</span>
            <Heart
              className="w-[21px] h-[21px] text-[#8B0D0F] shrink-0"
              strokeWidth={1.85}
            />
          </p>

          <p className="font-serif-editorial mt-1.5 text-[13.5px] sm:text-[14.5px] leading-[1.38] text-[#241C16]">
            Contact for website and end to end automation services for any kind
            of business.
          </p>

          <a
            href="mailto:prithvisherikar59@gmail.com"
            className="font-serif-editorial mt-3.5 inline-flex items-center justify-center gap-2 text-[14.5px] sm:text-[16.5px] text-[#8B0D0F] hover:underline underline-offset-4 transition-colors break-all sm:break-normal"
          >
            <Mail className="w-[18px] h-[18px] shrink-0" strokeWidth={1.7} />
            <span>prithvisherikar59@gmail.com</span>
          </a>

          <div className="mt-4 flex justify-center">
            <PWAInstallButton variant="link" />
          </div>
        </div>
      </div>

      {/* Sculptural Bottom Curves */}
      <BottomDecorativeCurves />

      <StoreInfoModal
        topic={infoTopic}
        settings={settings}
        onClose={() => setInfoTopic(null)}
      />
    </footer>
  );
}
