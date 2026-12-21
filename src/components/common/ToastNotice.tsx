import { Check } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function ToastNotice() {
  const { toastMessage } = useStore();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] max-w-[340px] bg-[#111110] text-white px-4 py-3 text-[13.5px] font-medium shadow-lg flex items-center gap-2.5"
    >
      <Check className="w-4 h-4 text-[#F2A49C] shrink-0" />
      <span className="truncate">{toastMessage}</span>
    </div>
  );
}
