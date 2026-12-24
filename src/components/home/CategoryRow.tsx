import {
  ArrowRight,
  CircleEllipsis,
  Gift,
  PencilRuler,
  ShoppingBag,
} from 'lucide-react';
import { DEPARTMENT_VISUAL_MAP } from '../../data/departmentMeta';
import { useStore } from '../../context/StoreContext';
import { ProductImage } from '../common/ProductImage';

interface CategoryTile {
  label: string;
  slug: string;
  image?: string;
  imageClassName?: string;
  customVisual?: 'mobile';
}

const HOMEPAGE_CATEGORY_TILES: CategoryTile[] = [
  {
    label: 'Bangles & accessories',
    slug: 'bangles-fashion-accessories',
    image: '/assets/aistudio/page_050_b0c766d2.webp',
  },
  {
    label: 'Beauty',
    slug: 'beauty-personal-care',
    image: '/src/assets/images/cat_beauty_minimalist_1797837462271.jpg',
  },
  {
    label: 'Daily essentials',
    slug: 'daily-home-hygiene',
    image: '/src/assets/images/cat_daily_essentials_1797837467620.jpg',
  },
  {
    label: 'Pooja',
    slug: 'pooja-devotional-items',
    image: '/assets/aistudio/page_199_efdf9c71.webp',
  },
  {
    label: 'Groceries',
    slug: 'groceries-masala-snacks',
    image: '/src/assets/images/cat_groceries_jars_1797837467694.jpg',
  },
  {
    label: 'Stationery',
    slug: 'stationery-writing-materials',
    image: '/assets/aistudio/page_057_37bdefc9.webp',
  },
  {
    label: 'Gifts',
    slug: 'customized-gifts-photo-printing',
    image: '/src/assets/images/promo_custom_mug_1797837465637.jpg',
    imageClassName: 'object-[92%_42%] scale-[1.6]',
  },
  {
    label: 'Mobile accessories',
    slug: 'mobile-accessories-electronics',
    image: DEPARTMENT_VISUAL_MAP['mobile-accessories-electronics'].image,
  },
];

const MOBILE_ICON_CATEGORIES = [
  {
    label: 'Bangles',
    icon: ShoppingBag,
    to: '/categories/bangles-fashion-accessories',
  },
  {
    label: 'Gifts',
    icon: Gift,
    to: '/categories/customized-gifts-photo-printing',
  },
  {
    label: 'Stationery',
    icon: PencilRuler,
    to: '/categories/stationery-writing-materials',
  },
  {
    label: 'More',
    icon: CircleEllipsis,
    to: '/categories',
  },
];

function MobileAccessoryStudioTile() {
  return (
    <div
      className="w-full h-full bg-[#EFECE7] flex items-center justify-center"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 180 180"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <ellipse cx="94" cy="128" rx="58" ry="12" fill="#DDD9D1" />
        <ellipse cx="78" cy="79" rx="34" ry="8" fill="#D8D4CB" />
        <rect
          x="52"
          y="96"
          width="82"
          height="32"
          rx="16"
          fill="#FAF9F7"
          stroke="#C8C4BC"
          strokeWidth="2.5"
        />
        <rect
          x="58"
          y="102"
          width="70"
          height="20"
          rx="10"
          fill="#EFEDE8"
          stroke="#D3CFC7"
          strokeWidth="2"
        />
        <rect
          x="65"
          y="108"
          width="56"
          height="8"
          rx="4"
          fill="#FAF9F7"
          stroke="#D3CFC7"
          strokeWidth="1.5"
        />
        <rect x="130" y="109" width="11" height="6" rx="1.5" fill="#C9C7C2" />
        <rect
          x="118"
          y="107"
          width="13"
          height="10"
          rx="2"
          fill="#FAF9F7"
          stroke="#C8C4BC"
          strokeWidth="1.5"
        />
        <rect x="97" y="54" width="16" height="4" rx="1.5" fill="#B5B3AE" />
        <rect x="97" y="64" width="16" height="4" rx="1.5" fill="#B5B3AE" />
        <rect
          x="49"
          y="46"
          width="50"
          height="32"
          rx="5"
          fill="#FCFCFA"
          stroke="#CFCBC3"
          strokeWidth="2"
        />
        <path d="M50 62H98" stroke="#E4E1DA" strokeWidth="1.5" />
        <rect x="57" y="58" width="9" height="4" rx="1" fill="#D5D2CA" />
      </svg>
    </div>
  );
}

