import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'link';
  className?: string;
}

export function PWAInstallButton({
  variant = 'card',
  className = '',
}: PWAInstallButtonProps) {
  const { isInstalled, isInstallable, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = async () => {
    if (isIOS && !isInstallable) {
      setShowIOSGuide(true);
      return;
    }
    await promptInstall();
  };

  return (
    <>
      {variant === 'card' ? (
        <div
          className={`border border-[#E5E4DF] p-4 bg-[#FAF9F6] space-y-2.5 ${className}`}
        >
          <div className="flex items-start gap-2.5">
            <Smartphone className="w-4 h-4 text-[#8B0D0F] shrink-0 mt-0.5" />
            <div>
              <p className="text-[13.5px] font-semibold text-[#111110]">
                Install Adhya Store App
              </p>
              <p className="mt-0.5 text-[12px] text-[#555450] leading-relaxed">
                Add to your home screen for fast one-tap access and offline
                browsing of viewed items.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClick}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[6px] bg-white border border-[#8B0D0F] text-[#8B0D0F] hover:bg-[#8B0D0F] hover:text-white text-[13px] font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Install App</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#8B0D0F] hover:underline underline-offset-4 transition-colors ${className}`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install App</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="How to install on iPhone or iPad"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setShowIOSGuide(false)}
          />
          <div className="relative z-10 w-full max-w-[360px] rounded-[14px] bg-white p-5 shadow-2xl border border-[#E5E4DF] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-[17px] font-bold text-[#111110]">
                  Install on iPhone / iPad
                </h3>
                <p className="mt-1 text-[12.5px] text-[#555450]">
                  Add Adhya Store directly to your home screen in two quick taps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="p-1 text-[#555450] hover:text-[#111110]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="space-y-3 text-[13px] text-[#2A2825]">
              <li className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-[8px] bg-[#FDF3F2] border border-[#F3C8C3] flex items-center justify-center shrink-0">
                  <Share className="w-4 h-4 text-[#8B0D0F]" />
                </span>
                <span>
                  Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-[8px] bg-[#FDF3F2] border border-[#F3C8C3] flex items-center justify-center shrink-0">
                  <PlusSquare className="w-4 h-4 text-[#8B0D0F]" />
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-[8px] bg-[#8B0D0F] hover:bg-[#700A0C] text-white text-[13px] font-semibold transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
