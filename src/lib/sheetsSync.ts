import type { Product } from '../types/store';
import {
  isValidEmail,
  normalizeEmail,
  type OwnerAdminEntry,
} from './ownerAccess';
import { sanitizeSheetCell, toSafeExternalUrl } from './safeUrl';

export interface InventoryOverride {
  sku: string;
  mrp: number;
  selling_price: number;
  price_status: 'configured' | 'price_unavailable';
  in_stock: boolean;
  available_stock: number;
  notes?: string;
  image_url?: string | null;
  updated_at?: string;
}

export interface OrderLineItem {
  sku: string;
  name: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number; // 0 when price unavailable
  priceConfigured: boolean;
}

export interface StoreOrderRecord {
  orderId: string;
  date: string;
  customerName: string;
  customerPhone: string;
  fulfillment: 'pickup' | 'delivery';
  deliveryAddress: string;
  deliveryMapUrl: string;
  items: OrderLineItem[];
  configuredSubtotal: number;
  quoteItemCount: number;
  paymentStatus: 'UNPAID' | 'PAID';
  paymentMethod: string;
  paidAt: string;
  receiptNo: string;
  notes: string;
  rowIndex?: number; // 1-based row number in Orders sheet
}

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  sheetTitles: string[];
}

export const SHEETS_BASE_URL = 'https://sheets.googleapis.com/v4/spreadsheets';
export const CONNECTED_SHEET_ID_KEY = 'adhya_connected_sheet_id_v1';
export const INVENTORY_OVERRIDES_KEY = 'adhya_inventory_overrides_v1';
export const RECENT_WHATSAPP_ORDERS_KEY = 'adhya_recent_whatsapp_orders_v1';

export const INVENTORY_TAB = 'Inventory';
export const ORDERS_TAB = 'Orders';
export const ADMINS_TAB = 'Admins';

export const INVENTORY_HEADERS = [
  'SKU',
  'Name',
  'Category',
  'Subcategory',
  'MRP',
  'Selling Price',
  'Discount %',
  'Price Status',
  'In Stock',
  'Stock Qty',
  'Notes',
  'Updated At',
];

export const ORDERS_HEADERS = [
  'Order ID',
  'Date',
  'Customer Name',
  'Phone',
  'Fulfillment',
  'Address',
  'Delivery Map URL',
  'Items JSON',
  'Configured Subtotal',
  'Quote Items',
  'Payment Status',
  'Payment Method',
  'Paid At',
  'Receipt No',
  'Notes',
];

export const ADMINS_HEADERS = ['Email', 'Role', 'Added By', 'Added At'];

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let msg = `Google Sheets request failed (${res.status})`;
    try {
      const payload = await res.json();
      if (payload?.error?.message) msg = payload.error.message;
    } catch {
      // ignore json parse failure
    }
    throw new SheetsApiError(msg, res.status);
  }

  return (await res.json()) as T;
}

