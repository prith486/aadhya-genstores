import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { resolveProductImage } from '../data/assetMap';
import type { Product } from '../types/store';
import { getFirebaseIdToken } from './googleAuth';
import { toSafeExternalUrl } from './safeUrl';
import type { InventoryOverride } from './sheetsSync';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export const PRODUCTS_TABLE = 'products';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawSupabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

const safeSupabaseUrl = toSafeExternalUrl(rawSupabaseUrl);

export const isSupabaseConfigured = Boolean(safeSupabaseUrl && rawSupabaseAnonKey);

export interface SupabaseProductRow {
  id: number;
  sku: string;
  name: string;
  category: string;
  mrp: number;
  price: number;
  price_on_request: boolean;
  in_stock: boolean;
  available_stock: number;
  notes: string | null;
  image_url: string | null;
  updated_at: string;
}

export type SupabaseProductUpsertInput = Omit<SupabaseProductRow, 'updated_at'>;

// Public read-only client (uses publishable/anon key, never invokes auth callbacks).
let publicClient: SupabaseClient | null = null;

// Admin client (passes the signed-in owner's live Firebase ID token for RLS checks).
let adminClient: SupabaseClient | null = null;

export function getSupabasePublicClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !safeSupabaseUrl) return null;
  if (!publicClient) {
    publicClient = createClient(safeSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return publicClient;
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !safeSupabaseUrl) return null;
  if (!adminClient) {
    adminClient = createClient(safeSupabaseUrl, rawSupabaseAnonKey, {
      accessToken: async () => await getFirebaseIdToken(),
    });
  }
  return adminClient;
}

export function normalizeProductImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/assets/aistudio/')) return trimmed;
  return toSafeExternalUrl(trimmed);
}

export function productRowToInventoryOverride(
  row: SupabaseProductRow
): InventoryOverride {
  const sellingPrice = Number(row.price) || 0;
  const mrpNum = Number(row.mrp) || 0;
  const isConfigured = !row.price_on_request && sellingPrice > 0;
  return {
    sku: row.sku,
    mrp: isConfigured ? Math.max(mrpNum, sellingPrice) : 0,
    selling_price: isConfigured ? sellingPrice : 0,
    price_status: isConfigured ? 'configured' : 'price_unavailable',
    in_stock: Boolean(row.in_stock),
    available_stock: Math.max(0, Math.round(Number(row.available_stock) || 0)),
    notes: row.notes || undefined,
    image_url: normalizeProductImageUrl(row.image_url),
    updated_at: row.updated_at,
  };
}

export async function fetchLiveProductsFromSupabase(): Promise<
  SupabaseProductRow[]
