import { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatProductPrice,
  getLocalProductImage,
  getWhatsAppUrl,
  isPriceConfigured,
} from '../../data/catalog';
import { resolveProductImage } from '../../data/assetMap';
import { DEPARTMENT_VISUAL_MAP } from '../../data/departmentMeta';
import { ProductImage } from '../common/ProductImage';
import { StoreFooter } from '../layout/StoreFooter';
import type { Product } from '../../types/store';

function colourToCss(colourName: string): string {
  const c = colourName.toLowerCase();
  if (c.includes('maroon') || c.includes('wine')) return '#7D0E1B';
  if (c.includes('red') || c.includes('ruby')) return '#C81E1E';
  if (c.includes('pink') || c.includes('magenta') || c.includes('rani'))
    return '#C82560';
  if (c.includes('teal') || c.includes('aqua') || c.includes('turquoise'))
    return '#0E7478';
  if (c.includes('mint')) return '#5FB59A';
  if (c.includes('navy')) return '#1E3060';
  if (c.includes('blue')) return '#1E40AF';
  if (c.includes('emerald') || c.includes('green') || c.includes('mehendi'))
    return '#156B24';
  if (c.includes('purple') || c.includes('violet') || c.includes('amethyst'))
    return '#6B21A8';
  if (c.includes('yellow') || c.includes('mustard') || c.includes('peach'))
    return '#E8B61A';
  if (c.includes('orange') || c.includes('copper')) return '#C86428';
  if (c.includes('silver') || c.includes('steel') || c.includes('rhodium'))
    return 'linear-gradient(135deg, #E8E9EC 0%, #9CA0A8 60%, #D9DBDF 100%)';
  if (c.includes('white') || c.includes('pearl') || c.includes('clear'))
    return '#F8F7F4';
  if (c.includes('black') || c.includes('oxide')) return '#1F1F1F';
  if (c.includes('gold') || c.includes('antique'))
    return 'linear-gradient(135deg, #EED078 0%, #B4872C 60%, #E5C267 100%)';
  return '#B88B2E';
}

function getBaseProductKey(name: string): string | null {
  const idx = name.indexOf(' - ');
  if (idx < 6) return null;
  return name.slice(0, idx).trim();
}

