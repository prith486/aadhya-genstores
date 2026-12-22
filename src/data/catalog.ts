import { resolveProductImage } from './assetMap';
import { NEW_BANGLE_PRODUCTS } from './newBangles';
import type {
  Category,
  Product,
  StoreSettings,
  StorefrontSelections,
} from '../types/store';

export interface LoadedCatalog {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  selections: StorefrontSelections;
}

let cachedCatalogPromise: Promise<LoadedCatalog> | null = null;

export function getLocalProductImage(product: Product): string | null {
  const primary =
    product.images.find((img) => img.is_primary) || product.images[0];
  return resolveProductImage(primary?.url);
}

export function isPriceConfigured(product: Product): boolean {
  return product.price_status === 'configured' && product.selling_price > 0;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatProductPrice(product: Product): string {
  if (isPriceConfigured(product)) {
    return formatINR(product.selling_price);
  }
  return 'Price on request';
}

export function getWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function loadCatalog(): Promise<LoadedCatalog> {
  if (cachedCatalogPromise) {
    return cachedCatalogPromise;
  }

  cachedCatalogPromise = Promise.all([
    fetch('/assets/aistudio/settings_4fa94ddc.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load store settings');
      return r.json() as Promise<StoreSettings>;
    }),
    fetch('/assets/aistudio/categories_cda0b44e.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load departments');
      return r.json() as Promise<{ categories: Category[] }>;
    }),
    fetch('/assets/aistudio/products_216713b8.json').then((r) => {
      if (!r.ok) throw new Error('Failed to load product catalogue');
      return r.json() as Promise<Product[]>;
    }),
    fetch('/assets/aistudio/storefront_selection_ids_7dbe610e.json').then(
      (r) => {
        if (!r.ok) throw new Error('Failed to load storefront selections');
        return r.json() as Promise<StorefrontSelections>;
      }
    ),
  ]).then(([settings, categoriesPayload, baseProducts, selections]) => {
    const products = [...NEW_BANGLE_PRODUCTS, ...baseProducts];

    const catCounts = new Map<string, number>();
    const subCounts = new Map<string, number>();
    for (const product of products) {
      catCounts.set(
        product.category_slug,
        (catCounts.get(product.category_slug) || 0) + 1
      );
      if (product.subcategory_slug) {
        subCounts.set(
          product.subcategory_slug,
          (subCounts.get(product.subcategory_slug) || 0) + 1
        );
      }
    }

    const categories: Category[] = categoriesPayload.categories.map((cat) => ({
      ...cat,
      product_count: catCounts.get(cat.slug) ?? cat.product_count,
      subcategories: cat.subcategories.map((sub) => ({
        ...sub,
        product_count: subCounts.get(sub.slug) ?? sub.product_count,
      })),
    }));

    return {
      settings,
      categories,
      products,
      selections,
    };
  });

  return cachedCatalogPromise;
}
