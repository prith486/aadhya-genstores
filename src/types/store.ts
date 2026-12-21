export interface StoreSettings {
  store_display_name: string;
  contact_number: string;
  whatsapp_number: string;
  business_email: string;
  physical_address: string;
  gstin: string | null;
}

export interface Category {
  id: number;
  parent_id: number | null;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  icon_name: string | null;
  display_order: number;
  is_active: boolean;
  is_featured: boolean;
  seo_title: string | null;
  seo_description: string | null;
  product_count: number;
  subcategories: Category[];
}

export interface ProductImage {
  id: number;
  url: string;
  alt_text: string;
  is_primary: boolean;
}

export interface ProductVariant {
  id: number;
  sku: string;
  title: string;
  colour: string | null;
  size: string | null;
  model_name: string | null;
  capacity: string | null;
  weight: string | null;
  pack_quantity: number;
  mrp: number;
  selling_price: number;
  wholesale_price: number | null;
  available_stock: number;
  price_status: 'configured' | 'price_unavailable' | string;
}

export interface ProductSpecifications {
  pdf_page?: number;
  colour?: string;
  size?: string;
  price_status?: string;
  [key: string]: string | number | boolean | null | undefined;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  brand_id: number | null;
  brand_name: string | null;
  short_description: string;
  description: string;
  product_type: string;
  track_inventory: boolean;
  is_customizable: boolean;
  mrp: number;
  online_reference_price: number | null;
  selling_price: number;
  wholesale_price: number | null;
  discount_percentage: number;
  gst_rate: number;
  model_number: string | null;
  pack_size: string | null;
  country_of_origin: string | null;
  source_name: string | null;
  source_url: string | null;
  price_verified_at: string | null;
  image_rights_status: string | null;
  verification_status: string | null;
  publication_status: string | null;
  unit_of_measurement: string;
  min_order_qty: number;
  wholesale_min_qty: number;
  warranty_info: string | null;
  status: string;
  is_featured: boolean;
  is_trending: boolean;
  is_deal_of_day: boolean;
  rating_avg: number;
  rating_count: number;
  in_stock: boolean;
  available_stock: number;
  specifications: ProductSpecifications;
  images: ProductImage[];
  variants: ProductVariant[];
  subcategory_id: number | null;
  subcategory_slug: string | null;
  subcategory_name: string | null;
  discount_amount: number;
  price_status: 'configured' | 'price_unavailable' | string;
  currency: string;
}

export interface StorefrontSelections {
  featured_ids: number[];
  deals_ids: number[];
  trending_ids: number[];
  homepage_trending_ids: number[];
}

export interface BagItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export interface BrowseFilter {
  title: string;
  subtitle?: string;
  mode: 'all' | 'category' | 'subcategory' | 'offers' | 'featured' | 'trending' | 'search';
  slug?: string;
  query?: string;
}
