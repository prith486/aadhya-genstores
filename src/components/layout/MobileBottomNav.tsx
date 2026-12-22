import { Heart, Home, LayoutGrid, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function MobileBottomNav() {
  const {
    route,
    activeCategorySlug,
    wishlistIds,
    isAccountOpen,
    navigate,
    setAccountOpen,
  } = useStore();

  const isHome = route === '/' && !activeCategorySlug && !isAccountOpen;
  const isCategories =
    (route === '/categories' || Boolean(activeCategorySlug)) && !isAccountOpen;
  const isWishlist = route === '/wishlist' && !isAccountOpen;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFDF8]/95 backdrop-blur-md border-t border-[#E6DACB] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-[56px]">
        <button
          type="button"
          onClick={() => {
            setAccountOpen(false);
            navigate('/');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isHome ? 'text-[#8E1616]' : 'text-[#2B2520]'
          }`}
        >
          <Home
            className="w-[21px] h-[21px]"
            strokeWidth={isHome ? 2.1 : 1.7}
            fill={isHome ? '#8E1616' : 'none'}
          />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountOpen(false);
            navigate('/categories');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isCategories ? 'text-[#8E1616]' : 'text-[#2B2520]'
          }`}
        >
          <LayoutGrid
            className="w-[21px] h-[21px]"
            strokeWidth={isCategories ? 2.1 : 1.7}
          />
          <span>Categories</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountOpen(false);
            navigate('/wishlist');
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isWishlist ? 'text-[#8E1616]' : 'text-[#2B2520]'
          }`}
        >
          <span className="relative">
            <Heart
              className="w-[21px] h-[21px]"
              strokeWidth={isWishlist ? 2.1 : 1.7}
              fill={isWishlist ? '#8E1616' : 'none'}
            />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#8E1616] text-white text-[9.5px] font-bold leading-none inline-flex items-center justify-center tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </span>
          <span>Wishlist</span>
        </button>

        <button
          type="button"
          onClick={() => setAccountOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            isAccountOpen ? 'text-[#8E1616]' : 'text-[#2B2520]'
          }`}
        >
          <User
            className="w-[21px] h-[21px]"
            strokeWidth={isAccountOpen ? 2.1 : 1.7}
          />
          <span>Account</span>
        </button>
      </div>
    </nav>
  );
}
