import { ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { DEPARTMENT_VISUAL_META } from '../../data/departmentMeta';
import { ProductImage } from '../common/ProductImage';
import { StoreFooter } from '../layout/StoreFooter';

export function AllCategoriesPage() {
  const { categories, navigate, setEnquiryType } = useStore();

  const handleOpenDepartment = (slug: string, serviceModal?: 'printing' | 'gifts') => {
    if (serviceModal) {
      setEnquiryType(serviceModal);
      return;
    }
    navigate(`/categories/${slug}`);
  };

  return (
    <>
      <main className="flex-1 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 pt-5 sm:pt-7 pb-14 sm:pb-16">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[13px] text-[#403F3C]"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="hover:text-[#C22719] transition-colors"
            >
              Home
            </a>
            <span className="text-[#9A9891]" aria-hidden="true">
              /
            </span>
            <span className="text-[#111110] font-medium">All categories</span>
          </nav>

          {/* Hero Title */}
          <div className="mt-5 sm:mt-6 mb-8 sm:mb-10">
            <h1 className="font-display font-extrabold text-[40px] sm:text-[54px] lg:text-[64px] leading-[1.02] tracking-[-0.04em] text-[#0E0E0D]">
              Find your everyday
            </h1>
            <p className="mt-2 sm:mt-2.5 text-[16px] sm:text-[19px] text-[#1F1E1C] font-normal">
              Explore all {categories.length || 16} departments
            </p>
          </div>

          {/* 4x4 Department Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 sm:gap-x-6 gap-y-8 sm:gap-y-10">
            {DEPARTMENT_VISUAL_META.map((dept) => (
              <button
                key={dept.slug}
                type="button"
                onClick={() => handleOpenDepartment(dept.slug, dept.serviceModal)}
                className="group flex flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C22719]"
              >
                <div className="w-full aspect-[1.12/1] overflow-hidden bg-[#F3F1EC] rounded-none">
                  <ProductImage
                    loading="lazy"
                    src={dept.image}
                    alt={dept.title}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
                      dept.imageClassName || ''
                    }`}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 w-full">
                  <div className="min-w-0">
                    <h2 className="font-display text-[17.5px] sm:text-[19px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#111110] group-hover:text-[#C22719] transition-colors">
                      {dept.title}
                    </h2>
                    <p className="mt-1 text-[13px] text-[#403F3C] leading-snug">
                      {dept.subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-[19px] h-[19px] text-[#111110] group-hover:text-[#C22719] group-hover:translate-x-1 transition-all shrink-0"
                    strokeWidth={1.75}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>

      <StoreFooter />
    </>
  );
}
