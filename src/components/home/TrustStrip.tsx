import { Headphones, Store, Truck, Zap } from 'lucide-react';

const TRUST_ITEMS = [
  { icon: Truck, label: 'Free shipping above ₹499' },
  { icon: Zap, label: 'Same-day local delivery*' },
  { icon: Store, label: 'In-store pickup available' },
  { icon: Headphones, label: 'Support: 10 AM – 9 PM' },
];

export function TrustStrip() {
  return (
    <section
      aria-label="Store service highlights"
      className="w-full bg-white border-y border-[#E5E4DF]"
    >
      <div className="max-w-[1440px] mx-auto px-0 sm:px-8 lg:px-10">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {TRUST_ITEMS.map(({ icon: Icon, label }, idx) => (
            <div
              key={label}
              className={`relative flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 py-4 sm:py-[18px] px-3 sm:px-4 text-center ${
                idx < 2 ? 'border-b border-[#ECEBE6] lg:border-b-0' : ''
              } ${idx % 2 === 1 ? 'border-l border-[#ECEBE6] lg:border-l-0' : ''}`}
            >
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className="hidden lg:block absolute left-0 top-1/2 -translate-y-1/2 w-px h-5 bg-[#D4D3CD]"
                />
              )}
              <Icon
                className="w-[18px] h-[18px] text-[#1C1B19] shrink-0"
                strokeWidth={1.65}
              />
              <span className="text-[12px] sm:text-[13.5px] font-medium text-[#1A1917] leading-[1.3] sm:whitespace-nowrap">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