function parseSizes(product: Product): string[] {
  const raw = product.specifications?.size?.trim();
  if (!raw) return [];
  if (raw.includes('/')) {
    return raw
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [raw];
}

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    loading,
    settings,
    navigate,
    openProduct,
    addToBag,
    setBagOpen,
    toggleWishlist,
    isWishlisted,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug) || null,
    [products, slug]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColour, setSelectedColour] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [pinCode, setPinCode] = useState('');
  const [pinResult, setPinResult] = useState<{
    status: 'local' | 'other' | 'invalid';
    message: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'care' | 'delivery'>(
    'details'
  );
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const parsedSizes = useMemo(
    () => (product ? parseSizes(product) : []),
    [product]
  );

  // Distinct colour options stored inside this single product's variants array (e.g., 6-colour / 8-colour charts)
  const variantColours = useMemo(() => {
    if (!product || product.variants.length <= 1) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const v of product.variants) {
      const c = v.colour?.trim();
      if (!c || seen.has(c.toLowerCase())) continue;
      seen.add(c.toLowerCase());
      list.push(c);
    }
    return list;
  }, [product]);

  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
    setPinResult(null);
    setActiveTab('details');
    setSelectedSize(parsedSizes[0] || '');
    setSelectedColour(variantColours[0] || '');
  }, [slug, parsedSizes, variantColours]);

  // Real sibling colour variants that share the exact same product prefix
  const colourSiblings = useMemo(() => {
    if (!product) return [];
    const baseKey = getBaseProductKey(product.name);
    if (!baseKey) return [product];
    const matches = products.filter(
      (p) =>
        p.category_slug === product.category_slug &&
        getBaseProductKey(p.name) === baseKey
    );
    if (matches.length <= 1) return [product];
    // Cap neatly to 8 unique colours while always including the active product
    const seen = new Set<string>();
    const ordered = [product, ...matches.filter((m) => m.id !== product.id)];
    const unique: Product[] = [];
    for (const item of ordered) {
      const col = (item.specifications?.colour || item.name).trim();
      if (seen.has(col.toLowerCase())) continue;
      seen.add(col.toLowerCase());
      unique.push(item);
      if (unique.length >= 8) break;
    }
    return unique;
  }, [product, products]);

  // 4 real related products from the same subcategory/department
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const pool = products.filter((p) => p.id !== product.id);
    const scored = pool.map((p) => {
      let score = 0;
      if (p.subcategory_slug && p.subcategory_slug === product.subcategory_slug)
        score += 6;
      else if (p.category_slug === product.category_slug) score += 3;
      if (isPriceConfigured(p)) score += 2;
      if (p.is_featured) score += 1;
      return { p, score };
    });
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((entry) => entry.p);
  }, [product, products]);

  if (loading) {
    return (
      <>
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-10 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-10 animate-pulse">
            <div className="aspect-square bg-[#F3F1EC]" />
            <div className="space-y-4">
              <div className="h-4 w-32 bg-[#F3F1EC]" />
              <div className="h-10 w-4/5 bg-[#F3F1EC]" />
              <div className="h-8 w-28 bg-[#F3F1EC]" />
              <div className="h-16 w-full bg-[#F3F1EC]" />
              <div className="h-12 w-full bg-[#F3F1EC]" />
            </div>
          </div>
        </main>
        <StoreFooter />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-10 py-20 text-center">
          <h1 className="font-display text-[32px] font-extrabold text-[#111110]">
            Product not found
          </h1>
          <p className="mt-2 text-[15px] text-[#555450]">
            This item isn’t in our recovered catalogue.
          </p>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="adhya-btn-primary mt-6 px-6 py-3 text-[14px] font-semibold"
          >
            Browse all 16 departments
          </button>
        </main>
        <StoreFooter />
      </>
    );
  }

  const galleryImages = product.images
    .map((img) => ({
      src: resolveProductImage(img.url),
      alt: img.alt_text || product.name,
    }))
    .filter((img): img is { src: string; alt: string } => Boolean(img.src));

  const mainImage = galleryImages[activeImageIdx] || galleryImages[0] || null;
  const priced = isPriceConfigured(product);
  const saved = isWishlisted(product.id);
  const deptMeta = DEPARTMENT_VISUAL_MAP[product.category_slug];
  const whatsappNumber = settings?.whatsapp_number || '7676997703';
  const isBangleProduct =
    product.category_slug === 'bangles-fashion-accessories' &&
    product.name.toLowerCase().includes('bangle');

  // Exact matching ProductVariant for the user's selected colour or size
  const selectedVariant = useMemo(() => {
    if (product.variants.length === 0) return undefined;
    if (variantColours.length > 1 && selectedColour) {
      const colMatch = product.variants.find(
        (v) => v.colour?.trim().toLowerCase() === selectedColour.toLowerCase()
      );
      if (colMatch) {
        if (selectedSize && colMatch.size === selectedSize) return colMatch;
        return colMatch;
      }
    }
    if (selectedSize) {
      const sizeMatch = product.variants.find(
        (v) => v.size?.trim() === selectedSize
      );
      if (sizeMatch) return sizeMatch;
    }
    return product.variants[0];
  }, [product, variantColours.length, selectedColour, selectedSize]);

  const effectiveColour =
    selectedColour || (product.specifications?.colour ? String(product.specifications.colour) : '');

  const buyNowMessage = [
    `Hello Adhya Fancy & General Store, I would like to order / check availability:`,
    `• Product: ${product.name}`,
    `• SKU: ${selectedVariant?.sku || product.sku}`,
    `• Quantity: ${quantity}`,
    selectedSize ? `• Size: ${selectedSize}` : null,
    effectiveColour ? `• Colour: ${effectiveColour}` : null,
    priced
      ? `• Listed price: ${formatProductPrice(product)} each`
      : '• Price: Please confirm',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCheckPin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setPinResult({
        status: 'invalid',
        message: 'Please enter a valid 6-digit PIN code.',
      });
      return;
    }
    if (cleaned === '560105' || cleaned.startsWith('560')) {
      setPinResult({
        status: 'local',
        message:
          cleaned === '560105'
            ? 'Same-day local pickup & delivery check available near Yaranadahalli (560105).'
            : `Bengaluru PIN ${cleaned} — local delivery / pickup eligibility can be confirmed with our store.`,
      });
    } else {
      setPinResult({
        status: 'other',
        message: `Shipping availability and charges to ${cleaned} are confirmed directly via WhatsApp before dispatch.`,
      });
    }
  };

  const handleBuyNow = () => {
    addToBag(product, quantity, selectedVariant);
    setBagOpen(true);
  };

  const detailRows: Array<{ label: string; value: string }> = [
    { label: 'SKU', value: product.sku },
    { label: 'Department', value: product.category_name },
    ...(product.subcategory_name
      ? [{ label: 'Subcategory', value: product.subcategory_name }]
      : []),
    ...(product.brand_name ? [{ label: 'Brand', value: product.brand_name }] : []),
    ...(product.pack_size
      ? [{ label: 'Set includes', value: product.pack_size }]
      : []),
    ...(product.specifications?.colour
      ? [{ label: 'Colour', value: String(product.specifications.colour) }]
      : []),
    ...(product.specifications?.size
      ? [{ label: 'Size', value: String(product.specifications.size) }]
      : []),
    { label: 'GST rate', value: `${product.gst_rate}%` },
    ...(product.specifications?.price_status
      ? [
          {
            label: 'Price status',
            value: String(product.specifications.price_status),
          },
        ]
      : []),
  ];

  const shortColourLabel = (full: string) => {
    const cleaned = full.split('/')[0].trim();
    return cleaned.length > 14 ? cleaned.slice(0, 13) + '…' : cleaned;
  };

  return (
    <>
      <main className="flex-1 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-5 pb-14 sm:pb-16">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[12.5px] sm:text-[13px] text-[#403F3C] mb-5 sm:mb-6"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="hover:text-[#C22719] transition-colors"
            >
              Home
            </a>
            <span className="text-[#9A9891]" aria-hidden="true">
              /
            </span>
            <a
              href={`/categories/${product.category_slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/categories/${product.category_slug}`);
              }}
              className="hover:text-[#C22719] transition-colors"
            >
              {deptMeta?.navLabel || product.category_name}
            </a>
            {product.subcategory_name && (
              <>
                <span className="text-[#9A9891]" aria-hidden="true">
                  /
                </span>
                <a
                  href={`/categories/${product.category_slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/categories/${product.category_slug}`);
                  }}
                  className="hover:text-[#C22719] transition-colors"
                >
                  {product.subcategory_name}
                </a>
              </>
            )}
            <span className="text-[#9A9891]" aria-hidden="true">
              /
            </span>
            <span className="text-[#111110] font-medium truncate max-w-[320px]">
              {product.name}
            </span>
          </nav>

          {/* Main 2-Column Product Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.24fr_0.76fr] gap-8 lg:gap-12 items-start">
            {/* Left Gallery: Vertical Thumbnails + Main Photo */}
            <div className="flex flex-col-reverse sm:flex-row gap-3.5 items-start">
              <div className="flex sm:flex-col gap-3 w-full sm:w-[94px] shrink-0 overflow-x-auto no-scrollbar">
                {(galleryImages.length > 0
                  ? galleryImages
                  : [{ src: null as string | null, alt: product.name }]
                ).map((img, idx) => {
                  const active = idx === activeImageIdx;
                  return (
                    <button
                      key={`${img.src || 'empty'}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={`w-[74px] sm:w-full aspect-square shrink-0 overflow-hidden bg-[#F3F1EC] border transition-colors ${
                        active
                          ? 'border-[#C22719] ring-1 ring-[#C22719]'
                          : 'border-[#E5E4DF] hover:border-[#111110]'
                      }`}
                    >
                      <ProductImage
                        src={img.src}
                        alt={img.alt}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 w-full aspect-[0.95/1] sm:aspect-[0.94/1] bg-[#F3F1EC] overflow-hidden rounded-none">
                <ProductImage
                  src={mainImage?.src || null}
                  alt={mainImage?.alt || product.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Sticky Contiguous Purchase Module */}
            <div className="lg:sticky lg:top-[142px] flex flex-col">
              <p className="text-[13px] font-medium text-[#2B2A27]">
                {deptMeta?.heroTitle || product.category_name}
              </p>

              <h1 className="mt-1.5 font-display font-extrabold text-[30px] sm:text-[38px] lg:text-[42px] leading-[1.06] tracking-[-0.03em] text-[#0E0E0D]">
                {product.name}
              </h1>

              {/* Price Block */}
              <div className="mt-3">
                <div className="flex items-baseline gap-3">
                  <span
                    className={`tabular-nums ${
                      priced
                        ? 'text-[30px] sm:text-[34px] font-extrabold text-[#111110]'
                        : 'text-[22px] sm:text-[25px] font-bold text-[#111110]'
                    }`}
                  >
                    {formatProductPrice(product)}
                  </span>
                  {priced && product.mrp > product.selling_price && (
                    <>
                      <span className="text-[16px] text-[#7A7872] line-through tabular-nums">
                        ₹{product.mrp}
                      </span>
                      {product.discount_percentage > 0 && (
                        <span className="text-[13.5px] font-bold text-[#C22719] tabular-nums">
                          {product.discount_percentage}% off
                        </span>
                      )}
                    </>
                  )}
                </div>
                <p className="text-[12.5px] text-[#555450] mt-0.5">
                  {priced
                    ? `GST ${product.gst_rate}% · ${product.specifications?.price_status || 'Confirm final price at store'}`
                    : `Price pending confirmation · GST ${product.gst_rate}%`}
                </p>
              </div>

              {/* Short Description */}
              <p className="mt-4 text-[14.5px] leading-[1.52] text-[#22211F]">
                {product.short_description}
              </p>

              {/* Colour Selector (multi-colour variant chart OR real sibling links) */}
              {variantColours.length > 1 ? (
                <div className="mt-5">
                  <p className="text-[13.5px] text-[#111110]">
                    <span className="font-bold">Colour:</span>{' '}
                    <span>{selectedColour || variantColours[0]}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-3">
                    {variantColours.map((col) => {
                      const isCurrent =
                        (selectedColour || variantColours[0]) === col;
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setSelectedColour(col)}
                          title={col}
                          aria-label={`Select colour ${col}`}
                          aria-pressed={isCurrent}
                          className="flex flex-col items-center gap-1 group"
                        >
                          <span
                            className={`w-[32px] h-[32px] rounded-full transition-transform ${
                              isCurrent
                                ? 'ring-2 ring-offset-2 ring-[#C22719]'
                                : 'ring-1 ring-[#D2D1CC] group-hover:ring-[#111110]'
                            }`}
                            style={{ background: colourToCss(col) }}
                          />
                          <span
                            className={`text-[11px] leading-none max-w-[68px] truncate ${
                              isCurrent
                                ? 'font-semibold text-[#111110]'
                                : 'text-[#555450]'
                            }`}
                          >
                            {shortColourLabel(col)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : product.specifications?.colour ? (
                <div className="mt-5">
                  <p className="text-[13.5px] text-[#111110]">
                    <span className="font-bold">Colour:</span>{' '}
                    <span>{product.specifications.colour}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-3">
                    {colourSiblings.map((sib) => {
                      const col = sib.specifications?.colour || sib.name;
                      const isCurrent = sib.id === product.id;
                      return (
                        <button
                          key={sib.id}
                          type="button"
                          onClick={() => {
                            if (!isCurrent) openProduct(sib);
                          }}
                          title={col}
                          aria-label={`Select colour ${col}`}
                          aria-pressed={isCurrent}
                          className="flex flex-col items-center gap-1 group"
                        >
                          <span
                            className={`w-[32px] h-[32px] rounded-full transition-transform ${
                              isCurrent
                                ? 'ring-2 ring-offset-2 ring-[#C22719]'
                                : 'ring-1 ring-[#D2D1CC] group-hover:ring-[#111110]'
                            }`}
                            style={{ background: colourToCss(col) }}
                          />
                          <span
                            className={`text-[11px] leading-none max-w-[60px] truncate ${
                              isCurrent
                                ? 'font-semibold text-[#111110]'
                                : 'text-[#555450]'
                            }`}
                          >
                            {shortColourLabel(col)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Size Selector (only when real size spec exists) */}
              {parsedSizes.length > 0 && (
                <div className="mt-5">
                  <p className="text-[13.5px] font-bold text-[#111110] mb-2">
                    Size:
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {parsedSizes.map((sz) => {
                      const active = selectedSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(sz)}
                          aria-pressed={active}
                          className={`min-w-[62px] h-[36px] px-3 text-[13.5px] font-semibold rounded-[7px] transition-all ${
                            active
                              ? 'adhya-chip-active'
                              : 'bg-white border border-[#8A8882] text-[#111110] hover:border-[#111110]'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}

                    {isBangleProduct && (
                      <button
                        type="button"
                        onClick={() => setSizeGuideOpen(true)}
                        className="ml-1 text-[13px] font-semibold text-[#C22719] underline underline-offset-2 hover:text-[#A61F13]"
                      >
                        Size guide
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Quantity Stepper */}
              <div className="mt-5">
                <p className="text-[13.5px] font-bold text-[#111110] mb-2">
                  Quantity:
                </p>
                <div className="inline-flex items-center justify-between w-[132px] h-[40px] border border-[#8A8882] rounded-[3px] bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-full flex items-center justify-center text-[#111110] hover:bg-[#F3F1EC] transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[15px] font-bold tabular-nums text-[#111110]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Increase quantity"
                    className="w-10 h-full flex items-center justify-center text-[#111110] hover:bg-[#F3F1EC] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="mt-6 space-y-2.5">
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => addToBag(product, quantity, selectedVariant)}
                    className="adhya-btn-primary flex-1 h-[48px] font-bold text-[15px] inline-flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.9} />
                    <span>{priced ? 'Add to bag' : 'Add for quote'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={saved ? 'Remove from saved items' : 'Save item'}
                    className={`w-[50px] h-[48px] border rounded-[3px] inline-flex items-center justify-center transition-colors ${
                      saved
                        ? 'border-[#C22719] bg-[#FDF3F2] text-[#C22719]'
                        : 'border-[#111110] text-[#111110] hover:bg-[#F3F1EC]'
                    }`}
                  >
                    <Heart
                      className="w-[19px] h-[19px]"
                      strokeWidth={1.75}
                      fill={saved ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                {priced ? (
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="w-full h-[46px] border border-[#111110] bg-white hover:bg-[#111110] text-[#111110] hover:text-white font-bold text-[15px] rounded-[3px] transition-colors"
                  >
                    Buy now
                  </button>
                ) : (
                  <a
                    href={getWhatsAppUrl(whatsappNumber, buyNowMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-[46px] border border-[#111110] bg-white hover:bg-[#111110] text-[#111110] hover:text-white font-bold text-[15px] rounded-[3px] inline-flex items-center justify-center transition-colors"
                  >
                    Buy now / Request price
                  </a>
                )}
              </div>

              {/* PIN Code Checker */}
              <form
                onSubmit={handleCheckPin}
                className="mt-5 flex items-center gap-2.5"
              >
                <MapPin
                  className="w-[19px] h-[19px] text-[#1A1917] shrink-0"
                  strokeWidth={1.6}
                />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => {
                    setPinCode(e.target.value.replace(/\D/g, ''));
                    if (pinResult) setPinResult(null);
                  }}
                  placeholder="Enter PIN code"
                  aria-label="Enter delivery PIN code"
                  className="flex-1 h-[38px] px-3 border border-[#C9C7C1] rounded-[2px] text-[13.5px] text-[#111110] placeholder:text-[#6B6A65] focus:outline-none focus:border-[#111110]"
                />
                <button
                  type="submit"
                  className="px-1.5 text-[13.5px] font-semibold text-[#C22719] underline underline-offset-2 hover:text-[#A61F13] shrink-0"
                >
                  Check
                </button>
              </form>
              {pinResult && (
                <p
                  className={`mt-2 pl-7 text-[12.5px] leading-snug ${
                    pinResult.status === 'invalid'
                      ? 'text-[#C22719]'
                      : pinResult.status === 'local'
                      ? 'text-[#156B24]'
                      : 'text-[#555450]'
                  }`}
                >
                  {pinResult.message}
                </p>
              )}

              {/* Availability & Store Pickup */}
              <div className="mt-4 space-y-2 text-[13px] text-[#22211F]">
                <p className="flex items-center gap-2.5 font-semibold">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      product.in_stock ? 'bg-[#1D7F30]' : 'bg-[#B45309]'
                    }`}
                  />
                  <span>
                    {product.in_stock
                      ? `In stock (${product.available_stock}) – ready to ship`
                      : 'Availability to be confirmed with store'}
                  </span>
                </p>
                <p className="flex items-start gap-2.5 text-[#403F3C]">
                  <Store
                    className="w-[17px] h-[17px] mt-0.5 text-[#1A1917] shrink-0"
                    strokeWidth={1.6}
                  />
                  <span>
                    In-store pickup available at Yaranadahalli (560105). Check
                    PIN code for local eligibility.
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Tabbed Product Information */}
          <section className="mt-12 sm:mt-14" aria-label="Product information">
            <div className="border-b border-[#E5E4DF] overflow-x-auto no-scrollbar">
              <div
                role="tablist"
                className="flex items-center gap-7 sm:gap-10 min-w-max"
              >
                {[
                  { id: 'details' as const, label: 'Product details' },
                  { id: 'care' as const, label: 'Care instructions' },
                  { id: 'delivery' as const, label: 'Delivery & returns' },
                ].map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative pb-3 text-[14.5px] whitespace-nowrap transition-colors ${
                        active
                          ? 'font-bold text-[#C22719]'
                          : 'font-semibold text-[#1A1917] hover:text-[#C22719]'
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#C22719]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeTab === 'details' && (
              <dl className="divide-y divide-[#ECEBE6] max-w-full">
                {detailRows.map((row) => (
                  <div
                    key={row.label}
                    className="py-3 grid grid-cols-[140px_1fr] sm:grid-cols-[260px_1fr] gap-4 text-[14px]"
                  >
                    <dt className="font-bold text-[#111110]">{row.label}</dt>
                    <dd className="text-[#22211F]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {activeTab === 'care' && (
              <div className="py-5 max-w-[680px] space-y-2.5 text-[14px] leading-relaxed text-[#2B2A27]">
                <p>
                  Store bangles, jewellery, and devotional items in dry pouches
                  or airtight boxes away from direct moisture, perfumes, and
                  hair sprays.
                </p>
                <p>
                  Wipe gently with a soft dry cotton cloth after each use to
                  keep stones, gold-tone finishes, and decorative details bright.
                </p>
              </div>
            )}

            {activeTab === 'delivery' && (
              <div className="py-5 max-w-[720px] space-y-2.5 text-[14px] leading-relaxed text-[#2B2A27]">
                <p>
                  <strong>Store pickup &amp; local delivery:</strong>{' '}
                  {settings?.physical_address ||
                    '#108, Pillappa Building, Near Saphalamma Kattemaraya Temple, Yaranadahalli, Karnataka – 560105'}
                  .
                </p>
                <p>
                  <strong>Support hours:</strong> 10 AM – 9 PM · Phone /
                  WhatsApp:{' '}
                  <span className="tabular-nums font-medium">
                    {settings?.contact_number || '7676997703, 6361076303'}
                  </span>
                </p>
                <p className="text-[#555450]">
                  Final shipping fees, delivery timelines, and return/exchange
                  terms are confirmed directly with the store before dispatch.
                </p>
              </div>
            )}
          </section>

          {/* You may also like (4 real related products) */}
          {relatedProducts.length > 0 && (
            <section
              aria-labelledby="related-products-heading"
              className="mt-12 sm:mt-14 pt-2"
            >
              <h2
                id="related-products-heading"
                className="font-display font-extrabold text-[28px] sm:text-[34px] leading-[1.08] tracking-[-0.03em] text-[#111110] mb-5"
              >
                You may also like
              </h2>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8">
                {relatedProducts.map((rel) => {
                  const relPriced = isPriceConfigured(rel);
                  const relSaved = isWishlisted(rel.id);
                  return (
                    <article key={rel.id} className="group flex flex-col">
                      <div className="relative aspect-square w-full overflow-hidden bg-[#F3F1EC] rounded-none">
                        <button
                          type="button"
                          onClick={() => openProduct(rel)}
                          className="w-full h-full block text-left"
                        >
                          <ProductImage
                            src={getLocalProductImage(rel)}
                            alt={rel.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleWishlist(rel.id)}
                          aria-label={
                            relSaved
                              ? `Remove ${rel.name} from saved items`
                              : `Save ${rel.name}`
                          }
                          className="absolute top-2.5 right-2.5 p-1.5 bg-white/75 backdrop-blur-[2px] text-[#111110] hover:bg-white hover:text-[#C22719] transition-colors"
                        >
                          <Heart
                            className={`w-[17px] h-[17px] ${
                              relSaved ? 'text-[#C22719]' : ''
                            }`}
                            strokeWidth={1.7}
                            fill={relSaved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => openProduct(rel)}
                        className="mt-2.5 text-left text-[13.5px] sm:text-[14px] font-bold leading-[1.3] text-[#111110] hover:text-[#C22719] transition-colors line-clamp-2 min-h-[2.6em]"
                      >
                        {rel.name}
                      </button>

                      <div className="mt-1.5 flex items-center justify-between gap-2 pt-0.5">
                        <span
                          className={`tabular-nums ${
                            relPriced
                              ? 'text-[16px] font-extrabold text-[#111110]'
                              : 'text-[12.5px] sm:text-[13px] font-semibold text-[#555450]'
                          }`}
                        >
                          {formatProductPrice(rel)}
                        </span>

                        <button
                          type="button"
                          onClick={() => addToBag(rel, 1)}
                          aria-label={`Add ${rel.name} to bag`}
                          className="p-1 -mr-1 text-[#111110] hover:text-[#C22719] transition-colors"
                        >
                          <ShoppingCart
                            className="w-[18px] h-[18px]"
                            strokeWidth={1.65}
                          />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Bangle Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Bangle size guide"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setSizeGuideOpen(false)}
          />
          <div className="relative z-10 w-full max-w-[420px] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E4DF]">
              <h3 className="font-display text-[19px] font-extrabold text-[#111110]">
                Indian Bangle Size Guide
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="p-1 text-[#111110] hover:text-[#C22719]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-3 text-[13px] text-[#555450]">
              Measure the inner diameter of a well-fitting bangle to match
              standard Indian bangle sizes.
            </p>
            <table className="mt-4 w-full text-[13.5px] border-t border-[#ECEBE6]">
              <thead>
                <tr className="text-left border-b border-[#ECEBE6] text-[#555450]">
                  <th className="py-2 font-semibold">Size</th>
                  <th className="py-2 font-semibold">Inner Diameter</th>
                  <th className="py-2 font-semibold">Circumference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F0EB] tabular-nums text-[#111110]">
                <tr>
                  <td className="py-2 font-bold">2.2</td>
                  <td className="py-2">5.40 cm</td>
                  <td className="py-2">16.9 cm</td>
                </tr>
                <tr>
                  <td className="py-2 font-bold">2.4</td>
                  <td className="py-2">5.72 cm</td>
                  <td className="py-2">17.9 cm</td>
                </tr>
                <tr>
                  <td className="py-2 font-bold">2.6</td>
                  <td className="py-2">6.03 cm</td>
                  <td className="py-2">18.9 cm</td>
                </tr>
                <tr>
                  <td className="py-2 font-bold">2.8</td>
                  <td className="py-2">6.35 cm</td>
                  <td className="py-2">19.9 cm</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <StoreFooter />
    </>
  );
}