> {
  const client = getSupabasePublicClient();
  if (!client) return [];

  const PAGE_SIZE = 1000;
  const allRows: SupabaseProductRow[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from(PRODUCTS_TABLE)
      .select(
        'id, sku, name, category, mrp, price, price_on_request, in_stock, available_stock, notes, image_url, updated_at'
      )
      .order('id', { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      throw new Error(error.message || 'Unable to load live product prices.');
    }

    const batch = (data || []) as SupabaseProductRow[];
    allRows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return allRows;
}

export async function upsertProductToSupabase(
  input: SupabaseProductUpsertInput
): Promise<SupabaseProductRow> {
  const client = getSupabaseAdminClient();
  if (!client) {
    throw new Error('Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const idToken = await getFirebaseIdToken();
  if (!idToken) {
    throw new Error('Please sign in with an authorized Google account before saving.');
  }

  const payload: SupabaseProductRow = {
    id: input.id,
    sku: input.sku.trim(),
    name: input.name.trim(),
    category: input.category.trim(),
    mrp: Math.max(0, Math.round(Number(input.mrp) || 0)),
    price: Math.max(0, Math.round(Number(input.price) || 0)),
    price_on_request: Boolean(input.price_on_request) || Number(input.price) <= 0,
    in_stock: Boolean(input.in_stock),
    available_stock: Math.max(0, Math.round(Number(input.available_stock) || 0)),
    notes: input.notes?.trim() || null,
    image_url: normalizeProductImageUrl(input.image_url),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await client
    .from(PRODUCTS_TABLE)
    .upsert(payload, { onConflict: 'sku' })
    .select(
      'id, sku, name, category, mrp, price, price_on_request, in_stock, available_stock, notes, image_url, updated_at'
    )
    .single();

  if (error) {
    throw new Error(
      error.message ||
        'Supabase rejected this update. Verify Firebase Third-Party Auth is enabled and your email is in store_admins.'
    );
  }

  return data as SupabaseProductRow;
}

function getPreferredImageUrlForSeed(
  product: Product,
  override?: InventoryOverride
): string | null {
  if (override?.image_url) {
    return normalizeProductImageUrl(override.image_url);
  }
  const primary =
    product.images.find((img) => img.is_primary) || product.images[0];
  const resolved = resolveProductImage(primary?.url);
  // Keep remote Supabase/external URLs; keep null for bundled local images
  // so storefront falls back cleanly to its offline local asset map.
  return resolved && /^https?:\/\//i.test(resolved) ? resolved : null;
}

export async function seedAllProductsToSupabase(
  products: Product[],
  overrides: Record<string, InventoryOverride>,
  onProgress?: (done: number, total: number) => void
): Promise<number> {
  const client = getSupabaseAdminClient();
  if (!client) {
    throw new Error('Supabase is not configured yet.');
  }

  const idToken = await getFirebaseIdToken();
  if (!idToken) {
    throw new Error('Please sign in with an authorized Google account first.');
  }

  const nowIso = new Date().toISOString();
  const rows: SupabaseProductRow[] = products.map((product) => {
    const ov = overrides[product.sku];
    const configured = ov
      ? ov.price_status === 'configured' && ov.selling_price > 0
      : product.price_status === 'configured' && product.selling_price > 0;
    const sellingPrice = configured ? (ov ? ov.selling_price : product.selling_price) : 0;
    const mrp = configured
      ? Math.max(ov ? ov.mrp : product.mrp, sellingPrice)
      : 0;

    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      category: product.category_name || product.category_slug,
      mrp: Math.round(mrp),
      price: Math.round(sellingPrice),
      price_on_request: !configured,
      in_stock: ov ? ov.in_stock : product.in_stock,
      available_stock: Math.max(
        0,
        Math.round(ov ? ov.available_stock : product.available_stock || 0)
      ),
      notes: ov?.notes?.trim() || String(product.specifications?.price_status || '').trim() || null,
      image_url: getPreferredImageUrlForSeed(product, ov),
      updated_at: nowIso,
    };
  });

  const BATCH_SIZE = 50;
  let uploaded = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    const { error } = await client
      .from(PRODUCTS_TABLE)
      .upsert(chunk, { onConflict: 'sku' });

    if (error) {
      throw new Error(
        `Sync stopped at item ${uploaded + 1}: ${error.message}`
      );
    }

    uploaded += chunk.length;
    onProgress?.(uploaded, rows.length);
  }

  return uploaded;
}

export const STORE_ADMINS_TABLE = 'store_admins';

export async function fetchStoreAdminsFromSupabase(
  explicitIdToken?: string | null
): Promise<
  Array<{ email: string; role: 'owner' | 'staff'; addedBy: string; addedAt: string }>
> {
  const client = getSupabaseAdminClient();
  if (!client) return [];

  const idToken = explicitIdToken || (await getFirebaseIdToken());
  if (!idToken) {
    throw new Error('Could not get a Firebase sign-in token. Please try signing in again.');
  }

  // If caller supplied a fresh token right after popup sign-in, ensure the
  // request uses it immediately without waiting for auth state propagation.
  const requestClient = explicitIdToken
    ? (() => {
        if (!safeSupabaseUrl) return client;
        return createClient(safeSupabaseUrl, rawSupabaseAnonKey, {
          accessToken: async () => explicitIdToken,
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        });
      })()
    : client;

  const { data, error } = await requestClient
    .from(STORE_ADMINS_TABLE)
    .select('email, role, created_at')
    .order('created_at', { ascending: true });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('does not exist') || error.code === '42P01' || error.code === 'PGRST205') {
      throw new Error(
        'Supabase table "store_admins" is not set up yet. Run supabase/schema.sql in your Supabase SQL Editor first.'
      );
    }
    if (
      msg.includes('jwt') ||
      msg.includes('invalid') ||
      msg.includes('signature') ||
      msg.includes('unauth') ||
      error.code === 'PGRST301'
    ) {
      throw new Error(
        'Supabase could not verify your Google sign-in token. In Supabase Dashboard → Authentication → Third-Party Auth, enable Firebase with Project ID: gen-lang-client-0036685721.'
      );
    }
    throw new Error(`Supabase admin check failed: ${error.message}`);
  }

  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .filter((row) => typeof row.email === 'string' && row.email.includes('@'))
    .map((row) => ({
      email: row.email.trim().toLowerCase(),
      role: row.role === 'owner' ? 'owner' : 'staff',
      addedBy: 'supabase',
      addedAt: row.created_at
        ? new Date(row.created_at).toLocaleDateString('en-IN', {
            dateStyle: 'medium',
          })
        : '',
    }));
}

export async function upsertStoreAdminToSupabase(
  email: string,
  role: 'owner' | 'staff'
): Promise<void> {
  const client = getSupabaseAdminClient();
  if (!client) return;

  const idToken = await getFirebaseIdToken();
  if (!idToken) {
    throw new Error('Please sign in first.');
  }

  const normalized = email.trim().toLowerCase();
  const { error } = await client
    .from(STORE_ADMINS_TABLE)
    .upsert({ email: normalized, role }, { onConflict: 'email' });

  if (error) {
    throw new Error(error.message || 'Unable to update store admins in Supabase.');
  }
}

export async function deleteStoreAdminFromSupabase(
  email: string
): Promise<void> {
  const client = getSupabaseAdminClient();
  if (!client) return;

  const idToken = await getFirebaseIdToken();
  if (!idToken) {
    throw new Error('Please sign in first.');
  }

  const normalized = email.trim().toLowerCase();
  const { error } = await client
    .from(STORE_ADMINS_TABLE)
    .delete()
    .eq('email', normalized);

  if (error) {
    throw new Error(error.message || 'Unable to remove admin from Supabase.');
  }
}

