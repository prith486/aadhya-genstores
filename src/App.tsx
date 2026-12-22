import { StoreProvider, useStore } from './context/StoreContext';
import { StoreHeader } from './components/layout/StoreHeader';
import { StoreFooter } from './components/layout/StoreFooter';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { HomeHero } from './components/home/HomeHero';
import { TrustStrip } from './components/home/TrustStrip';
import {
  CategoryRow,
  MobileConvenienceBanner,
} from './components/home/CategoryRow';
import { EverydayFavourites } from './components/home/EverydayFavourites';
import { ServiceSplitBanners } from './components/home/ServiceSplitBanners';
import { AllCategoriesPage } from './components/pages/AllCategoriesPage';
import { CategoryListingPage } from './components/pages/CategoryListingPage';
import { ProductDetailPage } from './components/pages/ProductDetailPage';
import { SearchResultsPage } from './components/pages/SearchResultsPage';
import { WishlistPage } from './components/pages/WishlistPage';
import { OwnerPanelPage } from './components/pages/OwnerPanelPage';
import { BagDrawer } from './components/drawers/BagDrawer';
import { CategoriesDrawer } from './components/drawers/CategoriesDrawer';
import { DepartmentBrowseDrawer } from './components/drawers/DepartmentBrowseDrawer';
import { ProductQuickViewModal } from './components/drawers/ProductQuickViewModal';
import { AccountDrawer } from './components/drawers/AccountDrawer';
import { EnquiryModal } from './components/drawers/EnquiryModal';
import { ToastNotice } from './components/common/ToastNotice';
import { IntroSplash } from './components/common/IntroSplash';
import { SmoothScroll } from './components/common/SmoothScroll';

function AppShell() {
  const { route, activeCategorySlug, activeProductSlug, error } = useStore();

  return (
    <div className="min-h-screen bg-white text-[#111110] flex flex-col pb-[56px] md:pb-0">
      <StoreHeader />

      {error && (
        <div
          role="alert"
          className="bg-[#FDF3F2] border-b border-[#F3C8C3] px-4 py-2.5 text-center text-[13px] text-[#8F1C12]"
        >
          Unable to load the store catalogue right now ({error}). Please refresh
          the page.
        </div>
      )}

      {activeProductSlug ? (
        <ProductDetailPage slug={activeProductSlug} />
      ) : activeCategorySlug ? (
        <CategoryListingPage slug={activeCategorySlug} />
      ) : route === '/search' ? (
        <SearchResultsPage />
      ) : route === '/wishlist' ? (
        <WishlistPage />
      ) : route === '/owner' ? (
        <OwnerPanelPage />
      ) : route === '/categories' ? (
        <AllCategoriesPage />
      ) : (
        <>
          <main className="flex-1">
            {/* Mobile-only first-screen frame: keeps Hero + Trust Strip + 4 category cards balanced above the bottom bar; promo banner starts on scroll */}
            <div className="flex flex-col min-h-[calc(100svh-164px-env(safe-area-inset-bottom))] sm:min-h-[calc(100svh-184px-env(safe-area-inset-bottom))] md:min-h-0 md:block bg-white md:bg-transparent">
              <HomeHero />
              <div className="mt-auto shrink-0 flex flex-col md:contents">
                <TrustStrip />
                <CategoryRow />
              </div>
            </div>
            <MobileConvenienceBanner />
            <EverydayFavourites />
            <ServiceSplitBanners />
          </main>
          <StoreFooter />
        </>
      )}

      <BagDrawer />
      <CategoriesDrawer />
      <DepartmentBrowseDrawer />
      <ProductQuickViewModal />
      <AccountDrawer />
      <EnquiryModal />
      <ToastNotice />
      <IntroSplash />
      <SmoothScroll />
      <MobileBottomNav />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
