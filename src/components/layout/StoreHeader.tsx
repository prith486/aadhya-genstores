import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatProductPrice,
  getLocalProductImage,
} from '../../data/catalog';
import { ProductImage } from '../common/ProductImage';

export function StoreHeader() {
  const {
    route,
    activeCategorySlug,
    activeProductSlug,
    searchQuery,
    navigate,
    openProduct,
    openSearch,
    categories,
    products,
    bagCount,
    wishlistIds,
    setBagOpen,
    setAccountOpen,
    openBrowse,
    setEnquiryType,
  } = useStore();

  const [query, setQuery] = useState(searchQuery);

  useEffect(() => {
    if (route === '/search') {
      setQuery(searchQuery);
    }
  }, [route, searchQuery]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [shopAllOpen, setShopAllOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const shopAllRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
      if (
        shopAllRef.current &&
        !shopAllRef.current.contains(e.target as Node)
      ) {
        setShopAllOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setShopAllOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    return products
      .filter((p) => {
        const haystack = [
          p.name,
          p.sku,
          p.brand_name || '',
          p.category_name,
          p.subcategory_name || '',
          p.specifications?.colour || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(trimmed);
      })
      .slice(0, 6);
  }, [products, query]);

  const activeNavDepartmentSlug = useMemo(() => {
    if (activeCategorySlug) return activeCategorySlug;
    if (activeProductSlug) {
      return products.find((p) => p.slug === activeProductSlug)?.category_slug || null;
    }
    return null;
  }, [activeCategorySlug, activeProductSlug, products]);

  const totalMatches = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return 0;
    return products.filter((p) => {
      const haystack = [
        p.name,
        p.sku,
        p.brand_name || '',
        p.category_name,
        p.subcategory_name || '',
        p.specifications?.colour || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    }).length;
  }, [products, query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchFocused(false);
    openSearch(trimmed);
  };

  const navItems: Array<{
    label: string;
    slug?: string;
    highlight?: boolean;
    onClick: () => void;
  }> = [
    {
      label: 'Fashion',
      slug: 'bangles-fashion-accessories',
      onClick: () => navigate('/categories/bangles-fashion-accessories'),
    },
    {
      label: 'Beauty',
      slug: 'beauty-personal-care',
      onClick: () => navigate('/categories/beauty-personal-care'),
    },
    {
      label: 'Home essentials',
      slug: 'daily-home-hygiene',
      onClick: () => navigate('/categories/daily-home-hygiene'),
    },
    {
      label: 'Pooja',
      slug: 'pooja-devotional-items',
      onClick: () => navigate('/categories/pooja-devotional-items'),
    },
    {
      label: 'Stationery',
      slug: 'stationery-writing-materials',
      onClick: () => navigate('/categories/stationery-writing-materials'),
    },
    {
      label: 'Gifting',
      onClick: () => setEnquiryType('gifts'),
    },
    {
      label: 'Services',
      onClick: () => setEnquiryType('printing'),
    },
    {
      label: 'Offers',
      highlight: true,
      onClick: () =>
        openBrowse({
          title: 'Priced Picks & Offers',
          subtitle: 'Items with configured pouch pricing ready to confirm',
          mode: 'offers',
        }),
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white">
      {/* Row 1: Wordmark, Search, Account & Bag */}
      <div className="max-w-[1440px] mx-auto px-3.5 min-[380px]:px-4 sm:px-8 lg:px-10 h-[58px] sm:h-[78px] flex items-center justify-between gap-2 sm:gap-8">
        {/* Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="flex flex-col shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C22719]"
          aria-label="Adhya Fancy & General Store Home"
        >
          <span className="font-display text-[24px] min-[360px]:text-[26px] sm:text-[31px] font-extrabold leading-[0.86] tracking-[-0.045em] text-[#111110]">
            adhya<span className="text-[#C22719]">.</span>
          </span>
          <span className="text-[6.8px] min-[360px]:text-[7.5px] sm:text-[8.5px] font-bold tracking-[0.135em] sm:tracking-[0.145em] text-[#1C1B19] mt-[5px] whitespace-nowrap">
            FANCY &amp; GENERAL STORE
          </span>
        </a>

        {/* Search Bar */}
        <div
          ref={searchRef}
          className="hidden md:block flex-1 max-w-[540px] relative"
        >
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className="w-[17px] h-[17px] text-[#353431] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search for anything..."
              aria-label="Search store catalogue"
              className="w-full h-[42px] pl-10 pr-9 bg-white border border-[#D2D1CC] rounded-[2px] text-[14px] text-[#111110] placeholder:text-[#6B6A65] focus:outline-none focus:border-[#111110] transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7A7872] hover:text-[#111110]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          {searchFocused && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-[calc(100%+4px)] bg-white border border-[#E0DFDA] shadow-[0_12px_32px_rgba(17,17,16,0.10)] z-50">
              {searchResults.length === 0 ? (
                <div className="px-4 py-6 text-center">
                  <p className="text-[14px] text-[#555450]">
                    No products matched “{query.trim()}”.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      setEnquiryType('wholesale');
                    }}
                    className="mt-2 text-[13px] font-semibold text-[#C22719] hover:underline"
                  >
                    Ask us if it’s available in-store →
                  </button>
                </div>
              ) : (
                <div>
                  <ul className="divide-y divide-[#F0EFEA]">
                    {searchResults.map((product) => (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            openProduct(product);
                          }}
                          className="w-full flex items-center gap-3.5 px-3.5 py-2.5 text-left hover:bg-[#F7F6F2] transition-colors"
                        >
                          <ProductImage
                            src={getLocalProductImage(product)}
                            alt={product.name}
                            className="w-11 h-11 object-cover bg-[#F3F1EC] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-semibold text-[#111110] truncate">
                              {product.name}
                            </p>
                            <p className="text-[12px] text-[#7A7872] truncate">
                              {product.sku} · {product.category_name}
                            </p>
                          </div>
                          <span className="text-[13px] font-semibold tabular-nums text-[#111110] whitespace-nowrap shrink-0">
                            {formatProductPrice(product)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {totalMatches > searchResults.length && (
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = query.trim();
                        setSearchFocused(false);
                        openSearch(trimmed);
                      }}
                      className="w-full py-2.5 text-[13px] font-semibold text-[#C22719] border-t border-[#ECEBE6] hover:bg-[#FAF9F6] transition-colors"
                    >
                      View all {totalMatches} results →
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-0.5 min-[360px]:gap-1.5 sm:gap-7 shrink-0">
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className="flex items-center gap-2 text-[14px] font-medium text-[#111110] hover:text-[#C22719] transition-colors whitespace-nowrap shrink-0 p-1.5 sm:px-0 sm:py-2"
            aria-label="Account"
          >
            <User className="w-[19px] h-[19px]" strokeWidth={1.65} />
            <span className="hidden sm:inline">Account</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            className={`flex items-center gap-2 text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 p-1.5 sm:px-0 sm:py-2 relative ${
              route === '/wishlist'
                ? 'text-[#C22719]'
                : 'text-[#111110] hover:text-[#C22719]'
            }`}
            aria-label={`Wishlist${wishlistIds.length > 0 ? `, ${wishlistIds.length} saved items` : ''}`}
          >
            <Heart
              className={`w-[19px] h-[19px] ${
                route === '/wishlist' ? 'fill-[#C22719]' : ''
              }`}
              strokeWidth={1.65}
            />
            <span className="hidden sm:inline">Wishlist</span>
            {wishlistIds.length > 0 && (
              <span className="text-[11px] font-bold tabular-nums bg-[#C22719] text-white min-w-[18px] h-[18px] px-1 rounded-full inline-flex items-center justify-center leading-none">
                {wishlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="flex items-center gap-2 text-[14px] font-medium text-[#111110] hover:text-[#C22719] transition-colors whitespace-nowrap shrink-0 p-1.5 sm:px-0 sm:py-2 relative"
            aria-label={`Shopping bag${bagCount > 0 ? `, ${bagCount} items` : ''}`}
          >
            <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.65} />
            <span className="hidden sm:inline">Bag</span>
            {bagCount > 0 && (
              <span className="text-[11px] font-bold tabular-nums bg-[#C22719] text-white min-w-[18px] h-[18px] px-1 rounded-full inline-flex items-center justify-center leading-none">
                {bagCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-1.5 text-[#111110] hover:text-[#C22719]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-2.5 border-b border-[#ECEBE6]">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search
            className="w-4 h-4 text-[#353431] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for anything..."
            aria-label="Search store catalogue"
            className="w-full h-[38px] pl-9 pr-3 bg-white border border-[#D2D1CC] rounded-[2px] text-[16px] text-[#111110] placeholder:text-[#6B6A65] focus:outline-none focus:border-[#111110]"
          />
        </form>
      </div>

      {/* Row 2: Secondary Category Navigation */}
      <nav
        aria-label="Store departments"
        className="hidden md:block border-t border-[#ECEBE6] border-b border-b-[#E5E4DF] bg-white"
      >
        <div className="max-w-[1440px] mx-auto px-8 lg:px-10 h-[46px] flex items-center justify-between gap-4">
          {/* Shop all dropdown */}
          <div ref={shopAllRef} className="relative h-full flex items-center">
            <button
              type="button"
              onClick={() => setShopAllOpen((v) => !v)}
              aria-expanded={shopAllOpen}
              className={`relative h-full flex items-center gap-1.5 text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                route === '/categories'
                  ? 'text-[#111110]'
                  : 'text-[#111110] hover:text-[#C22719]'
              }`}
            >
              <span>Shop all</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  shopAllOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={2}
              />
              {route === '/categories' && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#C22719]"
                />
              )}
            </button>

            {shopAllOpen && (
              <div className="absolute left-0 top-[calc(100%+1px)] w-[660px] bg-white border border-[#E0DFDA] shadow-[0_16px_40px_rgba(17,17,16,0.12)] p-5 z-50">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#ECEBE6]">
                  <span className="text-[13px] font-bold text-[#111110]">
                    All {categories.length} departments
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShopAllOpen(false);
                      navigate('/categories');
                    }}
                    className="text-[12.5px] font-semibold text-[#C22719] hover:underline"
                  >
                    View all 16 categories page →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setShopAllOpen(false);
                        navigate(`/categories/${cat.slug}`);
                      }}
                      className="flex items-center justify-between py-2 text-left text-[13.5px] text-[#22211F] hover:text-[#C22719] transition-colors"
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      <span className="text-[12px] tabular-nums text-[#7A7872] shrink-0">
                        {cat.product_count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {navItems.map((item) => {
            const isActive = Boolean(
              item.slug && activeNavDepartmentSlug === item.slug
            );
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`relative h-full flex items-center text-[14px] transition-colors whitespace-nowrap shrink-0 ${
                  item.highlight
                    ? 'font-semibold text-[#C22719] hover:text-[#A61F13]'
                    : isActive
                    ? 'font-semibold text-[#111110]'
                    : 'font-medium text-[#1A1917] hover:text-[#C22719]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-2 -right-2 bottom-0 h-[2px] bg-[#C22719]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Nav Panel */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#ECEBE6] border-b border-b-[#E5E4DF] bg-white px-4 py-3">
          <div className="flex flex-col divide-y divide-[#F0EFEA]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/categories');
              }}
              className="py-2.5 text-left text-[14px] font-semibold text-[#111110]"
            >
              Shop all {categories.length || 16} categories
            </button>
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  item.onClick();
                }}
                className={`py-2.5 text-left text-[14px] ${
                  item.highlight
                    ? 'font-semibold text-[#C22719]'
                    : 'font-medium text-[#1A1917]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
