import { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getWhatsAppUrl } from '../../data/catalog';

const SERVICE_CONTENT = {
  gifts: {
    title: 'Personalized Gifts',
    description:
      'Enquire about custom photo mugs, name diaries, frames, keychains, and occasion gift combos. Exact pricing is confirmed based on customization.',
    placeholder: 'e.g., 2 ceramic photo mugs with name "Ananya", needed by Friday...',
    options: [
      'Custom photo mug',
      'Name engraved diary / pen',
      'Photo frame printing',
      'Gift box / combo packing',
    ],
  },
  printing: {
    title: 'Print & Xerox Services',
    description:
      'Fast B&W and colour printing, Xerox copies, lamination, scanning, and spiral binding at our Yaranadahalli store.',
    placeholder: 'e.g., 40 pages A4 double-sided B&W print + spiral binding...',
    options: [
      'B&W / Colour printing',
      'Photocopy (Xerox)',
      'Lamination',
      'Spiral binding / Scanning',
    ],
  },
  wholesale: {
    title: 'Store & Bulk Enquiry',
    description:
      'Looking for an item not yet listed online or wholesale quantities? Send your request directly to our store desk.',
    placeholder: 'e.g., Looking for 24 packs of glass bangles in size 2.6...',
    options: [
      'Check in-store availability',
      'Bulk / wholesale quotation',
      'Festival / wedding return gifts',
      'Other request',
    ],
  },
} as const;

export function EnquiryModal() {
  const { enquiryType, setEnquiryType, settings } = useStore();
  const [selectedService, setSelectedService] = useState<string>('');
  const [name, setName] = useState('');
  const [details, setDetails] = useState('');

  useEffect(() => {
    setSelectedService('');
  }, [enquiryType]);

  useEffect(() => {
    if (!enquiryType) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEnquiryType(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enquiryType, setEnquiryType]);

  if (!enquiryType) return null;

  const content = SERVICE_CONTENT[enquiryType];
  const chosenOption = selectedService || content.options[0];
  const whatsappNumber = settings?.whatsapp_number || '7676997703';

  const message = [
    `Hello Adhya Fancy & General Store — ${content.title} Enquiry`,
    name.trim() ? `Name: ${name.trim()}` : null,
    `Service: ${chosenOption}`,
    details.trim() ? `Details: ${details.trim()}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={content.title}
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={() => {
          setSelectedService('');
          setEnquiryType(null);
        }}
      />

      <div className="relative z-10 w-full max-w-[480px] max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white shadow-2xl p-6 sm:p-7">
        <button
          type="button"
          onClick={() => {
            setSelectedService('');
            setEnquiryType(null);
          }}
          aria-label="Close enquiry dialog"
          className="absolute right-4 top-4 p-1.5 text-[#111110] hover:text-[#C22719]"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="font-display text-[23px] font-extrabold tracking-[-0.02em] text-[#111110] pr-8">
          {content.title}
        </h2>
        <p className="mt-2 text-[13.5px] text-[#555450] leading-relaxed">
          {content.description}
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-[12.5px] font-semibold text-[#111110] mb-1.5">
              Select option
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {content.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedService(opt)}
                  className={`px-3 py-2 text-left text-[12.5px] font-medium border transition-colors ${
                    chosenOption === opt
                      ? 'border-[#C22719] bg-[#FDF3F2] text-[#C22719]'
                      : 'border-[#D2D1CC] text-[#22211F] hover:border-[#111110]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="enquiry-name"
              className="block text-[12.5px] font-semibold text-[#111110] mb-1.5"
            >
              Your name
            </label>
            <input
              id="enquiry-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Optional"
              className="w-full h-10 px-3 border border-[#D2D1CC] rounded-[2px] text-[13.5px] focus:outline-none focus:border-[#111110]"
            />
          </div>

          <div>
            <label
              htmlFor="enquiry-details"
              className="block text-[12.5px] font-semibold text-[#111110] mb-1.5"
            >
              Requirements
            </label>
            <textarea
              id="enquiry-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={content.placeholder}
              className="w-full p-3 border border-[#D2D1CC] rounded-[2px] text-[13.5px] focus:outline-none focus:border-[#111110]"
            />
          </div>

          <a
            href={getWhatsAppUrl(whatsappNumber, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="adhya-btn-primary w-full inline-flex items-center justify-center gap-2 font-semibold text-[14px] py-3 px-4"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Send enquiry on WhatsApp</span>
          </a>

          <p className="text-[11.5px] text-[#7A7872] text-center">
            No hidden charges — our team replies during store hours (9 AM – 9
            PM).
          </p>
        </div>
      </div>
    </div>
  );
}