export async function fetchSheetMetadata(
  spreadsheetId: string,
  accessToken: string
): Promise<SheetMetadata> {
  const url = `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`;
  const data = await sheetsFetch<{
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(url, accessToken);

  return {
    spreadsheetId,
    title: data.properties?.title || 'Adhya Store Sheet',
    sheetTitles: (data.sheets || [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t)),
  };
}

export async function createStoreSpreadsheet(
  accessToken: string,
  initialOwnerEmail?: string
): Promise<SheetMetadata> {
  const body = {
    properties: { title: 'Adhya Store - Inventory & Orders' },
    sheets: [
      { properties: { title: INVENTORY_TAB, gridProperties: { frozenRowCount: 1 } } },
      { properties: { title: ORDERS_TAB, gridProperties: { frozenRowCount: 1 } } },
      { properties: { title: ADMINS_TAB, gridProperties: { frozenRowCount: 1 } } },
    ],
  };

  const data = await sheetsFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(SHEETS_BASE_URL, accessToken, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  const adminRows: Array<Array<string>> = [ADMINS_HEADERS];
  if (initialOwnerEmail && isValidEmail(initialOwnerEmail)) {
    adminRows.push([
      normalizeEmail(initialOwnerEmail),
      'owner',
      'sheet-creator',
      new Date().toISOString(),
    ]);
  }

  // Initialize headers on all three tabs
  await sheetsFetch(
    `${SHEETS_BASE_URL}/${encodeURIComponent(data.spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          { range: `${INVENTORY_TAB}!A1:L1`, values: [INVENTORY_HEADERS] },
          { range: `${ORDERS_TAB}!A1:O1`, values: [ORDERS_HEADERS] },
          {
            range: `${ADMINS_TAB}!A1:D${adminRows.length}`,
            values: adminRows.map((r) => r.map((c) => sanitizeSheetCell(c))),
          },
        ],
      }),
    }
  );

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Adhya Store - Inventory & Orders',
    sheetTitles: [INVENTORY_TAB, ORDERS_TAB, ADMINS_TAB],
  };
}

export async function ensureStoreTabs(
  metadata: SheetMetadata,
  accessToken: string
): Promise<SheetMetadata> {
  const requests: Array<{ addSheet: { properties: { title: string } } }> = [];
  if (!metadata.sheetTitles.includes(INVENTORY_TAB)) {
    requests.push({ addSheet: { properties: { title: INVENTORY_TAB } } });
  }
  if (!metadata.sheetTitles.includes(ORDERS_TAB)) {
    requests.push({ addSheet: { properties: { title: ORDERS_TAB } } });
  }
  if (!metadata.sheetTitles.includes(ADMINS_TAB)) {
    requests.push({ addSheet: { properties: { title: ADMINS_TAB } } });
  }

  if (requests.length > 0) {
    await sheetsFetch(
      `${SHEETS_BASE_URL}/${encodeURIComponent(metadata.spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ requests }),
      }
    );
  }

  const nextTitles = [
    ...new Set([...metadata.sheetTitles, INVENTORY_TAB, ORDERS_TAB, ADMINS_TAB]),
  ];
  return { ...metadata, sheetTitles: nextTitles };
}

export async function fetchAdminsFromSheet(
  spreadsheetId: string,
  accessToken: string
): Promise<OwnerAdminEntry[]> {
  const res = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${ADMINS_TAB}!A2:D`
    )}`,
    accessToken
  );

  const entries: OwnerAdminEntry[] = [];
  const seen = new Set<string>();
  for (const row of res.values || []) {
    const email = normalizeEmail(row[0] || '');
    if (!email || !isValidEmail(email) || seen.has(email)) continue;
    seen.add(email);
    const roleRaw = (row[1] || '').trim().toLowerCase();
    entries.push({
      email,
      role: roleRaw === 'owner' ? 'owner' : 'staff',
      addedBy: (row[2] || '').trim() || 'owner',
      addedAt: (row[3] || '').trim(),
    });
  }
  return entries;
}

