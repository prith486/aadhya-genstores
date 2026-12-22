import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import {
  getStoreOpenStatus,
  WEEKLY_STORE_HOURS,
  type StoreOpenStatus,
} from '../../data/storeHours';

export function useStoreOpenStatus(): StoreOpenStatus {
  const [status, setStatus] = useState<StoreOpenStatus>(() =>
    getStoreOpenStatus()
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setStatus(getStoreOpenStatus());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return status;
}

export function StoreStatusBadge({
  status,
  compact = false,
}: {
  status: StoreOpenStatus;
  compact?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border font-semibold whitespace-nowrap ${
        compact
          ? 'px-2 py-0.5 text-[11.5px]'
          : 'px-2.5 py-1 text-[12px]'
      } ${
        status.isOpen
          ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#166534]'
          : 'bg-[#FDF3F2] border-[#F3C8C3] text-[#991B1B]'
      }`}
    >
      <span
        className={`w-[6px] h-[6px] rounded-full shrink-0 ${
          status.isOpen ? 'bg-[#16A34A]' : 'bg-[#C22719]'
        }`}
        aria-hidden="true"
      />
      <span>{status.statusLabel}</span>
    </span>
  );
}

export function StoreHoursCard({ status }: { status: StoreOpenStatus }) {
  return (
    <section
      aria-label="Weekly operating hours"
      className="bg-[#FAF9F5] border border-[#E5E4DF] p-4 sm:p-5 w-full"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[14.5px] font-bold text-[#111110] flex items-center gap-2">
            <Clock
              className="w-4 h-4 text-[#C22719] shrink-0"
              strokeWidth={1.85}
            />
            <span>Store Hours</span>
          </h3>
          <p className="mt-1 text-[12px] text-[#555450]">
            {status.detailLabel}
          </p>
        </div>

        <StoreStatusBadge status={status} />
      </div>

      <dl className="mt-3.5 pt-3 border-t border-[#E5E4DF] space-y-1 text-[12.5px]">
        {WEEKLY_STORE_HOURS.map((entry) => {
          const isToday = entry.day === status.todayDay;
          return (
            <div
              key={entry.day}
              className={`flex items-center justify-between gap-3 px-2 py-1 ${
                isToday
                  ? 'bg-white border border-[#E5E4DF] font-semibold text-[#111110]'
                  : 'text-[#4D4C47]'
              }`}
            >
              <dt className="flex items-center gap-1.5">
                <span>{entry.day}</span>
                {isToday && (
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#C22719]">
                    Today
                  </span>
                )}
              </dt>
              <dd className="tabular-nums whitespace-nowrap">{entry.display}</dd>
            </div>
          );
        })}
      </dl>

      <p className="mt-3 text-[11px] text-[#7A7872] leading-snug">
        Public holiday hours may vary — confirm on WhatsApp before visiting.
      </p>
    </section>
  );
}
