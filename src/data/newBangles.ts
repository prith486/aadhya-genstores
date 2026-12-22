import type { Product, ProductVariant } from '../types/store';

const BANGLES_CATEGORY_ID = 1;
const BANGLES_CATEGORY_NAME = 'Bangles and Fashion Accessories';
const BANGLES_CATEGORY_SLUG = 'bangles-fashion-accessories';

const PLAIN_GLASS_SUBCAT = {
  id: 2,
  slug: 'bangles-fashion-accessories-1',
  name: 'Plain Glass Bangles',
};

const METAL_MATTE_SUBCAT = {
  id: 3,
  slug: 'bangles-fashion-accessories-2',
  name: 'Metal & Matte Bangles',
};

const SIZE_LIST = ['2.2', '2.4', '2.6', '2.8'] as const;

function makeSizeVariants(
  baseId: number,
  sku: string,
  colour: string,
  mrp: number,
  sellingPrice: number
): ProductVariant[] {
  return SIZE_LIST.map((size, idx) => ({
    id: baseId * 10 + idx + 1,
    sku: `${sku}-${size.replace('.', '')}`,
    title: `Pack of 12 · Size ${size}`,
    colour,
    size,
    model_name: null,
    capacity: null,
    weight: null,
    pack_quantity: 12,
    mrp,
    selling_price: sellingPrice,
    wholesale_price: null,
    available_stock: 0,
    price_status: 'configured',
  }));
}

function makeColourVariants(
  baseId: number,
  sku: string,
  colours: string[],
  mrp: number,
  sellingPrice: number,
  sizeNote: string | null = null
): ProductVariant[] {
  return colours.map((colour, idx) => ({
    id: baseId * 10 + idx + 1,
    sku: `${sku}-${String(idx + 1).padStart(2, '0')}`,
    title: `Pack of 12 · ${colour}`,
    colour,
    size: sizeNote,
    model_name: null,
    capacity: null,
    weight: null,
    pack_quantity: 12,
    mrp,
    selling_price: sellingPrice,
    wholesale_price: null,
    available_stock: 0,
    price_status: 'configured',
  }));
}

function baseFields(
  id: number,
  name: string,
  slug: string,
  sku: string,
  subcat: { id: number; slug: string; name: string },
  mrp: number,
  sellingPrice: number,
  packSize: string,
  unit: string,
  shortDescription: string,
  description: string,
  colour: string,
  size: string,
  priceNote: string,
  brandName: string | null = null
): Omit<Product, 'images' | 'variants'> {
  const discountAmount = Math.max(0, mrp - sellingPrice);
  const discountPercentage = mrp > 0 ? Math.round((discountAmount / mrp) * 100) : 0;

  return {
    id,
    name,
    slug,
    sku,
    category_id: BANGLES_CATEGORY_ID,
    category_name: BANGLES_CATEGORY_NAME,
    category_slug: BANGLES_CATEGORY_SLUG,
    brand_id: null,
    brand_name: brandName,
    short_description: shortDescription,
    description,
    product_type: 'physical',
    track_inventory: true,
    is_customizable: false,
    mrp,
    online_reference_price: null,
    selling_price: sellingPrice,
    wholesale_price: null,
    discount_percentage: discountPercentage,
    gst_rate: 3,
    model_number: null,
    pack_size: packSize,
    country_of_origin: 'India',
    source_name: 'Client Store Catalogue Upload',
    source_url: null,
    price_verified_at: '2026-12-22',
    image_rights_status: 'client_provided',
    verification_status: 'verified',
    publication_status: 'published',
    unit_of_measurement: unit,
    min_order_qty: 1,
    wholesale_min_qty: 10,
    warranty_info: null,
    status: 'active',
    is_featured: true,
    is_trending: true,
    is_deal_of_day: true,
    rating_avg: 0,
    rating_count: 0,
    in_stock: false,
    available_stock: 0,
    specifications: {
      colour,
      size,
      pack_size: packSize,
      price_status: priceNote,
    },
    subcategory_id: subcat.id,
    subcategory_slug: subcat.slug,
    subcategory_name: subcat.name,
    discount_amount: discountAmount,
    price_status: 'configured',
    currency: 'INR',
  };
}