export function CategoryRow() {
  const { categories, navigate } = useStore();

  const handleTileClick = (tile: CategoryTile) => {
    navigate(`/categories/${tile.slug}`);
  };

  return (
    <section
      aria-labelledby="shop-by-category-heading"
      className="w-full bg-white md:bg-white"
    >
      {/* Mobile-only Shop by Category (4 spacious single-line icon cards) */}
      <div className="md:hidden px-4 pt-4 pb-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif-editorial text-[22px] min-[380px]:text-[24px] min-[420px]:text-[26px] leading-tight tracking-[-0.02em] font-medium text-[#1A1612]">
            Shop by category
          </h2>

          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="inline-flex items-center gap-1 text-[12.5px] min-[400px]:text-[13.5px] font-semibold text-[#8E1616] whitespace-nowrap shrink-0"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
          </button>
        </div>

        {/* 4 spacious single-line icon cards */}
        <div className="mt-3.5 grid grid-cols-4 gap-2 min-[380px]:gap-2.5">
          {MOBILE_ICON_CATEGORIES.map(({ label, icon: Icon, to }) => (
            <button
              key={label}
              type="button"
              onClick={() => navigate(to)}
              className="group min-w-0 bg-[#FAFAFA] border border-[#E5E5E2] hover:border-[#BDBDB8] rounded-[14px] py-3.5 min-[380px]:py-4 px-1 flex flex-col items-center justify-center gap-2 text-center transition-all active:scale-95"
            >
              <Icon
                className="w-[22px] h-[22px] min-[380px]:w-[23px] min-[380px]:h-[23px] text-[#1D1916] group-hover:text-[#8E1616] transition-colors shrink-0"
                strokeWidth={1.65}
              />
              <span className="max-w-full truncate text-[10px] min-[360px]:text-[11px] min-[400px]:text-[12px] font-medium text-[#2A241E] leading-tight">
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Desktop / Tablet: original 8-column square photo grid (unchanged) */}
      <div className="hidden md:block max-w-[1440px] mx-auto px-8 lg:px-10 pt-12 pb-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 mb-6">
          <h2
            id="shop-by-category-heading"
            className="font-display font-extrabold text-[34px] leading-[1.08] tracking-[-0.03em] text-[#111110]"
          >
            Shop by category
          </h2>

          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#C22719] hover:text-[#A61F13] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View all {categories.length || 16} categories</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="grid grid-cols-4 lg:grid-cols-8 gap-4">
          {HOMEPAGE_CATEGORY_TILES.map((tile) => (
            <button
              key={tile.slug}
              type="button"
              onClick={() => handleTileClick(tile)}
              className="group text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
            >
              <div className="aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none">
                {tile.customVisual === 'mobile' ? (
                  <div className="w-full h-full transition-transform duration-300 group-hover:scale-[1.04]">
                    <MobileAccessoryStudioTile />
                  </div>
                ) : (
                  <ProductImage
                    src={tile.image}
                    alt={tile.label}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
                      tile.imageClassName || ''
                    }`}
                  />
                )}
              </div>
              <p className="mt-2.5 text-[13.5px] font-semibold leading-[1.28] text-[#141413] group-hover:text-[#C22719] transition-colors">
                {tile.label}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function MobileConvenienceBanner() {
  const { navigate } = useStore();

  return (
    <section
      aria-label="Store convenience highlight"
      className="md:hidden w-full bg-white border-t border-[#E8E8E4] border-b border-b-[#E8E8E4] px-4 py-5"
    >
      <button
        type="button"
        onClick={() => navigate('/categories/stationery-writing-materials')}
        className="group relative w-full h-[112px] min-[400px]:h-[120px] rounded-[16px] overflow-hidden border border-[#E5E5E2] text-left block active:scale-[0.99] transition-transform"
        aria-label="Small store. Big convenience. Browse stationery"
      >
        <img
          src="/src/assets/images/mobile_promo_pens_1797937688558.jpg"
          alt="Ceramic pen holder with minimalist black and gold pens"
          className="absolute inset-0 w-full h-full object-cover object-right transition-transform duration-500 group-hover:scale-[1.03]"
        />

        {/* Sculpted burgundy curve + fine antique gold edge */}
        <svg
          viewBox="0 0 360 116"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path d="M0 0 H156 C184 32 198 72 204 116 H0 Z" fill="#8B0D0F" />
          <path
            d="M170 0 C196 34 210 74 218 116"
            fill="none"
            stroke="#C9A567"
            strokeWidth="1.2"
            opacity="0.72"
          />
        </svg>

        <div className="relative z-10 h-full flex flex-col justify-center px-5 max-w-[60%]">
          <p className="font-serif-editorial text-[20px] min-[400px]:text-[22px] leading-[1.08] font-medium text-white tracking-[-0.015em]">
            Small store.
            <br />
            Big convenience.
          </p>
          <span
            className="mt-2.5 w-9 h-[1.5px] bg-[#E3C9A3]/80 rounded-full"
            aria-hidden="true"
          />
        </div>
      </button>
    </section>
  );
}
