import { ArrowRight } from 'lucide-react';
import { DEPARTMENT_VISUAL_MAP } from '../../data/departmentMeta';
import { useStore } from '../../context/StoreContext';
import { ProductImage } from '../common/ProductImage';

interface CategoryTile {
  label: string;
  slug: string;
  image: string;
  imageClassName?: string;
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
      <div className="flex items-center justify-between gap-2 sm:gap-4 mb-5 sm:mb-6">
        <h2
          id="shop-by-category-heading"
          className="font-display font-extrabold text-[clamp(22px,6.6vw,26px)] sm:text-[34px] leading-[1.08] tracking-[-0.03em] text-[#111110]"
        >
          Shop by category
        </h2>

        <button
          type="button"
          onClick={() => navigate('/categories')}
          className="inline-flex items-center gap-1.5 text-[13.5px] sm:text-[14.5px] font-semibold text-[#C22719] hover:text-[#A61F13] transition-colors whitespace-nowrap shrink-0"
        >
          <span>View all<span className="max-sm:sr-only"> {categories.length || 16} categories</span></span>
          <ArrowRight className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>

      <div className="grid items-start grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5 sm:gap-4">
        {HOMEPAGE_CATEGORY_TILES.map((tile) => (
          <button
            key={tile.slug}
            type="button"
            onClick={() => handleTileClick(tile)}
            className="group text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C22719]"
          >
            <div className="aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none">
              <ProductImage
                src={tile.image}
                alt={tile.label}
                className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
                  tile.imageClassName || ''
                }`}
              />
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
