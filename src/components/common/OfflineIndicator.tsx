import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(64px+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 -translate-x-1/2 z-[60] max-w-[calc(100vw-2rem)] inline-flex items-center gap-2 rounded-full bg-[#181614] text-white px-4 py-2 text-[12.5px] font-medium shadow-lg border border-white/10"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F3D6B3] shrink-0" />
      <span className="truncate">
        You&apos;re offline — showing saved store pages
      </span>
    </div>
  );
}
