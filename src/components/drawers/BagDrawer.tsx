import { useMemo, useState } from 'react';
import {
  Eye,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatINR,
  formatProductPrice,
  getLocalProductImage,
  getWhatsAppUrl,
  isPriceConfigured,
} from '../../data/catalog';
import {
  recordRecentWhatsAppOrder,
  type StoreOrderRecord,
} from '../../lib/sheetsSync';
import type { BagItem } from '../../types/store';
import { ProductImage } from '../common/ProductImage';
import { ReceiptPreviewModal } from '../common/ReceiptPreviewModal';
import { toSafeExternalUrl } from '../../lib/safeUrl';

function formatVariantLabel(item: BagItem): string | null {
  const parts: string[] = [];
  if (item.variant.colour) parts.push(item.variant.colour);
  if (item.variant.size && !item.variant.size.includes('/')) {
    parts.push(`Size ${item.variant.size}`);
  }
  if (parts.length > 0) return parts.join(' · ');
  if (item.variant.title && item.variant.title !== 'Default') {
    return item.variant.title;
  }
  return item.product.pack_size || null;
}

function createOrderId(): string {
  const now = new Date();
  const stamp = `${now.getFullYear().toString().slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `ADH-${stamp}-${rand}`;
}

export function BagDrawer() {
  const {
    isBagOpen,
    setBagOpen,
    bag,
    bagCount,
    bagConfiguredSubtotal,
    bagQuoteItemCount,
    updateBagQty,
    removeFromBag,
    clearBag,
    settings,
    openProduct,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>(
    'pickup'
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryMapUrl, setDeliveryMapUrl] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [previewOrder, setPreviewOrder] = useState<StoreOrderRecord | null>(
    null
  );

  const orderId = useMemo(() => createOrderId(), [isBagOpen]);

  if (!isBagOpen) return null;

  const whatsappNumber = settings?.whatsapp_number || '7676997703';

  const buildOrderRecord = (): StoreOrderRecord => ({
    orderId,
    date: new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
    customerName: customerName.trim() || 'WhatsApp Customer',
    customerPhone: customerPhone.trim(),
    fulfillment,
    deliveryAddress: fulfillment === 'delivery' ? deliveryAddress.trim() : '',
    deliveryMapUrl:
      fulfillment === 'delivery' ? toSafeExternalUrl(deliveryMapUrl) || '' : '',
    items: bag.map((item) => {
      const configured = isPriceConfigured(item.product);
      return {
        sku: item.variant.sku || item.product.sku,
        name: item.product.name,
        variantLabel: formatVariantLabel(item) || undefined,
        quantity: item.quantity,
        unitPrice: configured ? item.variant.selling_price : 0,
        priceConfigured: configured,
      };
    }),
    configuredSubtotal: bagConfiguredSubtotal,
    quoteItemCount: bagQuoteItemCount,
    paymentStatus: 'UNPAID',
    paymentMethod: '',
    paidAt: '',
    receiptNo: '',
    notes: '',
  });

  const handleUseCurrentLocation = () => {
    setLocationError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError(
        'Location sharing is not supported on this browser. You can paste a Google Maps link or type your address below.'
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const url = `https://maps.google.com/?q=${lat},${lng}`;
        setDeliveryMapUrl(url);
        setIsLocating(false);
        showToast('Current GPS location attached for delivery');
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            'Location permission was blocked. Please allow location access or paste your Google Maps link below.'
          );
        } else {
          setLocationError(
            'Could not detect GPS location right now. You can paste a Google Maps link or enter your address.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const orderMessage = [
    `Hello Adhya Fancy & General Store, I would like to confirm this order (${orderId}):`,
    '',
    ...bag.map((item, idx) => {
      const variantLabel = formatVariantLabel(item);
      const priceLabel = isPriceConfigured(item.product)
        ? `${formatINR(item.variant.selling_price)} each`
        : 'Price on request';
      return `${idx + 1}. ${item.product.name}${
        variantLabel ? ` [${variantLabel}]` : ''
      } (${item.variant.sku || item.product.sku}) × ${item.quantity} — ${priceLabel}`;
    }),
    '',
    bagConfiguredSubtotal > 0
      ? `Configured items subtotal: ${formatINR(bagConfiguredSubtotal)}`
      : null,
    bagQuoteItemCount > 0
      ? `Items needing price confirmation: ${bagQuoteItemCount}`
      : null,
    '',
    customerName.trim() ? `Name: ${customerName.trim()}` : null,
    customerPhone.trim() ? `Phone: ${customerPhone.trim()}` : null,
    `Fulfillment: ${
      fulfillment === 'delivery' ? 'Home Delivery' : 'In-store Pickup'
    }`,
    fulfillment === 'delivery' && deliveryAddress.trim()
      ? `Address: ${deliveryAddress.trim()}`
      : null,
    fulfillment === 'delivery' && toSafeExternalUrl(deliveryMapUrl)
      ? `Delivery Google Location: ${toSafeExternalUrl(deliveryMapUrl)}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const handleOpenPdfPreview = () => {
    const record = buildOrderRecord();
    recordRecentWhatsAppOrder(record);
    setPreviewOrder(record);
  };

  const handleWhatsAppClick = () => {
    const record = buildOrderRecord();
    recordRecentWhatsAppOrder(record);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={() => setBagOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-[440px] bg-white h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-[#E5E5E2] flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-[20px] font-bold text-[#111110]">
              Your Bag
            </h2>
            <p className="text-[12.5px] text-[#7A7872] tabular-nums">
              {bagCount} {bagCount === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBagOpen(false)}
            aria-label="Close bag"
            className="p-2 text-[#1A1917] hover:text-[#C22719] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto px-6 py-4 space-y-5"
        >
          {bag.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag
                className="w-10 h-10 text-[#C9C7C1] mb-3"
                strokeWidth={1.4}
              />
              <p className="text-[15px] font-semibold text-[#111110]">
                Your bag is empty
              </p>
              <p className="mt-1.5 text-[13.5px] text-[#7A7872] max-w-[260px]">
                Add items from our catalogue to build an order or request prices
                directly from the store.
              </p>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                className="adhya-btn-primary mt-6 px-5 py-2.5 text-[13.5px] font-semibold"
              >
                Continue shopping
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-[#ECECE8]">
                {bag.map((item) => {
                  const priced = isPriceConfigured(item.product);
                  const variantLabel = formatVariantLabel(item);
                  return (
                    <li
                      key={`${item.product.id}-${item.variant.id}`}
                      className="py-4 flex gap-4"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setBagOpen(false);
                          openProduct(item.product);
                        }}
                        className="w-20 h-20 bg-[#F4F4F2] shrink-0 overflow-hidden"
                      >
                        <ProductImage
                          src={getLocalProductImage(item.product)}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setBagOpen(false);
                              openProduct(item.product);
                            }}
                            className="text-left text-[13.5px] font-semibold text-[#111110] hover:text-[#C22719] line-clamp-2 leading-snug"
                          >
                            {item.product.name}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              removeFromBag(item.product.id, item.variant.id)
                            }
                            aria-label={`Remove ${item.product.name}`}
                            className="p-1 text-[#7A7872] hover:text-[#C22719] shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {variantLabel && (
                          <p className="text-[12px] font-medium text-[#8B0D0F] mt-0.5">
                            {variantLabel}
                          </p>
                        )}
                        <p className="text-[11.5px] text-[#7A7872] mt-0.5">
                          {item.variant.sku || item.product.sku}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-[#D4D4D0]">
                            <button
                              type="button"
                              onClick={() =>
                                updateBagQty(
                                  item.product.id,
                                  item.variant.id,
                                  item.quantity - 1
                                )
                              }
                              aria-label="Decrease quantity"
                              className="w-7 h-7 flex items-center justify-center text-[#1A1917] hover:bg-[#F4F4F2]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-[13px] font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateBagQty(
                                  item.product.id,
                                  item.variant.id,
                                  item.quantity + 1
                                )
                              }
                              aria-label="Increase quantity"
                              className="w-7 h-7 flex items-center justify-center text-[#1A1917] hover:bg-[#F4F4F2]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-[14px] font-bold tabular-nums text-[#111110]">
                            {priced
                              ? formatINR(
                                  item.variant.selling_price * item.quantity
                                )
                              : formatProductPrice(item.product)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Fulfillment & Optional Delivery Location */}
              <div className="pt-4 border-t border-[#E5E5E2] space-y-3">
                <p className="text-[13px] font-bold text-[#111110]">
                  Delivery or Pickup
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfillment('pickup')}
                    className={`py-2 px-3 rounded-[6px] text-[12.5px] font-semibold border transition-colors ${
                      fulfillment === 'pickup'
                        ? 'bg-[#8B0D0F] text-white border-[#8B0D0F]'
                        : 'bg-white text-[#322F2B] border-[#D4D4D0] hover:border-[#111110]'
                    }`}
                  >
                    In-store Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment('delivery')}
                    className={`py-2 px-3 rounded-[6px] text-[12.5px] font-semibold border transition-colors ${
                      fulfillment === 'delivery'
                        ? 'bg-[#8B0D0F] text-white border-[#8B0D0F]'
                        : 'bg-white text-[#322F2B] border-[#D4D4D0] hover:border-[#111110]'
                    }`}
                  >
                    Home Delivery
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name (optional)"
                    aria-label="Your name"
                    className="h-[36px] px-2.5 border border-[#D4D4D0] rounded-[6px] text-[12.5px] focus:outline-none focus:border-[#111110]"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    aria-label="Your phone number"
                    className="h-[36px] px-2.5 border border-[#D4D4D0] rounded-[6px] text-[12.5px] focus:outline-none focus:border-[#111110]"
                  />
                </div>

                {fulfillment === 'delivery' && (
                  <div className="space-y-2.5 p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E5E5E2]">
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      disabled={isLocating}
                      className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-[6px] bg-white border border-[#8B0D0F] text-[#8B0D0F] hover:bg-[#FDF3F2] text-[12.5px] font-semibold transition-colors disabled:opacity-60"
                    >
                      {isLocating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <LocateFixed className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {deliveryMapUrl
                          ? 'Update my current Google location'
                          : 'Use my current location'}
                      </span>
                    </button>

                    {locationError && (
                      <p className="text-[11.5px] text-[#8F1C12] leading-snug">
                        {locationError}
                      </p>
                    )}

                    {deliveryMapUrl && (
                      <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#166534] bg-[#ECFDF3] border border-[#BBF7D0] rounded-[6px] px-2.5 py-1.5">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {toSafeExternalUrl(deliveryMapUrl)
                              ? 'Google location ready'
                              : 'Enter a valid https:// Maps link'}
                          </span>
                        </span>
                        {toSafeExternalUrl(deliveryMapUrl) && (
                          <a
                            href={toSafeExternalUrl(deliveryMapUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold underline shrink-0"
                          >
                            Preview
                          </a>
                        )}
                      </div>
                    )}

                    <input
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House / street / landmark address"
                      aria-label="Delivery address"
                      className="w-full h-[36px] px-2.5 bg-white border border-[#D4D4D0] rounded-[6px] text-[12.5px] focus:outline-none focus:border-[#111110]"
                    />
                    <input
                      type="url"
                      value={deliveryMapUrl}
                      onChange={(e) => setDeliveryMapUrl(e.target.value)}
                      placeholder="Or paste Google Maps link"
                      aria-label="Google Maps delivery link"
                      className="w-full h-[36px] px-2.5 bg-white border border-[#D4D4D0] rounded-[6px] text-[12.5px] focus:outline-none focus:border-[#111110]"
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {bag.length > 0 && (
          <div className="border-t border-[#E5E5E2] px-6 py-4 bg-[#FAFAFA] space-y-2.5 shrink-0">
            {bagConfiguredSubtotal > 0 && (
              <div className="flex items-center justify-between text-[14.5px]">
                <span className="text-[#555450]">Configured items subtotal</span>
                <span className="font-bold tabular-nums text-[#111110]">
                  {formatINR(bagConfiguredSubtotal)}
                </span>
              </div>
            )}
            {bagQuoteItemCount > 0 && (
              <p className="text-[12px] text-[#555450] leading-snug">
                {bagQuoteItemCount}{' '}
                {bagQuoteItemCount === 1 ? 'item requires' : 'items require'}{' '}
                price &amp; stock confirmation directly from the store.
              </p>
            )}
            <a
              href={getWhatsAppUrl(whatsappNumber, orderMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="adhya-btn-primary w-full inline-flex items-center justify-center font-semibold text-[14px] py-3 px-4"
            >
              Send order on WhatsApp
            </a>
            <button
              type="button"
              onClick={handleOpenPdfPreview}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-[#111110] bg-white hover:bg-[#111110] text-[#111110] hover:text-white text-[13px] font-semibold transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>Preview &amp; download summary (PDF)</span>
            </button>
            <button
              type="button"
              onClick={clearBag}
              className="w-full text-[12px] font-medium text-[#7A7872] hover:text-[#111110] py-0.5 transition-colors"
            >
              Clear bag
            </button>
          </div>
        )}
      </aside>

      <ReceiptPreviewModal
        order={previewOrder}
        settings={settings}
        mode="customer"
        onClose={() => setPreviewOrder(null)}
        onDownloaded={(file) => showToast(`Downloaded ${file}`)}
      />
    </div>
  );
}
