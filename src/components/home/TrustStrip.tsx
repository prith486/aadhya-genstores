import { Headphones, ShieldCheck, Store, Truck, Zap } from 'lucide-react';

const DESKTOP_TRUST_ITEMS = [
  { icon: Truck, label: 'Free shipping above ₹499' },
  { icon: Zap, label: 'Same-day local delivery*' },
  { icon: Store, label: 'In-store pickup available' },
  { icon: Headphones, label: 'Support: 9 AM – 9 PM' },
];

const MOBILE_TRUST_ITEMS = [
  { icon: Truck, line1: 'Free delivery', line2: 'above ₹499' },
  { icon: Zap, line1: 'Same-day', line2: 'local delivery*' },
  { icon: ShieldCheck, line1: 'In-store', line2: 'pickup ready' },
];

export function TrustStrip() {
  return (
    <section
      aria-label="Store service highlights"
      className="w-full bg-white md:bg-white md:border-y md:border-[#E5E4DF]"
    >
      {/* Mobile-only 3-column rounded pill strip — airy stacked layout */}
      <div className="md:hidden px-4 pt-4 pb-2">
        <div className="bg-[#FAFAFA] border border-[#E5E5E2] rounded-[14px] py-3.5 px-1.5 grid grid-cols-3 divide-x divide-[#E5E5E2]">
          {MOBILE_TRUST_ITEMS.map(({ icon: Icon, line1, line2 }) => (
            <div
              key={line1}
              className="flex flex-col items-center justify-center gap-1.5 px-1.5 text-center min-w-0"
            >
              <Icon
                className="w-[18px] h-[18px] text-[#1D1916] shrink-0"
                strokeWidth={1.65}
              />
              <span className="text-[10px] min-[360px]:text-[10.5px] min-[390px]:text-[11.5px] font-medium text-[#1D1916] leading-[1.24] break-words">
                {line1}
                <br />
                <span className="text-[#5C5349] font-normal">{line2}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop / Tablet: original 4-column hairline-divided strip (unchanged) */}
      <div className="hidden md:block max-w-[1440px] mx-auto px-8 lg:px-10">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {DESKTOP_TRUST_ITEMS.map(({ icon: Icon, label }, idx) => (
            <div
              key={label}
              className="relative flex items-center justify-center gap-2.5 px-4 py-[18px] text-center"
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
              <span className="text-[13.5px] font-medium text-[#1A1917] leading-[1.24] whitespace-nowrap">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
