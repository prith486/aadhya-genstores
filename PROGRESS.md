# Adhya Fancy & General Store — Build Progress

## Completed Pages
1. **Homepage (`/`)** — Reference image: `image_f5f99d81.png`
   - **Header (`StoreHeader`)**: Two-row layout with `adhya.` + `FANCY & GENERAL STORE` wordmark, live catalogue search across all 324 recovered products, `Account`, `Bag` (with live count), and 9-item department navigation bar (`Shop all`, `Fashion`, `Beauty`, `Home essentials`, `Pooja`, `Stationery`, `Gifting`, `Services`, `Offers`).
   - **Hero Banner (`HomeHero`)**: Full-bleed warm ivory (`#F6F5EE`) editorial banner with feathered fade over studio still-life photo, bold 3-line headline `Little things. Big everyday joys.`, 2-line subtitle, and `#C22719` `Explore the store →` CTA.
   - **Trust Strip (`TrustStrip`)**: 4-column service bar (`Free shipping above ₹499`, `Same-day local delivery*`, `In-store pickup available`, `Support: 10 AM – 9 PM`) with vertical hairline dividers.
   - **Shop by Category (`CategoryRow`)**: 8 square-image columns linked to the real recovered departments, plus `View all 16 categories →` opening the full 16-department / 87-subcategory drawer.
   - **Everyday Favourites (`EverydayFavourites`)**: 4-column real product grid using authentic recovered records (`#240`, `#380`, `#389`, `#247`) and local `.webp` assets, preserving real configured price (`₹680` for `#380`) and `Price on request` states.
   - **Service Split Banners (`ServiceSplitBanners`)**: 2-column hairline-divided feature cards (`Personalized gifts for every occasion.` and `Print & Xerox services.`).

2. **All Categories Directory (`/categories`)** — Reference image: `image_e589c43f.png`
   - **Active Nav State**: `StoreHeader` displays a brick-red bottom underline beneath `Shop all ⌄` when on `/categories`; History API routing handles `/` ↔ `/categories` cleanly.
   - **Breadcrumb & Hero**: `Home / All categories`, bold headline `Find your everyday`, subtitle `Explore all 16 departments`.
   - **4 × 4 Department Grid (`AllCategoriesPage`)**: All 16 recovered departments in exact order (`categories_cda0b44e.json`), sharp-edged `aspect-[1.12/1]` photos, bold titles, short subtitles, and right-arrow affordances. Retail departments open `DepartmentBrowseDrawer`; Printing & Custom Gifts open their service enquiry modals.
   - **Footer (`StoreFooter`)**: Reusable 5-zone hairline-divided footer (`adhya.` lockup + tagline, `Shop`, `Help`, `About`, `Stay connected` social outline icons).

3. **Department / Category Listing Page (`/categories/:slug`)** — Reference image: `image_62a898d3.png`
   - **Active Nav State**: `StoreHeader` moves the brick-red underline to `Fashion`, `Beauty`, `Home essentials`, `Pooja`, or `Stationery` when viewing that department.
   - **Hero & Tabs**: Breadcrumb (`Home / Fashion / Bangles & accessories`), 2-column editorial hero with wide right banner (`banner_bangles_accessories` for Bangles & Fashion Accessories), and horizontal subcategory tab rail with `2px` brick-red active underline.
   - **Real Sidebar Filters (`CategoryListingPage`)**: Collapsible `Category` checkboxes with real subcategory counts, dual-thumb brick-red `Price` slider (`₹0 – ₹1,500`), 2×5 `Colour` swatches matching real `specifications.colour` values, `Brand` checkboxes with real recovered counts (`Mfs`, `Mayco Gold`, `Riya Shree`, `Pawan Shree`, etc.), and honest `Availability` filters (`In stock`, `Price listed`, `Confirm with store`), plus mobile filter drawer.
   - **Product Grid, Sorting & Pagination**: 4-column sharp-edged product grid with wishlist hearts, real tabular prices / `Price on request`, cart/quote buttons, grid/list toggle, `Sort by` dropdown, and brick-red active pagination (`16` items per page). Reused cleanly across all 16 departments.

4. **Product Detail Page (`/products/:slug`)** — Reference image: `image_b3486517.png`
   - **Active Nav State & Breadcrumb**: Highlights parent department in `StoreHeader`; clickable `Home / Department / Subcategory / Product` breadcrumb.
   - **Gallery & Sticky Purchase Module (`ProductDetailPage`)**: Left thumbnail rail + large sharp-edged main photo using real recovered local `.webp` assets; right sticky purchase module with real category kicker, bold title, configured INR price or `Price on request`, GST/price status note, real sibling colour swatch linking (for multi-colour series like `Stone-Studded Glass Bangles - *`), parsed real size selectors + Indian Bangle Size Guide modal, quantity stepper, brick-red `Add to bag` / `Add for quote`, wishlist heart, `Buy now` / WhatsApp quote link, local PIN code checker anchored to store PIN `560105`, and honest availability/pickup lines.
   - **Tabs & Related Products**: `Product details` table (SKU, Dept, Subcategory, Brand, Set includes, Colour, Size, GST rate, Price status), `Care instructions`, `Delivery & returns` (authentic store address & hours), 4-column `You may also like` real related products, and `StoreFooter`.
   - **Site-Wide Wiring**: Every product card, search suggestion, bag item, saved item, and browse drawer card navigates to `/products/:slug`.

