export interface DayHours {
  day: string;
  shortDay: string;
  openMinutes: number; // minutes from midnight IST
  closeMinutes: number; // minutes from midnight IST
  display: string;
}

export const STORE_TIMEZONE = 'Asia/Kolkata';

// Matches the store's updated operating hours shown in the footer (9 AM – 9 PM IST).
export const WEEKLY_STORE_HOURS: DayHours[] = [
  { day: 'Monday', shortDay: 'Mon', openMinutes: 540, closeMinutes: 1260, display: '9:00 AM – 9:00 PM' },
  { day: 'Tuesday', shortDay: 'Tue', openMinutes: 540, closeMinutes: 1260, display: '9:00 AM – 9:00 PM' },
  { day: 'Wednesday', shortDay: 'Wed', openMinutes: 540, closeMinutes: 1260, display: '9:00 AM – 9:00 PM' },
  { day: 'Thursday', shortDay: 'Thu', openMinutes: 540, closeMinutes: 1260, display: '9:00 AM – 9:00 PM' },
  { day: 'Friday', shortDay: 'Fri', openMinutes: 540, closeMinutes: 1260, display: '9:00 AM – 9:00 PM' },
  { day: 'Saturday', shortDay: 'Sat', openMinutes: 540, closeMinutes: 1260, display: '9:00 AM – 9:00 PM' },
  { day: 'Sunday', shortDay: 'Sun', openMinutes: 540, closeMinutes: 1260, display: '9:00 AM – 9:00 PM' },
];

export interface StoreOpenStatus {
  isOpen: boolean;
  todayDay: string;
  statusLabel: 'Open now' | 'Closed now';
  detailLabel: string;
}

function formatMinutesTo12Hour(totalMinutes: number): string {
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const mins = totalMinutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function getStoreOpenStatus(now: Date = new Date()): StoreOpenStatus {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: STORE_TIMEZONE,
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Monday';
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? 12);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  const minutesNow = hour * 60 + minute;

  const todayEntry =
    WEEKLY_STORE_HOURS.find((entry) => entry.day === weekday) ||
    WEEKLY_STORE_HOURS[0];

  const isOpen =
    minutesNow >= todayEntry.openMinutes && minutesNow < todayEntry.closeMinutes;

  if (isOpen) {
    return {
      isOpen: true,
      todayDay: todayEntry.day,
      statusLabel: 'Open now',
      detailLabel: `Closes at ${formatMinutesTo12Hour(todayEntry.closeMinutes)} IST`,
    };
  }

  if (minutesNow < todayEntry.openMinutes) {
    return {
      isOpen: false,
      todayDay: todayEntry.day,
      statusLabel: 'Closed now',
      detailLabel: `Opens today at ${formatMinutesTo12Hour(todayEntry.openMinutes)} IST`,
    };
  }

  const todayIndex = WEEKLY_STORE_HOURS.findIndex((d) => d.day === todayEntry.day);
  const tomorrowEntry = WEEKLY_STORE_HOURS[(todayIndex + 1) % 7];

  return {
    isOpen: false,
    todayDay: todayEntry.day,
    statusLabel: 'Closed now',
    detailLabel: `Opens tomorrow at ${formatMinutesTo12Hour(tomorrowEntry.openMinutes)} IST`,
  };
}
