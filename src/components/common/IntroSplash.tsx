import { useEffect, useState } from 'react';

const LETTERS = ['a', 'd', 'h', 'y', 'a'];

const SPLASH_SESSION_KEY = 'adhya_intro_seen_v1';

export function IntroSplash() {
  const [phase, setPhase] = useState<'play' | 'exit' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'done';
    }
    if (window.location.pathname.startsWith('/owner')) {
      return 'done';
    }
    try {
      if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') {
        return 'done';
      }
    } catch {
      // ignore storage errors
    }
    return 'play';
  });

  useEffect(() => {
    if (phase === 'done') return;

    if (phase === 'play') {
      try {
        window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
      const exitTimer = window.setTimeout(() => {
        setPhase('exit');
      }, 1020);
      return () => window.clearTimeout(exitTimer);
    }

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 620);
    return () => window.clearTimeout(doneTimer);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      role="presentation"
      onClick={() => {
        if (phase === 'play') setPhase('exit');
      }}
      style={{
        transition: 'transform 600ms cubic-bezier(0.76, 0, 0.24, 1)',
        transform: phase === 'exit' ? 'translateY(-100%)' : 'translateY(0%)',
      }}
      className={`fixed inset-0 z-[100] bg-[#F6F5EE] border-b border-[#E5E4DF] flex flex-col items-center justify-center select-none ${
        phase === 'exit' ? 'pointer-events-none' : 'cursor-pointer'
      }`}
    >
      <div className="flex flex-col items-center px-6">
        {/* Wordmark reveal */}
        <div
          className="font-display font-extrabold text-[58px] sm:text-[78px] md:text-[92px] leading-[0.95] tracking-[-0.045em] text-[#0E0E0D] flex items-baseline"
          aria-hidden="true"
        >
          {LETTERS.map((char, index) => (
            <span
              key={index}
              className="inline-block overflow-hidden py-1 -my-1"
            >
              <span
                className="adhya-intro-letter inline-block will-change-transform"
                style={{
                  opacity: 0,
                  animation:
                    'adhya-letter-rise 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  animationDelay: `${60 + index * 48}ms`,
                }}
              >
                {char}
              </span>
            </span>
          ))}
          <span
            className="adhya-intro-dot inline-block text-[#C22719] will-change-transform"
            style={{
              opacity: 0,
              animation:
                'adhya-dot-pop 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
              animationDelay: '330ms',
            }}
          >
            .
          </span>
        </div>

        {/* Hairline ink rule */}
        <div className="mt-4 w-[180px] sm:w-[232px] h-[1px] bg-[#DDDAD0] overflow-hidden">
          <div
            className="adhya-intro-rule h-full w-full bg-[#111110] origin-center will-change-transform"
            style={{
              transform: 'scaleX(0)',
              animation:
                'adhya-rule-draw 500ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
              animationDelay: '280ms',
            }}
          />
        </div>

        {/* Subtitle */}
        <p
          className="adhya-intro-sub mt-3.5 text-[10.5px] sm:text-[12px] font-semibold uppercase text-[#3C3B38] will-change-transform whitespace-nowrap"
          style={{
            opacity: 0,
            letterSpacing: '0.24em',
            animation:
              'adhya-sub-fade 460ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
            animationDelay: '410ms',
          }}
        >
          Fancy &amp; General Store
        </p>
      </div>
    </div>
  );
}
