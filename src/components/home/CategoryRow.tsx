import { ArrowRight } from 'lucide-react';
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
    customVisual: 'mobile',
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
        {/* Subtle studio surface shadow */}
        <ellipse cx="94" cy="128" rx="58" ry="12" fill="#DDD9D1" />
        <ellipse cx="78" cy="79" rx="34" ry="8" fill="#D8D4CB" />
        {/* Minimalist coiled charging cable */}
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
        {/* Cable tip */}
        <rect
          x="130"
          y="109"
          width="11"
          height="6"
          rx="1.5"
          fill="#C9C7C2"
        />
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
        {/* Wall adapter prongs */}
        <rect x="97" y="54" width="16" height="4" rx="1.5" fill="#B5B3AE" />
        <rect x="97" y="64" width="16" height="4" rx="1.5" fill="#B5B3AE" />
        {/* White charger body */}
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
        <path
          d="M50 62H98"
          stroke="#E4E1DA"
          strokeWidth="1.5"
        />
        {/* Subtle side USB slot */}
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
      className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-10 sm:pt-12 pb-8 sm:pb-10"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 mb-5 sm:mb-6">
        <h2
          id="shop-by-category-heading"
          className="font-display font-extrabold text-[24px] sm:text-[34px] leading-[1.08] tracking-[-0.03em] text-[#111110]"
        >
          Shop by category
        </h2>

        <button
          type="button"
          onClick={() => navigate('/categories')}
          className="inline-flex items-center gap-1.5 text-[13.5px] sm:text-[14.5px] font-semibold text-[#C22719] hover:text-[#A61F13] transition-colors whitespace-nowrap shrink-0"
        >
          <span>View all {categories.length || 16} categories</span>
          <ArrowRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5 sm:gap-4">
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
            <p className="mt-2.5 text-[13px] sm:text-[13.5px] font-semibold leading-[1.28] text-[#141413] group-hover:text-[#C22719] transition-colors">
              {tile.label}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
