import { Heart, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatProductPrice,
  getLocalProductImage,
  getWhatsAppUrl,
  isPriceConfigured,
} from '../../data/catalog';
import { ProductImage } from '../common/ProductImage';

export function ProductQuickViewModal() {
  const {
    activeProduct,
    setActiveProduct,
    addToBag,
    toggleWishlist,
    isWishlisted,
    settings,
  } = useStore();

  if (!activeProduct) return null;

  const priced = isPriceConfigured(activeProduct);
  const saved = isWishlisted(activeProduct.id);
  const whatsappNumber = settings?.whatsapp_number || '7676997703';
  const enquiryMsg = `Hello Adhya Fancy & General Store, please confirm stock availability and price for:\n• ${activeProduct.name}\n• SKU: ${activeProduct.sku}${
    priced ? `\n• Listed pouch price: ${formatProductPrice(activeProduct)}` : ''
  }`;

  const specRows: Array<{ label: string; value: string }> = [
    { label: 'SKU', value: activeProduct.sku },
    { label: 'Department', value: activeProduct.category_name },
    ...(activeProduct.subcategory_name
      ? [{ label: 'Subcategory', value: activeProduct.subcategory_name }]
      : []),
    ...(activeProduct.brand_name
      ? [{ label: 'Brand', value: activeProduct.brand_name }]
      : []),
    ...(activeProduct.specifications?.colour
      ? [{ label: 'Colour', value: String(activeProduct.specifications.colour) }]
      : []),
    ...(activeProduct.specifications?.size
      ? [{ label: 'Size', value: String(activeProduct.specifications.size) }]
      : []),
    ...(activeProduct.pack_size
      ? [{ label: 'Pack Size', value: activeProduct.pack_size }]
      : []),
    { label: 'GST Rate', value: `${activeProduct.gst_rate}%` },
    {
      label: 'Availability',
      value: activeProduct.in_stock
        ? `In stock (${activeProduct.available_stock})`
        : 'Confirm availability with store',
    },
    ...(activeProduct.specifications?.price_status
      ? [
          {
            label: 'Price Note',
            value: String(activeProduct.specifications.price_status),
          },
        ]
      : []),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={activeProduct.name}
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={() => setActiveProduct(null)}
      />

      <div className="relative z-10 w-full max-w-[820px] max-h-[90vh] bg-white shadow-2xl overflow-y-auto grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setActiveProduct(null)}
          aria-label="Close product details"
          className="absolute right-3 top-3 z-20 p-2 bg-white/90 text-[#111110] hover:text-[#C22719]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="bg-[#F3F1EC] aspect-square md:aspect-auto md:min-h-[420px]">
          <ProductImage
            src={getLocalProductImage(activeProduct)}
            alt={activeProduct.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-7 flex flex-col">
          <p className="text-[12px] text-[#7A7872]">
            {activeProduct.category_name}
            {activeProduct.subcategory_name
              ? ` · ${activeProduct.subcategory_name}`
              : ''}
          </p>

          <h2 className="mt-1.5 font-display text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[#111110] pr-6">
            {activeProduct.name}
          </h2>

          <div className="mt-3 flex items-baseline gap-3">
            <span
              className={`tabular-nums ${
                priced
                  ? 'text-[24px] font-extrabold text-[#111110]'
                  : 'text-[16px] font-bold text-[#555450]'
              }`}
            >
              {formatProductPrice(activeProduct)}
            </span>
            {priced && activeProduct.mrp > activeProduct.selling_price && (
              <span className="text-[14px] text-[#7A7872] line-through tabular-nums">
                ₹{activeProduct.mrp}
              </span>
            )}
          </div>

          <p className="mt-3 text-[13.5px] text-[#403F3C] leading-relaxed">
            {activeProduct.short_description}
          </p>

          <dl className="mt-5 border-t border-[#ECEBE6] divide-y divide-[#F1F0EB] text-[12.5px]">
            {specRows.map((row) => (
              <div
                key={row.label}
                className="py-2 flex items-start justify-between gap-4"
              >
                <dt className="text-[#7A7872] shrink-0">{row.label}</dt>
                <dd className="text-[#111110] font-medium text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 pt-2 flex flex-col gap-2.5">
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  addToBag(activeProduct, 1);
                  setActiveProduct(null);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#C22719] hover:bg-[#A61F13] text-white font-semibold text-[14px] py-3 px-4 rounded-[3px] transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{priced ? 'Add to bag' : 'Add for quote'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(activeProduct.id)}
                aria-label={saved ? 'Remove from saved items' : 'Save item'}
                className={`px-3.5 border rounded-[3px] transition-colors ${
                  saved
                    ? 'border-[#C22719] text-[#C22719] bg-[#FDF3F2]'
                    : 'border-[#D2D1CC] text-[#111110] hover:border-[#111110]'
                }`}
              >
                <Heart
                  className="w-4 h-4"
                  fill={saved ? 'currentColor' : 'none'}
                />
              </button>
            </div>

            <a
              href={getWhatsAppUrl(whatsappNumber, enquiryMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 border border-[#111110] text-[#111110] hover:bg-[#111110] hover:text-white font-semibold text-[13.5px] py-2.5 px-4 rounded-[3px] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Ask price &amp; stock on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