export async function writeAdminsToSheet(
  spreadsheetId: string,
  admins: OwnerAdminEntry[],
  accessToken: string
): Promise<void> {
  const cleanRows = admins
    .filter((entry) => isValidEmail(entry.email))
    .map((entry) => [
      sanitizeSheetCell(normalizeEmail(entry.email)),
      sanitizeSheetCell(entry.role === 'owner' ? 'owner' : 'staff'),
      sanitizeSheetCell(entry.addedBy || 'owner'),
      sanitizeSheetCell(entry.addedAt || new Date().toISOString()),
    ]);

  await sheetsFetch(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${ADMINS_TAB}!A1:D`
    )}:clear`,
    accessToken,
    { method: 'POST' }
  );

  await sheetsFetch(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${ADMINS_TAB}!A1:D${cleanRows.length + 1}`
    )}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [ADMINS_HEADERS, ...cleanRows],
      }),
    }
  );
}

export async function writeFullInventoryToSheet(
  spreadsheetId: string,
  products: Product[],
  accessToken: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  const rows = products.map((p) => {
    const discountPct =
      p.mrp > 0 && p.mrp > p.selling_price && p.price_status === 'configured'
        ? Math.round(((p.mrp - p.selling_price) / p.mrp) * 100)
        : 0;
    return [
      sanitizeSheetCell(p.sku),
      sanitizeSheetCell(p.name),
      sanitizeSheetCell(p.category_name),
      sanitizeSheetCell(p.subcategory_name || ''),
      sanitizeSheetCell(p.mrp || 0),
      sanitizeSheetCell(p.selling_price || 0),
      sanitizeSheetCell(discountPct),
      sanitizeSheetCell(
        p.price_status === 'configured' ? 'configured' : 'price_unavailable'
      ),
      sanitizeSheetCell(p.in_stock ? 'YES' : 'NO'),
      sanitizeSheetCell(p.available_stock || 0),
      sanitizeSheetCell(String(p.specifications?.price_status || '')),
      sanitizeSheetCell(nowIso),
    ];
  });

  await sheetsFetch(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${INVENTORY_TAB}!A1:L`
    )}:clear`,
    accessToken,
    { method: 'POST' }
  );

  await sheetsFetch(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${INVENTORY_TAB}!A1:L${rows.length + 1}`
    )}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [INVENTORY_HEADERS, ...rows],
      }),
    }
  );
}

export async function fetchInventoryFromSheet(
  spreadsheetId: string,
  accessToken: string
): Promise<Record<string, InventoryOverride>> {
  const res = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${INVENTORY_TAB}!A2:L`
    )}`,
    accessToken
  );

  const overrides: Record<string, InventoryOverride> = {};
  for (const row of res.values || []) {
    const sku = (row[0] || '').trim();
    if (!sku) continue;
    const mrp = Number(row[4] || 0);
    const sellingPrice = Number(row[5] || 0);
    const rawStatus = (row[7] || '').trim().toLowerCase();
    const priceStatus: 'configured' | 'price_unavailable' =
      rawStatus === 'configured' && sellingPrice > 0
        ? 'configured'
        : 'price_unavailable';
    const rawStock = (row[8] || '').trim().toUpperCase();
    const inStock = rawStock === 'YES' || rawStock === 'TRUE' || rawStock === 'IN STOCK';
    const stockQty = Number(row[9] || 0);

    overrides[sku] = {
      sku,
      mrp: Number.isFinite(mrp) ? mrp : 0,
      selling_price: Number.isFinite(sellingPrice) ? sellingPrice : 0,
      price_status: priceStatus,
      in_stock: inStock,
      available_stock: Number.isFinite(stockQty) ? Math.max(0, stockQty) : 0,
      notes: (row[10] || '').trim(),
      updated_at: (row[11] || '').trim(),
    };
  }
  return overrides;
}

export async function upsertInventoryRowInSheet(
  spreadsheetId: string,
  product: Product,
  override: InventoryOverride,
  accessToken: string
): Promise<void> {
  const existing = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${INVENTORY_TAB}!A1:A`
    )}`,
    accessToken
  );

  const colA = existing.values || [];
  let rowIndex = -1;
  for (let i = 1; i < colA.length; i++) {
    if ((colA[i]?.[0] || '').trim() === product.sku) {
      rowIndex = i + 1;
      break;
    }
  }

  const discountPct =
    override.price_status === 'configured' &&
    override.mrp > 0 &&
    override.mrp > override.selling_price
      ? Math.round(((override.mrp - override.selling_price) / override.mrp) * 100)
      : 0;

  const rowValues = [
    sanitizeSheetCell(product.sku),
    sanitizeSheetCell(product.name),
    sanitizeSheetCell(product.category_name),
    sanitizeSheetCell(product.subcategory_name || ''),
    sanitizeSheetCell(override.mrp),
    sanitizeSheetCell(override.selling_price),
    sanitizeSheetCell(discountPct),
    sanitizeSheetCell(override.price_status),
    sanitizeSheetCell(override.in_stock ? 'YES' : 'NO'),
    sanitizeSheetCell(override.available_stock),
    sanitizeSheetCell(override.notes || ''),
    sanitizeSheetCell(new Date().toISOString()),
  ];

  // Ensure header exists if tab was empty
  if (colA.length === 0) {
    await sheetsFetch(
      `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
        `${INVENTORY_TAB}!A1:L1`
      )}?valueInputOption=RAW`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [INVENTORY_HEADERS] }),
      }
    );
  }

  if (rowIndex > 1) {
    await sheetsFetch(
      `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
        `${INVENTORY_TAB}!A${rowIndex}:L${rowIndex}`
      )}?valueInputOption=RAW`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [rowValues] }),
      }
    );
  } else {
    await sheetsFetch(
      `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
        `${INVENTORY_TAB}!A:L`
      )}:append?valueInputOption=RAW`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ values: [rowValues] }),
      }
    );
  }
}