export const NEW_BANGLE_PRODUCTS: Product[] = [
  // 1. Premium Metal Bangle — Silver Ribbed
  {
    ...baseFields(
      515,
      'Premium Metal Bangle - Silver Ribbed',
      'premium-metal-bangle-silver-ribbed-afgs-new-001',
      'AFGS-NEW-001',
      METAL_MATTE_SUBCAT,
      200,
      160,
      '1 Full Roll',
      'roll',
      'Metal & Matte Bangles | Silver ribbed metallic bangle roll — MRP ₹200, Offer ₹160 (20% off)',
      'Premium silver ribbed metal bangle full roll from K Jio Bangles (Roop Laxmi Bangles). Fine grooved metallic finish ideal for pairing with glass bangles, festive stacks, and everyday ethnic wear.',
      'Silver',
      '',
      'Offer price after 20% discount (MRP ₹200)',
      'K Jio Bangles'
    ),
    images: [
      {
        id: 51501,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_10.12.29_AM_a2130f90.jpeg',
        alt_text: 'Premium Metal Bangle Silver Ribbed roll — ₹160 after 20% discount',
        is_primary: true,
      },
    ],
    variants: [
      {
        id: 5151,
        sku: 'AFGS-NEW-001',
        title: '1 Full Roll · Silver Ribbed',
        colour: 'Silver',
        size: null,
        model_name: null,
        capacity: null,
        weight: null,
        pack_quantity: 1,
        mrp: 200,
        selling_price: 160,
        wholesale_price: null,
        available_stock: 0,
        price_status: 'configured',
      },
    ],
  },

  // 2. Premium Metal Bangle — Silver Glitter
  {
    ...baseFields(
      516,
      'Premium Metal Bangle - Silver Glitter',
      'premium-metal-bangle-silver-glitter-afgs-new-002',
      'AFGS-NEW-002',
      METAL_MATTE_SUBCAT,
      200,
      160,
      '1 Full Roll',
      'roll',
      'Metal & Matte Bangles | Silver sparkle glitter bangle roll — MRP ₹200, Offer ₹160 (20% off)',
      'Premium silver glitter metal bangle full roll from K Jio Bangles (Roop Laxmi Bangles). Textured shimmer finish designed for bridal, festive, and party bangle stacks.',
      'Silver Glitter',
      '',
      'Offer price after 20% discount (MRP ₹200)',
      'K Jio Bangles'
    ),
    images: [
      {
        id: 51601,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_10.12.30_AM_26015c38.jpeg',
        alt_text: 'Premium Metal Bangle Silver Glitter roll — ₹160 after 20% discount',
        is_primary: true,
      },
    ],
    variants: [
      {
        id: 5161,
        sku: 'AFGS-NEW-002',
        title: '1 Full Roll · Silver Glitter',
        colour: 'Silver Glitter',
        size: null,
        model_name: null,
        capacity: null,
        weight: null,
        pack_quantity: 1,
        mrp: 200,
        selling_price: 160,
        wholesale_price: null,
        available_stock: 0,
        price_status: 'configured',
      },
    ],
  },

  // 3. Premium Rain Drops Bangles Stone Line — Royal Blue
  {
    ...baseFields(
      517,
      'Premium Rain Drops Bangles Stone Line - Royal Blue',
      'premium-rain-drops-bangles-stone-line-royal-blue-afgs-new-003',
      'AFGS-NEW-003',
      PLAIN_GLASS_SUBCAT,
      230,
      170,
      'Pack of 12',
      'pack',
      'Pack of 12 translucent royal blue rain drops glass bangles with gold-bead stone lines — Offer ₹170 (MRP ₹230)',
      'Premium Rain Drops glass bangles in Royal Blue featuring delicate white stone and gold bead detailing across all 12 bangles. Available in single-colour packs of 12.',
      'Royal Blue',
      '',
      'Special price ₹170 (MRP ₹230)'
    ),
    images: [
      {
        id: 51701,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.07_AM__1__b0fea104.jpeg',
        alt_text: 'Premium Rain Drops Bangles Royal Blue pack of 12',
        is_primary: true,
      },
      {
        id: 51702,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.07_AM_cbdcd044.jpeg',
        alt_text: 'Available colours chart — 8 single colour packs of 12',
        is_primary: false,
      },
    ],
    variants: [
      {
        id: 5171,
        sku: 'AFGS-NEW-003',
        title: 'Pack of 12 · Royal Blue',
        colour: 'Royal Blue',
        size: null,
        model_name: null,
        capacity: null,
        weight: null,
        pack_quantity: 12,
        mrp: 230,
        selling_price: 170,
        wholesale_price: null,
        available_stock: 0,
        price_status: 'configured',
      },
    ],
  },

  // 4. Premium Rain Drops Bangles Stone Line — Magenta Pink
  {
    ...baseFields(
      518,
      'Premium Rain Drops Bangles Stone Line - Magenta Pink',
      'premium-rain-drops-bangles-stone-line-magenta-pink-afgs-new-004',
      'AFGS-NEW-004',
      PLAIN_GLASS_SUBCAT,
      230,
      170,
      'Pack of 12',
      'pack',
      'Pack of 12 vibrant magenta pink rain drops glass bangles with gold-bead stone lines — Offer ₹170 (MRP ₹230)',
      'Premium Rain Drops glass bangles in Magenta Pink featuring shimmering stone and gold bead strips across a full pack of 12. Lightweight and festive for daily or occasion wear.',
      'Magenta Pink',
      '',
      'Special price ₹170 (MRP ₹230)'
    ),
    images: [
      {
        id: 51801,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.07_AM__2__a8f89ade.jpeg',
        alt_text: 'Premium Rain Drops Bangles Magenta Pink pack of 12',
        is_primary: true,
      },
      {
        id: 51802,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.06_AM__1__d0149dd2.jpeg',
        alt_text: 'Premium Rain Drops Bangles Magenta Pink close-up display',
        is_primary: false,
      },
      {
        id: 51803,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.07_AM_cbdcd044.jpeg',
        alt_text: 'Available colours chart — 8 single colour packs of 12',
        is_primary: false,
      },
      {
        id: 51804,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_8.22.04_PM__1__a16f9915.jpeg',
        alt_text: 'Premium Rain Drops Bangles Magenta Pink in-hand view',
        is_primary: false,
      },
    ],
    variants: [
      {
        id: 5181,
        sku: 'AFGS-NEW-004',
        title: 'Pack of 12 · Magenta Pink',
        colour: 'Magenta Pink',
        size: null,
        model_name: null,
        capacity: null,
        weight: null,
        pack_quantity: 12,
        mrp: 230,
        selling_price: 170,
        wholesale_price: null,
        available_stock: 0,
        price_status: 'configured',
      },
    ],
  },

  // 5. Premium Rain Drops Bangles Stone Line — Emerald Green
  {
    ...baseFields(
      519,
      'Premium Rain Drops Bangles Stone Line - Emerald Green',
      'premium-rain-drops-bangles-stone-line-emerald-green-afgs-new-005',
      'AFGS-NEW-005',
      PLAIN_GLASS_SUBCAT,
      230,
      170,
      'Pack of 12',
      'pack',
      'Pack of 12 emerald green rain drops glass bangles with gold-bead stone lines — Offer ₹170 (MRP ₹230)',
      'Premium Rain Drops glass bangles in rich Emerald Green lined with sparkling stones and fine gold beads. Ideal for weddings, festivals, and traditional sarees.',
      'Emerald Green',
      '',
      'Special price ₹170 (MRP ₹230)'
    ),
    images: [
      {
        id: 51901,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.06_AM_2f1df110.jpeg',
        alt_text: 'Premium Rain Drops Bangles Emerald Green pack of 12',
        is_primary: true,
      },
      {
        id: 51902,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.07_AM_cbdcd044.jpeg',
        alt_text: 'Available colours chart — 8 single colour packs of 12',
        is_primary: false,
      },
    ],
    variants: [
      {
        id: 5191,
        sku: 'AFGS-NEW-005',
        title: 'Pack of 12 · Emerald Green',
        colour: 'Emerald Green',
        size: null,
        model_name: null,
        capacity: null,
        weight: null,
        pack_quantity: 12,
        mrp: 230,
        selling_price: 170,
        wholesale_price: null,
        available_stock: 0,
        price_status: 'configured',
      },
    ],
  },

  // 6. Premium Rain Drops Bangles Faceted Cut — Amber Gold
  {
    ...baseFields(
      520,
      'Premium Rain Drops Bangles Faceted Cut - Amber Gold',
      'premium-rain-drops-bangles-faceted-cut-amber-gold-afgs-new-006',
      'AFGS-NEW-006',
      PLAIN_GLASS_SUBCAT,
      250,
      180,
      'Pack of 12',
      'pack',
      'Pack of 12 diamond-cut faceted amber gold glass bangles with gold beads — Sizes 2.2, 2.4, 2.6, 2.8 · Offer ₹180 (MRP ₹250)',
      'Faceted mirror-cut Premium Rain Drops glass bangles in warm Amber Gold accented with delicate gold beads and stones. Pack of 12 available in sizes 2.2, 2.4, 2.6, and 2.8.',
      'Amber Gold',
      '2.2 / 2.4 / 2.6 / 2.8',
      'Offer price ₹180 (MRP ₹250)'
    ),
    images: [
      {
        id: 52001,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.08_AM_5eae4044.jpeg',
        alt_text: 'Premium Rain Drops Bangles Faceted Cut Amber Gold pack of 12',
        is_primary: true,
      },
      {
        id: 52002,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.08_AM__1__d204bf38.jpeg',
        alt_text: 'Faceted Rain Drops Bangles — 6 colour shade chart',
        is_primary: false,
      },
    ],
    variants: makeSizeVariants(520, 'AFGS-NEW-006', 'Amber Gold', 250, 180),
  },

  // 7. Premium Rain Drops Bangles Faceted Cut — Emerald Green
  {
    ...baseFields(
      521,
      'Premium Rain Drops Bangles Faceted Cut - Emerald Green',
      'premium-rain-drops-bangles-faceted-cut-emerald-green-afgs-new-007',
      'AFGS-NEW-007',
      PLAIN_GLASS_SUBCAT,
      250,
      180,
      'Pack of 12',
      'pack',
      'Pack of 12 diamond-cut faceted emerald green glass bangles with gold beads — Sizes 2.2, 2.4, 2.6, 2.8 · Offer ₹180 (MRP ₹250)',
      'Faceted mirror-cut Premium Rain Drops glass bangles in deep Emerald Green accented with sparkling stones and gold beadwork. Pack of 12 available in sizes 2.2, 2.4, 2.6, and 2.8.',
      'Emerald Green',
      '2.2 / 2.4 / 2.6 / 2.8',
      'Offer price ₹180 (MRP ₹250)'
    ),
    images: [
      {
        id: 52101,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.05_AM_fb8d1aa4.jpeg',
        alt_text: 'Premium Rain Drops Bangles Faceted Cut Emerald Green pack of 12',
        is_primary: true,
      },
      {
        id: 52102,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.08_AM__1__d204bf38.jpeg',
        alt_text: 'Faceted Rain Drops Bangles — 6 colour shade chart',
        is_primary: false,
      },
    ],
    variants: makeSizeVariants(521, 'AFGS-NEW-007', 'Emerald Green', 250, 180),
  },

  // 8. Premium Rain Drops Bangles Faceted Cut — Ruby Red
  {
    ...baseFields(
      522,
      'Premium Rain Drops Bangles Faceted Cut - Ruby Red',
      'premium-rain-drops-bangles-faceted-cut-ruby-red-afgs-new-008',
      'AFGS-NEW-008',
      PLAIN_GLASS_SUBCAT,
      250,
      180,
      'Pack of 12',
      'pack',
      'Pack of 12 diamond-cut faceted ruby red glass bangles with gold beads — Sizes 2.2, 2.4, 2.6, 2.8 · Offer ₹180 (MRP ₹250)',
      'Faceted mirror-cut Premium Rain Drops glass bangles in deep Ruby Red / Maroon accented with shimmering stones and gold beadwork. Pack of 12 available in sizes 2.2, 2.4, 2.6, and 2.8.',
      'Ruby Red',
      '2.2 / 2.4 / 2.6 / 2.8',
      'Offer price ₹180 (MRP ₹250)'
    ),
    images: [
      {
        id: 52201,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.05_AM__1__4aa1a3d7.jpeg',
        alt_text: 'Premium Rain Drops Bangles Faceted Cut Ruby Red pack of 12 with size info',
        is_primary: true,
      },
      {
        id: 52202,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.05_AM__2__8b11d6fc.jpeg',
        alt_text: 'Premium Rain Drops Bangles Faceted Cut Ruby Red close-up',
        is_primary: false,
      },
      {
        id: 52203,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.08_AM__1__d204bf38.jpeg',
        alt_text: 'Faceted Rain Drops Bangles — 6 colour shade chart',
        is_primary: false,
      },
    ],
    variants: makeSizeVariants(522, 'AFGS-NEW-008', 'Ruby Red', 250, 180),
  },

  // 9. Premium Rain Drops Bangles Cluster Stone — Wine Maroon
  {
    ...baseFields(
      523,
      'Premium Rain Drops Bangles Cluster Stone - Wine Maroon',
      'premium-rain-drops-bangles-cluster-stone-wine-maroon-afgs-new-009',
      'AFGS-NEW-009',
      PLAIN_GLASS_SUBCAT,
      250,
      180,
      'Pack of 12',
      'pack',
      'Pack of 12 wine maroon glass bangles with gold cluster stone motifs — Sizes 2.2, 2.4, 2.6, 2.8 · Offer ₹180 (MRP ₹250)',
      'Premium Rain Drops glass bangles in rich Wine Maroon decorated with oval gold cluster stone motifs. Pack of 12 available in sizes 2.2, 2.4, 2.6, and 2.8.',
      'Wine Maroon',
      '2.2 / 2.4 / 2.6 / 2.8',
      'Offer price ₹180 (MRP ₹250)'
    ),
    images: [
      {
        id: 52301,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.04_AM__1__8d2f2b77.jpeg',
        alt_text: 'Premium Rain Drops Bangles Cluster Stone Wine Maroon pack of 12',
        is_primary: true,
      },
      {
        id: 52302,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_8.22.01_PM__1__481b5709.jpeg',
        alt_text: 'Premium Rain Drops Bangles Cluster Stone Wine Maroon close-up in hand',
        is_primary: false,
      },
    ],
    variants: makeSizeVariants(523, 'AFGS-NEW-009', 'Wine Maroon', 250, 180),
  },

  // 10. Premium Rain Drops Bangles Cluster Stone — Emerald Green
  {
    ...baseFields(
      524,
      'Premium Rain Drops Bangles Cluster Stone - Emerald Green',
      'premium-rain-drops-bangles-cluster-stone-emerald-green-afgs-new-010',
      'AFGS-NEW-010',
      PLAIN_GLASS_SUBCAT,
      250,
      180,
      'Pack of 12',
      'pack',
      'Pack of 12 emerald green glass bangles with gold cluster stone motifs — Sizes 2.2, 2.4, 2.6, 2.8 · Offer ₹180 (MRP ₹250)',
      'Premium Rain Drops glass bangles in glossy Emerald Green adorned with shimmering oval cluster stones. Pack of 12 available in sizes 2.2, 2.4, 2.6, and 2.8.',
      'Emerald Green',
      '2.2 / 2.4 / 2.6 / 2.8',
      'Offer price ₹180 (MRP ₹250)'
    ),
    images: [
      {
        id: 52401,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.04_AM_25a254b9.jpeg',
        alt_text: 'Premium Rain Drops Bangles Cluster Stone Emerald Green pack of 12',
        is_primary: true,
      },
    ],
    variants: makeSizeVariants(524, 'AFGS-NEW-010', 'Emerald Green', 250, 180),
  },

  // 11. Premium Rain Drops Bangles Cluster Stone — Amber Brown
  {
    ...baseFields(
      525,
      'Premium Rain Drops Bangles Cluster Stone - Amber Brown',
      'premium-rain-drops-bangles-cluster-stone-amber-brown-afgs-new-011',
      'AFGS-NEW-011',
      PLAIN_GLASS_SUBCAT,
      250,
      180,
      'Pack of 12',
      'pack',
      'Pack of 12 amber brown glass bangles with gold cluster stone motifs — Sizes 2.2, 2.4, 2.6, 2.8 · Offer ₹180 (MRP ₹250)',
      'Premium Rain Drops glass bangles in translucent Amber Brown finished with sparkling cluster stone motifs. Pack of 12 available in sizes 2.2, 2.4, 2.6, and 2.8.',
      'Amber Brown',
      '2.2 / 2.4 / 2.6 / 2.8',
      'Offer price ₹180 (MRP ₹250)'
    ),
    images: [
      {
        id: 52501,
        url: '/assets/aistudio/bangle_img_42cfc9eb.jpeg',
        alt_text: 'Premium Rain Drops Bangles Cluster Stone Amber Brown pack of 12',
        is_primary: true,
      },
    ],
    variants: makeSizeVariants(525, 'AFGS-NEW-011', 'Amber Brown', 250, 180),
  },

  // 12. 8-Colour Shade Collection (Stone Line, ₹170)
  {
    ...baseFields(
      526,
      'Premium Rain Drops Bangles - 8 Color Single Pack Collection',
      'premium-rain-drops-bangles-8-color-collection-afgs-new-012',
      'AFGS-NEW-012',
      PLAIN_GLASS_SUBCAT,
      230,
      170,
      'Pack of 12',
      'pack',
      'Choose any shade from 8 colours: Royal Blue, Crimson Red, Emerald Green, Magenta Pink, Golden Yellow, Turquoise Blue, Vibrant Orange, Deep Maroon — ₹170 (MRP ₹230)',
      'Full 8-colour shade catalogue of Premium Rain Drops Bangles (Stone Line). Each pack includes 12 matching bangles in your chosen shade: Royal Blue, Crimson Red, Emerald Green, Magenta Pink, Golden Yellow, Turquoise Blue, Vibrant Orange, or Deep Maroon.',
      'Multi Colour (8 Shades)',
      '',
      'Special price ₹170 per pack of 12 (MRP ₹230)'
    ),
    images: [
      {
        id: 52601,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.07_AM_cbdcd044.jpeg',
        alt_text: 'Premium Rain Drops Bangles 8 colour single packs chart — ₹170',
        is_primary: true,
      },
    ],
    variants: makeColourVariants(
      526,
      'AFGS-NEW-012',
      [
        'Royal Blue',
        'Crimson Red',
        'Emerald Green',
        'Magenta Pink',
        'Golden Yellow',
        'Turquoise Blue',
        'Vibrant Orange',
        'Deep Maroon',
      ],
      230,
      170
    ),
  },

  // 13. 6-Colour Shade Collection (Faceted Cut, ₹180)
  {
    ...baseFields(
      527,
      'Premium Rain Drops Bangles - 6 Color Faceted Collection',
      'premium-rain-drops-bangles-6-color-faceted-collection-afgs-new-013',
      'AFGS-NEW-013',
      PLAIN_GLASS_SUBCAT,
      250,
      180,
      'Pack of 12',
      'pack',
      'Choose any shade from 6 faceted colours: Ruby Red, Emerald Green, Amber Gold, Royal Blue, Magenta Pink, Royal Violet — Sizes 2.2–2.8 · ₹180 (MRP ₹250)',
      'Full 6-colour shade catalogue of Premium Rain Drops Bangles (Faceted Mirror Cut). Available in Ruby Red, Emerald Green, Amber Gold, Royal Blue, Magenta Pink, and Royal Violet across sizes 2.2, 2.4, 2.6, and 2.8.',
      'Multi Colour (6 Shades)',
      '2.2 / 2.4 / 2.6 / 2.8',
      'Offer price ₹180 per pack of 12 (MRP ₹250)'
    ),
    images: [
      {
        id: 52701,
        url: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_11.36.08_AM__1__d204bf38.jpeg',
        alt_text: 'Premium Rain Drops Bangles 6 colour faceted collection chart — ₹180',
        is_primary: true,
      },
    ],
    variants: makeColourVariants(
      527,
      'AFGS-NEW-013',
      [
        'Ruby Red',
        'Emerald Green',
        'Amber Gold',
        'Royal Blue',
        'Magenta Pink',
        'Royal Violet',
      ],
      250,
      180,
      '2.2 / 2.4 / 2.6 / 2.8'
    ),
  },
];
