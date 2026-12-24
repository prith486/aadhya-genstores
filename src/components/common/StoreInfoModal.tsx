import { useEffect } from 'react';
import { Clock, MapPin, MessageCircle, Phone, X } from 'lucide-react';
import { getWhatsAppUrl } from '../../data/catalog';
import type { StoreSettings } from '../../types/store';

export type StoreInfoTopic = 'faqs' | 'shipping' | 'returns' | 'story';

interface StoreInfoModalProps {
  topic: StoreInfoTopic | null;
  settings: StoreSettings | null;
  onClose: () => void;
}

const TOPIC_CONTENT: Record<
  StoreInfoTopic,
  {
    title: string;
    subtitle: string;
    points: Array<{ heading: string; body: string }>;
  }
> = {
  faqs: {
    title: 'Frequently Asked Questions',
    subtitle: 'Quick answers about browsing, pricing, and ordering.',
    points: [
      {
        heading: 'How do I order items?',
        body: 'Add items to your bag and tap “Send order on WhatsApp”. Our store team confirms availability, final total, and delivery or pickup timing.',
      },
      {
        heading: 'Why do some items say “Price on request”?',
        body: 'A few products vary by size, design, or daily market rate. Tap “Add for quote” or ask on WhatsApp and we will share the exact price right away.',
      },
      {
        heading: 'How do I pay for an online order?',
        body: 'After we confirm stock and total on WhatsApp, you can pay by UPI (PhonePe / GPay / Paytm) or cash during in-store pickup / local delivery. You will receive a Paid Receipt PDF once payment is verified.',
      },
      {
        heading: 'Do you do custom gifts and printing?',
        body: 'Yes! Visit the Gifting or Services options to send requirements for photo mugs, name diaries, Xerox copies, lamination, and spiral binding.',
      },
    ],
  },
  shipping: {
    title: 'Shipping & Local Delivery',
    subtitle: 'Pickup ready or fast local delivery from Yaranadahalli.',
    points: [
      {
        heading: 'Free delivery above ₹499',
        body: 'Orders above ₹499 qualify for free local delivery within our service area. Standard delivery charges for smaller orders are confirmed on WhatsApp.',
      },
      {
        heading: 'Same-day local delivery',
        body: 'Confirmed orders placed during store hours (9 AM – 9 PM) are usually dispatched the same day around Yaranadahalli and nearby areas.',
      },
      {
        heading: 'Share your exact location pin',
        body: 'Choose Home Delivery inside your bag and tap “Use my current location” or paste a Google Maps link for quick, accurate drop-off.',
      },
      {
        heading: 'In-store pickup',
        body: 'Select In-store Pickup in your bag to skip waiting—we will pack your items and notify you on WhatsApp when ready to collect.',
      },
    ],
  },
  returns: {
    title: 'Returns & Refunds',
    subtitle: 'Simple, honest help if something isn’t right.',
    points: [
      {
        heading: 'Damaged or wrong items',
        body: 'If an item arrives damaged or doesn’t match your order, message us on WhatsApp with a photo within 24 hours so we can arrange a quick replacement or refund.',
      },
      {
        heading: 'In-store exchange',
        body: 'Unused items in original packaging with your order summary or receipt PDF may be exchanged at the store desk within 3 days (subject to category hygiene rules).',
      },
      {
        heading: 'Non-returnable items',
        body: 'Opened personal care/cosmetic products, customized photo gifts, printed documents, and pooja consumables cannot be returned once fulfilled.',
      },
    ],
  },
  story: {
    title: 'Our Story',
    subtitle: 'Your trusted neighbourhood store in Yaranadahalli.',
    points: [
      {
        heading: 'Everything you need in one place',
        body: 'Adhya Fancy & General Store brings together bangles, jewellery, pooja essentials, stationery, beauty care, daily home needs, groceries, mobile accessories, custom gifts, and quick Xerox/printing services.',
      },
      {
        heading: 'Personal service, online convenience',
        body: 'Browse our catalogue anytime, save favourites to your wishlist, share your order directly on WhatsApp, or walk into our store for friendly help.',
      },
    ],
  },
};

export function StoreInfoModal({
  topic,
  settings,
  onClose,
}: StoreInfoModalProps) {
  useEffect(() => {
    if (!topic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [topic, onClose]);

  if (!topic) return null;

  const content = TOPIC_CONTENT[topic];
  const storeAddress =
    settings?.physical_address ||
    '#108, Pillappa Building, Near Saphalamma Kattemaraya Temple, Yaranadahalli, Karnataka – 560105';
  const storePhone = settings?.contact_number || '7676997703, 6361076303';
  const whatsappUrl = getWhatsAppUrl(
    settings?.whatsapp_number || '7676997703',
    `Hello Adhya Fancy & General Store, I have a question about ${content.title}.`
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div
        data-lenis-prevent
        className="relative z-10 w-full max-w-[540px] max-h-[88vh] overflow-y-auto bg-white rounded-[12px] shadow-2xl border border-[#E5E4DF]"
      >
        <div className="px-6 py-5 border-b border-[#E5E4DF] flex items-start justify-between gap-3 sticky top-0 bg-white">
          <div>
            <h2 className="font-display text-[21px] font-extrabold tracking-[-0.02em] text-[#111110]">
              {content.title}
            </h2>
            <p className="mt-1 text-[13px] text-[#555450]">
              {content.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${content.title}`}
            className="p-1.5 text-[#111110] hover:text-[#8B0D0F] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {content.points.map((pt) => (
            <div key={pt.heading} className="space-y-1">
              <h3 className="text-[14px] font-bold text-[#111110]">
                {pt.heading}
              </h3>
              <p className="text-[13.5px] text-[#403F3C] leading-relaxed">
                {pt.body}
              </p>
            </div>
          ))}

          <div className="pt-4 mt-4 border-t border-[#ECEBE6] space-y-2 text-[12.5px] text-[#403F3C]">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#8B0D0F] shrink-0 mt-0.5" />
              <span>{storeAddress}</span>
            </p>
            <p className="flex items-center gap-2 tabular-nums">
              <Clock className="w-4 h-4 text-[#8B0D0F] shrink-0" />
              <span>Open daily: 9:00 AM – 9:00 PM IST</span>
            </p>
            <p className="flex items-center gap-2 tabular-nums">
              <Phone className="w-4 h-4 text-[#8B0D0F] shrink-0" />
              <span>{storePhone}</span>
            </p>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="adhya-btn-primary w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-[13.5px] font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Ask us on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
