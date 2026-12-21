import { StoreProvider, useStore } from './context/StoreContext';
import { StoreHeader } from './components/layout/StoreHeader';
import { HomeHero } from './components/home/HomeHero';
import { TrustStrip } from './components/home/TrustStrip';
import { CategoryRow } from './components/home/CategoryRow';
import { EverydayFavourites } from './components/home/EverydayFavourites';
import { ServiceSplitBanners } from './components/home/ServiceSplitBanners';
import { AllCategoriesPage } from './components/pages/AllCategoriesPage';
import { CategoryListingPage } from './components/pages/CategoryListingPage';
import { BagDrawer } from './components/drawers/BagDrawer';
import { CategoriesDrawer } from './components/drawers/CategoriesDrawer';
import { DepartmentBrowseDrawer } from './components/drawers/DepartmentBrowseDrawer';
import { ProductQuickViewModal } from './components/drawers/ProductQuickViewModal';
import { AccountDrawer } from './components/drawers/AccountDrawer';
import { EnquiryModal } from './components/drawers/EnquiryModal';
import { ToastNotice } from './components/common/ToastNotice';

function AppShell() {
  const { route, activeCategorySlug, error } = useStore();

  return (
    <div className="min-h-screen bg-white text-[#111110] flex flex-col">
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

      {activeCategorySlug ? (
        <CategoryListingPage slug={activeCategorySlug} />
      ) : route === '/categories' ? (
        <AllCategoriesPage />
      ) : (
        <main className="flex-1">
          <HomeHero />
          <TrustStrip />
          <CategoryRow />
          <EverydayFavourites />
          <ServiceSplitBanners />
        </main>
      )}

      <BagDrawer />
      <CategoriesDrawer />
      <DepartmentBrowseDrawer />
      <ProductQuickViewModal />
      <AccountDrawer />
      <EnquiryModal />
      <ToastNotice />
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
