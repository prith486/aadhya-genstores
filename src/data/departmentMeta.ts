export interface DepartmentVisualMeta {
  slug: string;
  navLabel?: string;
  title: string;
  heroTitle: string;
  subtitle: string;
  heroTagline: string;
  image: string;
  bannerImage?: string;
  imageClassName?: string;
  serviceModal?: 'printing' | 'gifts';
}

export const DEPARTMENT_VISUAL_META: DepartmentVisualMeta[] = [
  {
    slug: 'bangles-fashion-accessories',
    navLabel: 'Fashion',
    title: 'Bangles & Fashion Accessories',
    heroTitle: 'Bangles & accessories',
    subtitle: 'Bangles, hair accessories',
    heroTagline: 'Finishing touches for every occasion.',
    image: '/assets/aistudio/page_050_b0c766d2.webp',
    bannerImage: '/src/assets/images/banner_bangles_accessories_1797838346911.jpg',
  },
  {
    slug: 'beauty-personal-care',
    navLabel: 'Beauty',
    title: 'Beauty & Personal Care',
    heroTitle: 'Beauty & personal care',
    subtitle: 'Skincare, haircare',
    heroTagline: 'Gentle everyday skincare, haircare & grooming.',
    image: '/src/assets/images/cat_beauty_minimalist_1797837462271.jpg',
  },
  {
    slug: 'daily-home-hygiene',
    navLabel: 'Home essentials',
    title: 'Daily Home Needs & Hygiene',
    heroTitle: 'Daily home & hygiene',
    subtitle: 'Toiletries, cleaning essentials',
    heroTagline: 'Practical essentials for a clean, calm home.',
    image: '/src/assets/images/cat_daily_essentials_1797837467620.jpg',
  },
  {
    slug: 'pooja-devotional-items',
    navLabel: 'Pooja',
    title: 'Pooja & Devotional Items',
    heroTitle: 'Pooja & devotional',
    subtitle: 'Idols, diyas, incense',
    heroTagline: 'Sacred festival kits, mukhotas & daily pooja needs.',
    image: '/assets/aistudio/page_199_efdf9c71.webp',
  },
  {
    slug: 'groceries-masala-snacks',
    title: 'Groceries, Masala & Snacks',
    heroTitle: 'Groceries & snacks',
    subtitle: 'Atta, spices, namkeen',
    heroTagline: 'Everyday pantry staples, spices & family snacks.',
    image: '/src/assets/images/cat_groceries_jars_1797837467694.jpg',
  },
  {
    slug: 'stationery-writing-materials',
    navLabel: 'Stationery',
    title: 'Stationery & Writing Materials',
    heroTitle: 'Stationery & writing',
    subtitle: 'Pens, notebooks',
    heroTagline: 'Pens, pouches & study essentials for school and work.',
    image: '/assets/aistudio/page_057_37bdefc9.webp',
  },
  {
    slug: 'paper-books-office-supplies',
    title: 'Paper, Books & Office Supplies',
    heroTitle: 'Paper & office supplies',
    subtitle: 'Books, files & folders',
    heroTagline: 'Folders, notebooks & everyday desk organization.',
    image: '/assets/aistudio/page_080_80155dd8.webp',
  },
  {
    slug: 'arts-crafts-school-projects',
    title: 'Arts, Crafts & School Projects',
    heroTitle: 'Arts, crafts & projects',
    subtitle: 'Craft supplies, project kits',
    heroTagline: 'Colours, craft papers & project supplies.',
    image: '/src/assets/images/dept_arts_crafts_1797838047913.jpg',
  },
  {
    slug: 'printing-xerox-document-services',
    title: 'Printing, Xerox & Documents',
    heroTitle: 'Printing & Xerox',
    subtitle: 'Print, copy, scan',
    heroTagline: 'Quick B&W/colour prints, copies, scans & binding.',
    image: '/src/assets/images/promo_print_xerox_1797837468066.jpg',
    serviceModal: 'printing',
  },
  {
    slug: 'customized-gifts-photo-printing',
    title: 'Customized Gifts & Photo Printing',
    heroTitle: 'Customized gifts',
    subtitle: 'Custom mugs, photo gifts',
    heroTagline: 'Personalized photo mugs, frames & keepsakes.',
    image: '/src/assets/images/promo_custom_mug_1797837465637.jpg',
    serviceModal: 'gifts',
  },
  {
    slug: 'tailoring-sewing-accessories',
    title: 'Tailoring & Sewing Accessories',
    heroTitle: 'Tailoring & sewing',
    subtitle: 'Threads, needles',
    heroTagline: 'Threads, buttons, needles & everyday mending tools.',
    image: '/src/assets/images/dept_tailoring_sewing_1797838048382.jpg',
  },
  {
    slug: 'mobile-accessories-electronics',
    title: 'Mobile Accessories & Electronics',
    heroTitle: 'Mobile accessories',
    subtitle: 'Chargers, cables',
    heroTagline: 'Chargers, cables, earphones & everyday tech.',
    image: '/src/assets/images/dept_mobile_accessories_1797838047497.jpg',
  },
  {
    slug: 'household-utility-products',
    title: 'Household & Utility Products',
    heroTitle: 'Household & utility',
    subtitle: 'Storage, kitchen & utility',
    heroTagline: 'Storage bins, bottles & practical home utility.',
    image: '/src/assets/images/dept_household_utility_1797838047339.jpg',
  },
  {
    slug: 'childrens-toys-educational',
    title: "Children's Toys & Learning",
    heroTitle: "Toys & learning",
    subtitle: 'Toys, educational games',
    heroTagline: 'Playful toys and hands-on learning sets.',
    image: '/src/assets/images/dept_childrens_toys_1797838047550.jpg',
  },
  {
    slug: 'gift-wrapping-celebrations',
    title: 'Gift Wrapping & Celebrations',
    heroTitle: 'Gift wrapping & party',
    subtitle: 'Wrapping paper, ribbons',
    heroTagline: 'Papers, ribbons, bags & celebration trimmings.',
    image: '/src/assets/images/promo_custom_mug_1797837465637.jpg',
    imageClassName: 'object-[94%_40%] scale-[1.7]',
  },
  {
    slug: 'festival-traditional-products',
    title: 'Festival & Traditional Products',
    heroTitle: 'Festival & traditional',
    subtitle: 'Toran, rakhi & festive decor',
    heroTagline: 'Torans, rakhis & seasonal celebration decor.',
    image: '/src/assets/images/dept_festival_traditional_1797838048404.jpg',
  },
];

export const DEPARTMENT_VISUAL_MAP: Record<string, DepartmentVisualMeta> =
  Object.fromEntries(DEPARTMENT_VISUAL_META.map((d) => [d.slug, d]));