export async function fetchOrdersFromSheet(
  spreadsheetId: string,
  accessToken: string
): Promise<StoreOrderRecord[]> {
  const res = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${ORDERS_TAB}!A2:O`
    )}`,
    accessToken
  );

  const orders: StoreOrderRecord[] = [];
  (res.values || []).forEach((row, idx) => {
    const orderId = (row[0] || '').trim();
    if (!orderId) return;
    let items: OrderLineItem[] = [];
    try {
      const parsed = JSON.parse(row[7] || '[]');
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      items = [];
    }

    orders.push({
      orderId,
      date: (row[1] || '').trim(),
      customerName: (row[2] || '').trim(),
      customerPhone: (row[3] || '').trim(),
      fulfillment:
        (row[4] || '').trim().toLowerCase() === 'delivery' ? 'delivery' : 'pickup',
      deliveryAddress: (row[5] || '').trim(),
      deliveryMapUrl: toSafeExternalUrl(row[6]) || '',
      items,
      configuredSubtotal: Number(row[8] || 0) || 0,
      quoteItemCount: Number(row[9] || 0) || 0,
      paymentStatus: (row[10] || '').trim().toUpperCase() === 'PAID' ? 'PAID' : 'UNPAID',
      paymentMethod: (row[11] || '').trim(),
      paidAt: (row[12] || '').trim(),
      receiptNo: (row[13] || '').trim(),
      notes: (row[14] || '').trim(),
      rowIndex: idx + 2,
    });
  });

  return orders.reverse();
}

function orderToRow(order: StoreOrderRecord): Array<string | number> {
  return [
    sanitizeSheetCell(order.orderId),
    sanitizeSheetCell(order.date),
    sanitizeSheetCell(order.customerName),
    sanitizeSheetCell(order.customerPhone),
    sanitizeSheetCell(order.fulfillment),
    sanitizeSheetCell(order.deliveryAddress),
    sanitizeSheetCell(toSafeExternalUrl(order.deliveryMapUrl) || ''),
    sanitizeSheetCell(JSON.stringify(order.items)),
    sanitizeSheetCell(order.configuredSubtotal),
    sanitizeSheetCell(order.quoteItemCount),
    sanitizeSheetCell(order.paymentStatus),
    sanitizeSheetCell(order.paymentMethod),
    sanitizeSheetCell(order.paidAt),
    sanitizeSheetCell(order.receiptNo),
    sanitizeSheetCell(order.notes),
  ];
}

export async function appendOrderToSheet(
  spreadsheetId: string,
  order: StoreOrderRecord,
  accessToken: string
): Promise<void> {
  if (
    order.paymentStatus !== 'PAID' ||
    !order.paymentMethod.trim() ||
    !order.receiptNo.trim()
  ) {
    throw new Error(
      'Only completed, paid orders (with payment method and receipt number) can be added to the Orders sheet.'
    );
  }

  const existing = await sheetsFetch<{ values?: string[][] }>(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${ORDERS_TAB}!A1:A1`
    )}`,
    accessToken
  );

  if (!existing.values || existing.values.length === 0) {
    await sheetsFetch(
      `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
        `${ORDERS_TAB}!A1:O1`
      )}?valueInputOption=RAW`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [ORDERS_HEADERS] }),
      }
    );
  }

  await sheetsFetch(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${ORDERS_TAB}!A:O`
    )}:append?valueInputOption=RAW`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({ values: [orderToRow(order)] }),
    }
  );
}