5. **Search Results Page (`/search?q=...`)** — Reference image: `image_ab55f75a.png`
   - **Routing & Header Sync (`StoreContext`, `StoreHeader`)**: History API support for `/search?q=...`, syncing the header search input with the active query and routing Enter submissions and `"View all X results →"` to the Search Results page.
   - **Header & Tabs (`SearchResultsPage`)**: Breadcrumb (`Home / Search`), bold `Results for “{query}”` title, live result count across matching categories, `Suggested:` quick search links, and underlined tab rail (`All results`, `Products`, `Departments & services`) with `2px` `#C22719` active underline.
   - **Sidebar Filters & Mobile Drawer**: Collapsible `Department` checkboxes with live counts, dual-thumb brick-red `Price` slider (`₹0 – ₹2,000`), honest `Availability` filters (`In stock`, `Price listed`, `Confirm with store`), clear-all reset, and mobile slide-over filter drawer.
   - **Results Grid, Sorting & Pagination**: 4-column sharp-edged grid (with grid/list view toggle) displaying matching departments/services (`Explore →` / `Customize →`) alongside real recovered product cards (wishlist heart, INR price or `Price on request`, bag/quote icon button), `Sort by` dropdown (`Relevance`, `Price: Low to High`, `Price: High to Low`, `Name: A–Z`), pagination (`12` per page), empty-state WhatsApp enquiry fallback, and `StoreFooter`.

6. **Wishlist Page (`/wishlist`)** — Reference image: `image_e9a1c013.png`
   - **Routing & Entry Point (`StoreContext`, `AccountDrawer`)**: Registered `/wishlist` History API route and added a `View wishlist` link inside `AccountDrawer` next to `Saved items (N)`.
   - **Header Row (`WishlistPage`)**: Breadcrumb (`Home / Wishlist`), bold `Your wishlist` title, live saved item count, and right-aligned underlined `Continue shopping →` link to `/categories`.
   - **3-Column Saved Items Grid**: Sharp-edged square product cards using real local `.webp` assets, top-right filled red heart remove button, product title, real INR price or `Price on request`, concise `|`-separated recovered specifications (pack/size/colour/brand/SKU), honest availability dot (`In stock` vs `Confirm availability with store`), full-width outlined `Add to bag` / `Add for quote` button aligned across rows, centered underlined `Remove` action, loading skeletons, empty state with CTAs to `/categories` and Bangles & accessories, and `StoreFooter`.

## Interactive Drawers & Modals (Shared)
- `BagDrawer` — Persistent `localStorage` shopping/quote bag, quantity steppers, configured subtotal vs quote-required count, WhatsApp confirmation link (`7676997703`).
- `CategoriesDrawer` — All 16 departments and 87 subcategories with live product counts.
- `DepartmentBrowseDrawer` — Search, filter, and sort across all 324 recovered products.
- `ProductQuickViewModal` — Full recovered product metadata (SKU, Brand, Dept > Subcategory, Colour, Size, Pack Size, GST, Availability, Price Status note), wishlist toggle, and WhatsApp enquiry.
- `AccountDrawer` — Saved wishlist items + authentic store contact/address (`#108, Pillappa Building...`).
- `EnquiryModal` — Pre-filled WhatsApp enquiries for Personalized Gifts, Print & Xerox Services, and Bulk/Store requests.

## Data & Asset Wiring
- `src/data/assetMap.ts` — Local map resolving all **324 / 324** product images to `/assets/aistudio/page_XXX_*.webp`.
- `src/data/catalog.ts` — Loads real `settings_4fa94ddc.json`, `categories_cda0b44e.json`, `products_216713b8.json`, and `storefront_selection_ids_7dbe610e.json` directly from `/public/assets/aistudio/`.
- `src/context/StoreContext.tsx` — Centralized store state, persistent bag/wishlist, and drawer/modal controls.

## Pending Pages (Awaiting Reference Images)
- Approximately 12 remaining reference pages (e.g., Cart, Checkout, Account/Auth, Orders, Printing & Xerox Services, Customized Gifts, Wholesale/Bulk Quotes, Offers/Deals, About, Contact, Policy pages).

## Known Gaps / Configuration Pending
- Original `/images/adhya-logo.png`, 5 studio SVGs (`beauty.svg`, `custom.svg`, `mobile.svg`, `paper.svg`, `printing.svg`), and 11 `.woff2` fonts were not present in `/public/assets/aistudio/`. The `adhya.` wordmark is reproduced typographically in `Plus Jakarta Sans`.
- 317 of 324 products have `price_status: "price_unavailable"` and all 324 are `in_stock: false` in the recovered dataset — preserved honestly as `Price on request` / confirm availability.
- 7 configured-price products (`₹350`–`₹680`) carry handwritten pouch price confirmation notes.
- 12 of 16 departments currently have 0 online products in the recovered JSON (shown with WhatsApp enquiry flow instead of dummy products).
- Production authentication backend, payment gateway credentials, GSTIN (`null`), and printing/gift pricing rules are not yet configured.
