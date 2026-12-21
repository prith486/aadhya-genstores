import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatINR,
  formatProductPrice,
  getLocalProductImage,
  getWhatsAppUrl,
  isPriceConfigured,
} from '../../data/catalog';
import { ProductImage } from '../common/ProductImage';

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
    setActiveProduct,
  } = useStore();

  if (!isBagOpen) return null;

  const whatsappNumber = settings?.whatsapp_number || '7676997703';
  const orderMessage = [
    'Hello Adhya Fancy & General Store, I would like to check availability and confirm this order/quote:',
    '',
    ...bag.map((item, idx) => {
      const priceLabel = isPriceConfigured(item.product)
        ? `${formatINR(item.variant.selling_price)} each`
        : 'Price on request';
      return `${idx + 1}. ${item.product.name} (${item.product.sku}) × ${item.quantity} — ${priceLabel}`;
    }),
    '',
    bagConfiguredSubtotal > 0
      ? `Configured items subtotal: ${formatINR(bagConfiguredSubtotal)}`
      : null,
    bagQuoteItemCount > 0
      ? `Items needing price confirmation: ${bagQuoteItemCount}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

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
        <div className="px-6 py-5 border-b border-[#E5E4DF] flex items-center justify-between">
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

        <div className="flex-1 overflow-y-auto px-6 py-4">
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
                className="mt-6 px-5 py-2.5 bg-[#C22719] hover:bg-[#A61F13] text-white text-[13.5px] font-semibold rounded-[3px] transition-colors"
              >
                Continue shopping
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECEBE6]">
              {bag.map((item) => {
                const priced = isPriceConfigured(item.product);
                return (
                  <li
                    key={`${item.product.id}-${item.variant.id}`}
                    className="py-4 flex gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setBagOpen(false);
                        setActiveProduct(item.product);
                      }}
                      className="w-20 h-20 bg-[#F3F1EC] shrink-0 overflow-hidden"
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
                            setActiveProduct(item.product);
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

                      <p className="text-[12px] text-[#7A7872] mt-0.5">
                        {item.product.sku}
                        {item.product.pack_size
                          ? ` · ${item.product.pack_size}`
                          : ''}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[#D2D1CC]">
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
                            className="w-7 h-7 flex items-center justify-center text-[#1A1917] hover:bg-[#F3F1EC]"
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
                            className="w-7 h-7 flex items-center justify-center text-[#1A1917] hover:bg-[#F3F1EC]"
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
          )}
        </div>

        {bag.length > 0 && (
          <div className="border-t border-[#E5E4DF] px-6 py-5 bg-[#FAF9F6] space-y-3">
            {bagConfiguredSubtotal > 0 && (
              <div className="flex items-center justify-between text-[14.5px]">
                <span className="text-[#555450]">Configured items subtotal</span>
                <span className="font-bold tabular-nums text-[#111110]">
                  {formatINR(bagConfiguredSubtotal)}
                </span>
              </div>
            )}
            {bagQuoteItemCount > 0 && (
              <p className="text-[12.5px] text-[#555450] leading-snug">
                {bagQuoteItemCount}{' '}
                {bagQuoteItemCount === 1 ? 'item requires' : 'items require'}{' '}
                price &amp; stock confirmation directly from the store.
              </p>
            )}
            <a
              href={getWhatsAppUrl(whatsappNumber, orderMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center bg-[#C22719] hover:bg-[#A61F13] text-white font-semibold text-[14px] py-3 px-4 rounded-[3px] transition-colors"
            >
              Confirm availability on WhatsApp
            </a>
            <button
              type="button"
              onClick={clearBag}
              className="w-full text-[12.5px] font-medium text-[#7A7872] hover:text-[#111110] py-1 transition-colors"
            >
              Clear bag
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
