import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { useStore } from '../../context/StoreContext';

export function SmoothScroll() {
  const {
    route,
    searchQuery,
    isBagOpen,
    isCategoriesOpen,
    isAccountOpen,
    activeProduct,
    browseFilter,
    enquiryType,
  } = useStore();
  const lenisRef = useRef<Lenis | null>(null);

  const hasOpenOverlay = Boolean(
    isBagOpen ||
      isCategoriesOpen ||
      isAccountOpen ||
      activeProduct ||
      browseFilter ||
      enquiryType
  );

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      syncTouch: false,
      autoRaf: true,
    });

    lenisRef.current = lenis;

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Reset scroll cleanly to top when changing routes or searches
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }
  }, [route, searchQuery]);

  // Pause background smooth scroll while a drawer or modal is open
  useEffect(() => {
    if (!lenisRef.current) return;
    if (hasOpenOverlay) {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [hasOpenOverlay]);

  return null;
}
