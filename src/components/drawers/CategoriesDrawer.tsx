import { useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function CategoriesDrawer() {
  const { isCategoriesOpen, setCategoriesOpen, categories, openBrowse } =
    useStore();

  useEffect(() => {
    if (!isCategoriesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCategoriesOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCategoriesOpen, setCategoriesOpen]);

  if (!isCategoriesOpen) return null;

  const totalSubcategories = categories.reduce(
    (sum, cat) => sum + (cat.subcategories?.length || 0),
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="All 16 categories"
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={() => setCategoriesOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-[680px] bg-white h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-[#E5E4DF] flex items-center justify-between">
          <div>
            <h2 className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-[#111110]">
              All {categories.length} departments
            </h2>
            <p className="text-[13px] text-[#7A7872] tabular-nums">
              {totalSubcategories} subcategories across Adhya’s catalogue
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCategoriesOpen(false)}
            aria-label="Close categories"
            className="p-2 text-[#1A1917] hover:text-[#C22719]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#ECEBE6]">
          {categories.map((cat) => (
            <div key={cat.id} className="py-5 first:pt-1">
              <div className="flex items-baseline justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setCategoriesOpen(false);
                    openBrowse({
                      title: cat.name,
                      subtitle:
                        cat.product_count > 0
                          ? `${cat.product_count} products across ${cat.subcategories.length} subcategories`
                          : 'Currently stocked in-store · ask us on WhatsApp',
                      mode: 'category',
                      slug: cat.slug,
                    });
                  }}
                  className="text-left group inline-flex items-center gap-2 font-display text-[17px] font-bold text-[#111110] hover:text-[#C22719] transition-colors"
                >
                  <span>{cat.name}</span>
                  <ArrowRight className="w-4 h-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                </button>
                <span className="text-[12.5px] tabular-nums text-[#7A7872] shrink-0">
                  {cat.product_count}{' '}
                  {cat.product_count === 1 ? 'item' : 'items'}
                </span>
              </div>

              {cat.subcategories.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
                  {cat.subcategories.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setCategoriesOpen(false);
                        openBrowse({
                          title: sub.name,
                          subtitle: `${cat.name} · ${sub.product_count} items`,
                          mode: 'subcategory',
                          slug: sub.slug,
                        });
                      }}
                      className="text-[13px] text-[#555450] hover:text-[#C22719] transition-colors"
                    >
                      {sub.name}{' '}
                      <span className="text-[#9A9891] tabular-nums">
                        ({sub.product_count})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