export async function updateOrderRowInSheet(
  spreadsheetId: string,
  order: StoreOrderRecord,
  accessToken: string
): Promise<void> {
  if (!order.rowIndex || order.rowIndex < 2) {
    throw new Error('Order row index not found. Refresh orders and try again.');
  }
  await sheetsFetch(
    `${SHEETS_BASE_URL}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${ORDERS_TAB}!A${order.rowIndex}:O${order.rowIndex}`
    )}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [orderToRow(order)] }),
    }
  );
}

export function applyInventoryOverridesToProducts(
  products: Product[],
  overrides: Record<string, InventoryOverride>
): Product[] {
  if (!overrides || Object.keys(overrides).length === 0) return products;
  return products.map((product) => {
    const ov = overrides[product.sku];
    if (!ov) return product;
    const isConfigured = ov.price_status === 'configured' && ov.selling_price > 0;
    const mrp = ov.mrp > 0 ? ov.mrp : ov.selling_price;
    const discountAmount = isConfigured ? Math.max(0, mrp - ov.selling_price) : 0;
    const discountPercentage =
      isConfigured && mrp > 0 ? Math.round((discountAmount / mrp) * 100) : 0;

    const safeOverrideImg =
      ov.image_url && ov.image_url.startsWith('/assets/aistudio/')
        ? ov.image_url
        : toSafeExternalUrl(ov.image_url);
    const nextImages = safeOverrideImg
      ? [
          {
            id: product.id * 1000 + 99,
            url: safeOverrideImg,
            alt_text: product.name,
            is_primary: true,
          },
          ...product.images.map((img) => ({ ...img, is_primary: false })),
        ]
      : product.images;

    return {
      ...product,
      mrp: isConfigured ? mrp : product.mrp,
      selling_price: isConfigured ? ov.selling_price : 0,
      discount_amount: discountAmount,
      discount_percentage: discountPercentage,
      price_status: isConfigured ? 'configured' : 'price_unavailable',
      in_stock: ov.in_stock,
      available_stock: ov.available_stock,
      images: nextImages,
      specifications: {
        ...product.specifications,
        ...(ov.notes ? { price_status: ov.notes } : {}),
      },
      variants: product.variants.map((v) => ({
        ...v,
        mrp: isConfigured ? mrp : v.mrp,
        selling_price: isConfigured ? ov.selling_price : 0,
        price_status: isConfigured ? 'configured' : 'price_unavailable',
        available_stock: ov.available_stock,
      })),
    };
  });
}

export function saveLocalOverridesCache(
  overrides: Record<string, InventoryOverride>
): void {
  try {
    window.localStorage.setItem(
      INVENTORY_OVERRIDES_KEY,
      JSON.stringify(overrides)
    );
  } catch {
    // ignore quota errors
  }
}

export function readLocalOverridesCache(): Record<string, InventoryOverride> {
  try {
    const raw = window.localStorage.getItem(INVENTORY_OVERRIDES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, InventoryOverride>;
  } catch {
    return {};
  }
}

export function recordRecentWhatsAppOrder(order: StoreOrderRecord): void {
  try {
    const existing = readRecentWhatsAppOrders();
    const next = [order, ...existing.filter((o) => o.orderId !== order.orderId)].slice(
      0,
      20
    );
    window.localStorage.setItem(RECENT_WHATSAPP_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function readRecentWhatsAppOrders(): StoreOrderRecord[] {
  try {
    const raw = window.localStorage.getItem(RECENT_WHATSAPP_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoreOrderRecord[]) : [];
  } catch {
    return [];
  }
}
