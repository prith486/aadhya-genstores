import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  ImagePlus,
  Link2,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatINR,
  formatProductPrice,
  getLocalProductImage,
  isPriceConfigured,
} from '../../data/catalog';
import {
  getCurrentGoogleUser,
  getGoogleAccessToken,
  initGoogleAuth,
  signInWithGoogleBasic,
  signInWithGoogleSheets,
  signOutGoogle,
} from '../../lib/googleAuth';
import {
  DEFAULT_OWNER_EMAIL,
  countOwners,
  findAdminEntry,
  isEmailAuthorized,
  isValidEmail,
  normalizeEmail,
  readCachedAdmins,
  saveCachedAdmins,
  type OwnerAccessRole,
  type OwnerAdminEntry,
} from '../../lib/ownerAccess';
import { toSafeExternalUrl } from '../../lib/safeUrl';
import {
  CONNECTED_SHEET_ID_KEY,
  SheetsApiError,
  appendOrderToSheet,
  createStoreSpreadsheet,
  ensureStoreTabs,
  extractSpreadsheetId,
  fetchAdminsFromSheet,
  fetchInventoryFromSheet,
  fetchOrdersFromSheet,
  fetchSheetMetadata,
  readRecentWhatsAppOrders,
  updateOrderRowInSheet,
  upsertInventoryRowInSheet,
  writeAdminsToSheet,
  writeFullInventoryToSheet,
  type InventoryOverride,
  type OrderLineItem,
  type SheetMetadata,
  type StoreOrderRecord,
} from '../../lib/sheetsSync';
import {
  deleteStoreAdminFromSupabase,
  fetchStoreAdminsFromSupabase,
  isSupabaseConfigured,
  productRowToInventoryOverride,
  seedAllProductsToSupabase,
  upsertProductToSupabase,
  upsertStoreAdminToSupabase,
} from '../../lib/supabase';
import { uploadProductImage } from '../../lib/uploadProductImage';
import type { Product } from '../../types/store';
import { GoogleSignInButton } from '../common/GoogleSignInButton';
import { ProductImage } from '../common/ProductImage';
import { ReceiptPreviewModal } from '../common/ReceiptPreviewModal';

type OwnerTab = 'inventory' | 'orders' | 'sheet' | 'access';
type InventoryFilter = 'all' | 'priced' | 'quote' | 'in_stock' | 'out_of_stock';

interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Bank Transfer'] as const;

function makeOrderId(): string {
  const now = new Date();
  const stamp = `${now.getFullYear().toString().slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `ADH-${stamp}-${rand}`;
}

function makeReceiptNo(): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}${String(now.getDate()).padStart(2, '0')}`;
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `RCPT-${stamp}-${rand}`;
}

export function OwnerPanelPage() {
  const {
    products,
    rawProducts,
    inventoryOverrides,
    applyInventoryOverrides,
    refreshLiveCatalog,
    liveCatalogSource,
    settings,
    navigate,
    showToast,
  } = useStore();

  // Auth state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Sheet state
  const [sheetMeta, setSheetMeta] = useState<SheetMetadata | null>(null);
  const [sheetInput, setSheetInput] = useState('');
  const [sharedSheetLoginInput, setSharedSheetLoginInput] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('sheet');
      return fromUrl && extractSpreadsheetId(fromUrl) ? fromUrl.trim() : '';
    } catch {
      return '';
    }
  });
  const [showSharedSheetLogin, setShowSharedSheetLogin] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('sheet');
      return Boolean(fromUrl && extractSpreadsheetId(fromUrl));
    } catch {
      return false;
    }
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Authorized Gmail access list
  const [admins, setAdmins] = useState<OwnerAdminEntry[]>(() =>
    readCachedAdmins()
  );
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<OwnerAccessRole>('staff');
  const [adminFormError, setAdminFormError] = useState<string | null>(null);

  // Tabs & filters
  const [activeTab, setActiveTab] = useState<OwnerTab>('inventory');
  const [invQuery, setInvQuery] = useState('');
  const [invFilter, setInvFilter] = useState<InventoryFilter>('all');

  // Orders state (strictly empty until fetched from real Google Sheet)
  const [orders, setOrders] = useState<StoreOrderRecord[]>([]);
  const [recentWhatsAppOrders, setRecentWhatsAppOrders] = useState<
    StoreOrderRecord[]
  >(() => readRecentWhatsAppOrders());

  // Confirmation modal (mandatory before any mutating Google Sheets write)
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  // Edit product modal
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editMrp, setEditMrp] = useState('');
  const [editSellingPrice, setEditSellingPrice] = useState('');
  const [editPriceStatus, setEditPriceStatus] = useState<
    'configured' | 'price_unavailable'
  >('configured');
  const [editInStock, setEditInStock] = useState(true);
  const [editStockQty, setEditStockQty] = useState('0');
  const [editNotes, setEditNotes] = useState('');
  const [editImageFile, setEditImageFile] = useState<File | null>(null);
  const [editImagePreviewUrl, setEditImagePreviewUrl] = useState<string | null>(
    null
  );
  const [editImageDragOver, setEditImageDragOver] = useState(false);
  const [editUploadProgress, setEditUploadProgress] = useState<number | null>(
    null
  );
  const [isSeedingSupabase, setIsSeedingSupabase] = useState(false);
  const [seedProgress, setSeedProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [supabaseStatusError, setSupabaseStatusError] = useState<string | null>(
    null
  );

  // Mark-paid & PDF preview modals
  const [payingOrder, setPayingOrder] = useState<StoreOrderRecord | null>(null);
  const [payMethod, setPayMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [previewOrder, setPreviewOrder] = useState<StoreOrderRecord | null>(
    null
  );

  // New Order modal
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [ordName, setOrdName] = useState('');
  const [ordPhone, setOrdPhone] = useState('');
  const [ordFulfillment, setOrdFulfillment] = useState<'pickup' | 'delivery'>(
    'pickup'
  );
  const [ordAddress, setOrdAddress] = useState('');
  const [ordMapUrl, setOrdMapUrl] = useState('');
  const [ordNotes, setOrdNotes] = useState('');
  const [ordPayMethod, setOrdPayMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [ordItems, setOrdItems] = useState<OrderLineItem[]>([]);
  const [ordPickerQuery, setOrdPickerQuery] = useState('');

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof SheetsApiError && err.status === 401) {
        setAccessToken(null);
        setNeedsAuth(true);
        setAuthError(
          'Your Google session expired. Please sign in again to continue syncing with Google Sheets.'
        );
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Something went wrong with Google Sheets.';
      setSheetError(message);
      showToast(message);
    },
    [showToast]
  );

  const loadFromConnectedSheet = useCallback(
    async (
      spreadsheetId: string,
      token: string,
      replaceOverrides = false,
      activeEmail?: string | null,
      emailVerified?: boolean
    ) => {
      setIsSyncing(true);
      setSheetError(null);
      try {
        const meta = await fetchSheetMetadata(spreadsheetId, token);
        const ensured = await ensureStoreTabs(meta, token);

        const [fetchedOverrides, fetchedOrders, fetchedAdmins] =
          await Promise.all([
            fetchInventoryFromSheet(spreadsheetId, token),
            fetchOrdersFromSheet(spreadsheetId, token),
            fetchAdminsFromSheet(spreadsheetId, token).catch(() => []),
          ]);

        // Enforce sheet-backed Gmail allowlist (falling back to cached allowlist if Admins tab is empty)
        const checkEmail = activeEmail ?? user?.email;
        const checkVerified = emailVerified ?? user?.emailVerified;
        const normalizedCheckEmail = normalizeEmail(checkEmail || '');
        const isPrimaryOwner =
          normalizedCheckEmail === normalizeEmail(DEFAULT_OWNER_EMAIL) &&
          checkVerified !== false;
        let effectiveAllowlist =
          fetchedAdmins.length > 0 ? fetchedAdmins : readCachedAdmins();
        if (
          !isPrimaryOwner &&
          !isEmailAuthorized(checkEmail, checkVerified, effectiveAllowlist)
        ) {
          await signOutGoogle();
          setUser(null);
          setAccessToken(null);
          setNeedsAuth(true);
          setSheetMeta(null);
          setOrders([]);
          setAuthError(
            `Access restricted: ${
              normalizedCheckEmail || 'This Gmail'
            } is not in the authorized Admins list of this Google Sheet.`
          );
          return false;
        }
        if (
          isPrimaryOwner &&
          !effectiveAllowlist.some(
            (entry) => normalizeEmail(entry.email) === normalizedCheckEmail
          )
        ) {
          effectiveAllowlist = [
            {
              email: normalizedCheckEmail,
              role: 'owner',
              addedBy: 'system',
              addedAt: 'Initial owner',
            },
            ...effectiveAllowlist,
          ];
        }
        setAdmins(effectiveAllowlist);
        saveCachedAdmins(effectiveAllowlist);

        setSheetMeta(ensured);
        try {
          window.localStorage.setItem(CONNECTED_SHEET_ID_KEY, spreadsheetId);
        } catch {
          // ignore
        }

        if (replaceOverrides || Object.keys(fetchedOverrides).length > 0) {
          applyInventoryOverrides(fetchedOverrides);
        }
        setOrders(fetchedOrders);
        setLastSyncedAt(
          new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          })
        );
        return true;
      } catch (err) {
        if (err instanceof SheetsApiError && err.status === 403) {
          setSheetError(
            'This Google account does not have edit permission on the selected Google Sheet.'
          );
        } else {
          handleApiError(err);
        }
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [applyInventoryOverrides, handleApiError, user?.email, user?.emailVerified]
  );

  // Initialize Firebase Google Auth listener (no Sheets scope required for login).
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (authedUser, token) => {
        const cached = readCachedAdmins();
        setAdmins(cached);
        const email = normalizeEmail(authedUser.email || '');
        const isPrimary =
          email === normalizeEmail(DEFAULT_OWNER_EMAIL) &&
          authedUser.emailVerified !== false;

        setUser(authedUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setAuthError(null);
        setIsCheckingAuth(false);

        if (isSupabaseConfigured) {
          void fetchStoreAdminsFromSupabase()
            .then((remoteAdmins) => {
              const activeList = remoteAdmins.length > 0 ? remoteAdmins : cached;
              if (remoteAdmins.length > 0) {
                setAdmins(remoteAdmins);
                saveCachedAdmins(remoteAdmins);
              }
              if (
                !isPrimary &&
                !isEmailAuthorized(
                  authedUser.email,
                  authedUser.emailVerified,
                  activeList
                )
              ) {
                void signOutGoogle();
                setUser(null);
                setAccessToken(null);
                setNeedsAuth(true);
                setAuthError(
                  `Access restricted: ${
                    email || 'This account'
                  } is not authorized to open the Owner Panel.`
                );
              }
            })
            .catch(() => {
              if (
                !isPrimary &&
                !isEmailAuthorized(
                  authedUser.email,
                  authedUser.emailVerified,
                  cached
                )
              ) {
                void signOutGoogle();
                setUser(null);
                setAccessToken(null);
                setNeedsAuth(true);
              }
            });
        } else if (
          !isPrimary &&
          !isEmailAuthorized(authedUser.email, authedUser.emailVerified, cached)
        ) {
          void signOutGoogle();
          setUser(null);
          setAccessToken(null);
          setNeedsAuth(true);
          setAuthError(
            `Access restricted: ${
              email || 'This account'
            } is not authorized to open the Owner Panel.`
          );
        }
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    const existingToken = getGoogleAccessToken();
    const existingUser = getCurrentGoogleUser();
    if (existingUser) {
      const cached = readCachedAdmins();
      setAdmins(cached);
      const isPrimary =
        normalizeEmail(existingUser.email || '') ===
          normalizeEmail(DEFAULT_OWNER_EMAIL) &&
        existingUser.emailVerified !== false;
      if (
        isPrimary ||
        isSupabaseConfigured ||
        isEmailAuthorized(existingUser.email, existingUser.emailVerified, cached)
      ) {
        setUser(existingUser);
        setAccessToken(existingToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      }
    }
    return unsubscribe;
  }, []);

  // Auto-load previously connected sheet ID once signed in
  useEffect(() => {
    if (!accessToken || !user || sheetMeta) return;
    let savedId: string | null = null;
    try {
      savedId = window.localStorage.getItem(CONNECTED_SHEET_ID_KEY);
    } catch {
      savedId = null;
    }
    if (savedId) {
      setSheetInput(savedId);
      void loadFromConnectedSheet(
        savedId,
        accessToken,
        false,
        user.email,
        user.emailVerified
      );
    }
  }, [accessToken, user, sheetMeta, loadFromConnectedSheet]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const providedSheetId = sharedSheetLoginInput.trim()
        ? extractSpreadsheetId(sharedSheetLoginInput)
        : null;
      if (sharedSheetLoginInput.trim() && !providedSheetId) {
        setAuthError('Please paste a valid Google Sheet link or ID.');
        return;
      }

      // Clean Google Sign-In (basic identity only — NO unverified Sheets warning popup)
      const result = await signInWithGoogleBasic();
      const email = normalizeEmail(result.user.email || '');
      const isPrimaryOwner =
        email === normalizeEmail(DEFAULT_OWNER_EMAIL) &&
        result.user.emailVerified !== false;

      let activeAllowlist = readCachedAdmins();

      if (isSupabaseConfigured) {
        const freshIdToken = await result.user.getIdToken();
        try {
          const remoteAdmins = await fetchStoreAdminsFromSupabase(freshIdToken);
          if (remoteAdmins.length > 0) {
            activeAllowlist = remoteAdmins;
          }
        } catch (supaErr) {
          if (!isPrimaryOwner) {
            await signOutGoogle();
            setAuthError(
              supaErr instanceof Error
                ? supaErr.message
                : 'Unable to verify owner access with Supabase.'
            );
            return;
          }
          setSupabaseStatusError(
            supaErr instanceof Error
              ? supaErr.message
              : 'Supabase admin check failed.'
          );
        }
      }

      if (
        !isPrimaryOwner &&
        !isEmailAuthorized(email, result.user.emailVerified, activeAllowlist)
      ) {
        await signOutGoogle();
        setAuthError(
          `Access restricted: ${
            email || 'This account'
          } is not authorized. Ask the store owner to add your Gmail in Owner Panel → Access.`
        );
        return;
      }

      if (
        isPrimaryOwner &&
        !activeAllowlist.some((entry) => normalizeEmail(entry.email) === email)
      ) {
        activeAllowlist = [
          {
            email,
            role: 'owner',
            addedBy: 'system',
            addedAt: 'Initial owner',
          },
          ...activeAllowlist,
        ];
      }

      if (providedSheetId) {
        try {
          window.localStorage.setItem(CONNECTED_SHEET_ID_KEY, providedSheetId);
          setSheetInput(providedSheetId);
        } catch {
          // ignore
        }
      }

      setAdmins(activeAllowlist);
      saveCachedAdmins(activeAllowlist);
      setUser(result.user);
      setAccessToken(getGoogleAccessToken());
      setNeedsAuth(false);
      showToast(`Signed in as ${email}`);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or failed.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const ensureSheetsToken = async (): Promise<string | null> => {
    if (accessToken) return accessToken;
    try {
      const sheetAuth = await signInWithGoogleSheets();
      setAccessToken(sheetAuth.accessToken);
      setUser(sheetAuth.user);
      return sheetAuth.accessToken;
    } catch (err) {
      setSheetError(
        err instanceof Error
          ? err.message
          : 'Google Sheets permission was cancelled.'
      );
      return null;
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setSheetMeta(null);
    setOrders([]);
    showToast('Signed out');
  };

  const handleCreateSheet = async () => {
    const token = await ensureSheetsToken();
    if (!token) return;
    setIsSyncing(true);
    setSheetError(null);
    try {
      const created = await createStoreSpreadsheet(
        token,
        user?.email || undefined
      );
      setSheetMeta(created);
      setSheetInput(created.spreadsheetId);
      try {
        window.localStorage.setItem(
          CONNECTED_SHEET_ID_KEY,
          created.spreadsheetId
        );
      } catch {
        // ignore
      }
      const nextAdmins =
        user?.email && isValidEmail(user.email)
          ? [
              {
                email: normalizeEmail(user.email),
                role: 'owner' as const,
                addedBy: 'sheet-creator',
                addedAt: new Date().toISOString(),
              },
            ]
          : admins;
      setAdmins(nextAdmins);
      saveCachedAdmins(nextAdmins);
      setOrders([]);
      showToast(
        'Created new Google Sheet with Inventory, Orders, and Admins tabs'
      );
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConnectSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setSheetError('Please paste a valid Google Sheet URL or spreadsheet ID.');
      return;
    }
    const token = await ensureSheetsToken();
    if (!token) return;
    const switchingSheet = Boolean(sheetMeta && sheetMeta.spreadsheetId !== id);
    await loadFromConnectedSheet(id, token, switchingSheet);
    showToast(
      switchingSheet
        ? 'Switched to the new Google Sheet'
        : 'Connected to Google Sheet'
    );
  };

  const handleDisconnectSheet = () => {
    setSheetMeta(null);
    setOrders([]);
    setSheetInput('');
    try {
      window.localStorage.removeItem(CONNECTED_SHEET_ID_KEY);
    } catch {
      // ignore
    }
    showToast('Disconnected Google Sheet');
  };

  const requestSyncFullCatalogue = () => {
    if (!sheetMeta || !accessToken) return;
    const sourceList = products.length > 0 ? products : rawProducts;
    setPendingConfirm({
      title: 'Sync full catalogue to Google Sheets?',
      description: `This will replace all rows in the "Inventory" tab of "${sheetMeta.title}" with your current ${sourceList.length} products (including any active price/stock edits).`,
      confirmLabel: `Overwrite Inventory (${sourceList.length} items)`,
      destructive: true,
      onConfirm: async () => {
        await writeFullInventoryToSheet(
          sheetMeta.spreadsheetId,
          sourceList,
          accessToken
        );
        setLastSyncedAt(
          new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          })
        );
        showToast(`Synced ${sourceList.length} products to Google Sheets`);
      },
    });
  };

  const clearEditImageSelection = useCallback(() => {
    setEditImagePreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
    setEditImageFile(null);
    setEditImageDragOver(false);
    setEditUploadProgress(null);
  }, []);

  const closeEditModal = useCallback(() => {
    clearEditImageSelection();
    setEditingProduct(null);
  }, [clearEditImageSelection]);

  const handleSelectEditImageFile = useCallback(
    (file: File | null) => {
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        showToast('Please select a valid image file (JPG, PNG, WebP, or HEIC).');
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        showToast('Image is too large (max 20 MB).');
        return;
      }
      setEditImagePreviewUrl((prev) => {
        if (prev && prev.startsWith('blob:')) {
          URL.revokeObjectURL(prev);
        }
        return URL.createObjectURL(file);
      });
      setEditImageFile(file);
    },
    [showToast]
  );

  const requestSeedSupabase = () => {
    if (!isSupabaseConfigured) {
      showToast('Supabase env keys are not configured yet.');
      return;
    }
    if (!isEmailAuthorized(user?.email, user?.emailVerified, admins)) {
      showToast('Only authorized admin accounts can seed live products.');
      return;
    }
    const sourceList = products.length > 0 ? products : rawProducts;
    setPendingConfirm({
      title: `Push all ${sourceList.length} products to Supabase?`,
      description:
        'Seeds your current prices, stock status, MRPs, and product details into the shared live database so all shoppers see real-time updates. Existing uploaded image URLs are preserved.',
      confirmLabel: `Push ${sourceList.length} items to Supabase`,
      onConfirm: async () => {
        setSupabaseStatusError(null);
        setIsSeedingSupabase(true);
        setSeedProgress({ done: 0, total: sourceList.length });
        try {
          const count = await seedAllProductsToSupabase(
            sourceList,
            inventoryOverrides,
            (done, total) => setSeedProgress({ done, total })
          );
          await refreshLiveCatalog().catch(() => 0);
          showToast(`Pushed ${count} products to Supabase`);
        } catch (err: unknown) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Unable to push products to Supabase.';
          setSupabaseStatusError(msg);
          throw err;
        } finally {
          setIsSeedingSupabase(false);
          setSeedProgress(null);
        }
      },
    });
  };

  const openEditModal = (product: Product) => {
    clearEditImageSelection();
    const existing = inventoryOverrides[product.sku];
    setEditingProduct(product);
    setEditMrp(String(existing?.mrp ?? product.mrp ?? 0));
    setEditSellingPrice(
      String(existing?.selling_price ?? product.selling_price ?? 0)
    );
    setEditPriceStatus(
      isPriceConfigured(product) ? 'configured' : 'price_unavailable'
    );
    setEditInStock(product.in_stock);
    setEditStockQty(String(product.available_stock ?? 0));
    setEditNotes(
      existing?.notes ?? String(product.specifications?.price_status || '')
    );
  };

  const handleSubmitEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    if (!isEmailAuthorized(user?.email, user?.emailVerified, admins)) {
      showToast('Your Google account is not authorized to edit store products.');
      return;
    }

    const canWriteSheet = Boolean(sheetMeta && accessToken);
    if (!isSupabaseConfigured && !canWriteSheet) {
      setSheetError(
        'Connect a Google Sheet or configure Supabase before saving price, stock, or photo edits.'
      );
      setActiveTab('sheet');
      closeEditModal();
      return;
    }

    if (editImageFile && !isSupabaseConfigured) {
      showToast('Configure Supabase Storage first to upload new product photos.');
      return;
    }

    const sellingNum = Number(editSellingPrice) || 0;
    const mrpNum = Number(editMrp) || sellingNum;
    const stockNum = Math.max(0, Math.round(Number(editStockQty) || 0));

    if (editPriceStatus === 'configured' && sellingNum <= 0) {
      showToast('Enter a valid selling price greater than 0, or choose Quote only.');
      return;
    }

    const targetProduct = editingProduct;
    const existingOverride = inventoryOverrides[targetProduct.sku];
    const selectedImage = editImageFile;

    const nextOverrideBase: InventoryOverride = {
      sku: targetProduct.sku,
      mrp: editPriceStatus === 'configured' ? Math.max(mrpNum, sellingNum) : 0,
      selling_price: editPriceStatus === 'configured' ? sellingNum : 0,
      price_status: editPriceStatus,
      in_stock: editInStock,
      available_stock: stockNum,
      notes: editNotes.trim(),
      image_url: existingOverride?.image_url ?? null,
      updated_at: new Date().toISOString(),
    };

    const destinations = [
      isSupabaseConfigured ? 'Supabase live store' : null,
      canWriteSheet ? 'Google Sheets' : null,
    ]
      .filter(Boolean)
      .join(' & ');

    setPendingConfirm({
      title: `Save "${targetProduct.name}" to ${destinations}?`,
      description: [
        editPriceStatus === 'configured'
          ? `Sets price to ${formatINR(nextOverrideBase.selling_price)} (MRP ${formatINR(
              nextOverrideBase.mrp
            )})`
          : 'Sets item to Quote only (price unavailable)',
        `stock: ${editInStock ? `In stock (${stockNum})` : 'Out of stock'}`,
        selectedImage ? 'uploads compressed WebP product photo' : null,
      ]
        .filter(Boolean)
        .join(' · '),
      confirmLabel: selectedImage ? 'Upload & Save' : 'Save Changes',
      onConfirm: async () => {
        let finalOverride: InventoryOverride = { ...nextOverrideBase };

        // 1. Upload compressed WebP photo to Supabase Storage (if selected)
        try {
          if (selectedImage && isSupabaseConfigured) {
            setEditUploadProgress(5);
            const uploadRes = await uploadProductImage(
              selectedImage,
              targetProduct.id,
              (pct) => setEditUploadProgress(pct)
            );
            finalOverride.image_url = uploadRes.publicUrl;
          }
        } catch (err) {
          setEditUploadProgress(null);
          throw err;
        }

        // 2. Upsert product row in Supabase so ALL shoppers see live updates
        if (isSupabaseConfigured) {
          const savedRow = await upsertProductToSupabase({
            id: targetProduct.id,
            sku: targetProduct.sku,
            name: targetProduct.name,
            category: targetProduct.category_name || targetProduct.category_slug,
            mrp: finalOverride.mrp,
            price: finalOverride.selling_price,
            price_on_request: finalOverride.price_status !== 'configured',
            in_stock: finalOverride.in_stock,
            available_stock: finalOverride.available_stock,
            notes: finalOverride.notes || null,
            image_url: finalOverride.image_url ?? null,
          });
          finalOverride = {
            ...finalOverride,
            ...productRowToInventoryOverride(savedRow),
          };
        }

        // 3. Keep Google Sheets "Inventory" tab synced when connected
        if (sheetMeta && accessToken) {
          await upsertInventoryRowInSheet(
            sheetMeta.spreadsheetId,
            targetProduct,
            finalOverride,
            accessToken
          );
        }

        const merged = {
          ...inventoryOverrides,
          [targetProduct.sku]: finalOverride,
        };
        applyInventoryOverrides(merged);
        closeEditModal();
        showToast(`Saved ${targetProduct.sku} to ${destinations}`);
      },
    });
  };

  const handleImportWhatsAppOrder = (waOrder: StoreOrderRecord) => {
    if (!sheetMeta || !accessToken) {
      setActiveTab('sheet');
      showToast('Connect a Google Sheet first before saving paid orders.');
      return;
    }
    // Only completed, paid orders go into the Orders Google Sheet.
    // Open the payment confirmation modal before appending.
    setPayMethod(PAYMENT_METHODS[0]);
    setPayingOrder(waOrder);
  };

  const handleConfirmMarkPaid = () => {
    if (!payingOrder || !sheetMeta || !accessToken) return;
    const isNewSheetOrder = !payingOrder.rowIndex || payingOrder.rowIndex < 2;
    const updatedOrder: StoreOrderRecord = {
      ...payingOrder,
      paymentStatus: 'PAID',
      paymentMethod: payMethod,
      paidAt: new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      receiptNo: payingOrder.receiptNo || makeReceiptNo(),
    };
    setPendingConfirm({
      title: isNewSheetOrder
        ? `Confirm payment & save ${payingOrder.orderId}?`
        : `Mark order ${payingOrder.orderId} as PAID?`,
      description: isNewSheetOrder
        ? `Adds this completed PAID order (${formatINR(
            updatedOrder.configuredSubtotal
          )} via ${payMethod}, receipt ${updatedOrder.receiptNo}) to the "Orders" tab in Google Sheets.`
        : `Updates row in Google Sheets to PAID via ${payMethod} and assigns receipt number ${updatedOrder.receiptNo}.`,
      confirmLabel: isNewSheetOrder ? 'Save PAID order' : 'Confirm PAID in Sheet',
      onConfirm: async () => {
        if (isNewSheetOrder) {
          await appendOrderToSheet(
            sheetMeta.spreadsheetId,
            updatedOrder,
            accessToken
          );
        } else {
          await updateOrderRowInSheet(
            sheetMeta.spreadsheetId,
            updatedOrder,
            accessToken
          );
        }
        const refreshed = await fetchOrdersFromSheet(
          sheetMeta.spreadsheetId,
          accessToken
        );
        setOrders(refreshed);
        setPayingOrder(null);
        showToast(
          isNewSheetOrder
            ? `Paid order ${updatedOrder.orderId} saved (${updatedOrder.receiptNo})`
            : `Marked ${updatedOrder.orderId} paid (${updatedOrder.receiptNo})`
        );
      },
    });
  };

  const handleAddProductToNewOrder = (p: Product) => {
    const firstVar = p.variants[0];
    const configured = isPriceConfigured(p);
    setOrdItems((prev) => [
      ...prev,
      {
        sku: p.sku,
        name: p.name,
        variantLabel: firstVar?.title || p.pack_size || undefined,
        quantity: 1,
        unitPrice: configured ? p.selling_price : 0,
        priceConfigured: configured,
      },
    ]);
    setOrdPickerQuery('');
  };

  const handleSubmitNewOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetMeta || !accessToken) {
      setActiveTab('sheet');
      showToast('Connect a Google Sheet first to log orders.');
      return;
    }
    if (ordItems.length === 0) {
      showToast('Add at least one item to the order.');
      return;
    }
    const configuredSubtotal = ordItems.reduce(
      (sum, it) => sum + (it.priceConfigured ? it.unitPrice * it.quantity : 0),
      0
    );
    const quoteItemCount = ordItems.reduce(
      (sum, it) => sum + (!it.priceConfigured ? it.quantity : 0),
      0
    );
    const orderRecord: StoreOrderRecord = {
      orderId: makeOrderId(),
      date: new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      customerName: ordName.trim() || 'Walk-in Customer',
      customerPhone: ordPhone.trim(),
      fulfillment: ordFulfillment,
      deliveryAddress: ordFulfillment === 'delivery' ? ordAddress.trim() : '',
      deliveryMapUrl:
        ordFulfillment === 'delivery' ? toSafeExternalUrl(ordMapUrl) || '' : '',
      items: ordItems,
      configuredSubtotal,
      quoteItemCount,
      paymentStatus: 'PAID',
      paymentMethod: ordPayMethod,
      paidAt: new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
      receiptNo: makeReceiptNo(),
      notes: ordNotes.trim(),
    };

    setPendingConfirm({
      title: `Save paid order ${orderRecord.orderId} to Google Sheets?`,
      description: `Adds ${orderRecord.items.length} item(s) for ${orderRecord.customerName} (${formatINR(
        orderRecord.configuredSubtotal
      )}, PAID via ${orderRecord.paymentMethod}) to the "Orders" tab.`,
      confirmLabel: 'Save paid order',
      onConfirm: async () => {
        await appendOrderToSheet(
          sheetMeta.spreadsheetId,
          orderRecord,
          accessToken
        );
        const refreshed = await fetchOrdersFromSheet(
          sheetMeta.spreadsheetId,
          accessToken
        );
        setOrders(refreshed);
        setNewOrderOpen(false);
        setOrdName('');
        setOrdPhone('');
        setOrdAddress('');
        setOrdMapUrl('');
        setOrdNotes('');
        setOrdItems([]);
        setOrdPayMethod(PAYMENT_METHODS[0]);
        showToast(`Paid order ${orderRecord.orderId} saved (${orderRecord.receiptNo})`);
      },
    });
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setIsConfirmBusy(true);
    setSheetError(null);
    try {
      await pendingConfirm.onConfirm();
      setPendingConfirm(null);
    } catch (err) {
      setPendingConfirm(null);
      handleApiError(err);
    } finally {
      setIsConfirmBusy(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = invQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (invFilter === 'priced' && !isPriceConfigured(p)) return false;
      if (invFilter === 'quote' && isPriceConfigured(p)) return false;
      if (invFilter === 'in_stock' && !p.in_stock) return false;
      if (invFilter === 'out_of_stock' && p.in_stock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q)
      );
    });
  }, [products, invQuery, invFilter]);

  const pickerMatches = useMemo(() => {
    const q = ordPickerQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, ordPickerQuery]);

  const pricedCount = useMemo(
    () => products.filter((p) => isPriceConfigured(p)).length,
    [products]
  );

  // Loading auth state
  if (isCheckingAuth) {
    return (
      <main className="flex-1 min-h-[65vh] flex items-center justify-center px-4 py-16 bg-white">
        <div className="flex items-center gap-3 text-[14px] text-[#555450]">
          <Loader2 className="w-5 h-5 animate-spin text-[#8B0D0F]" />
          <span>Checking Google sign-in status…</span>
        </div>
      </main>
    );
  }

  // Unauthenticated gate (no fake/seeded data rendered)
  if (needsAuth) {
    return (
      <main className="flex-1 bg-white px-4 sm:px-8 py-12 sm:py-16">
        <div className="max-w-[500px] mx-auto">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#555450] hover:text-[#8B0D0F] mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to store</span>
          </button>

          <div className="border border-[#E5E5E2] rounded-[14px] p-6 sm:p-8 bg-white shadow-sm">
            <div className="w-11 h-11 rounded-[10px] bg-[#FDF3F2] text-[#8B0D0F] flex items-center justify-center mb-4">
              <FileSpreadsheet className="w-6 h-6" strokeWidth={1.7} />
            </div>
            <h1 className="font-serif-editorial text-[28px] sm:text-[32px] font-semibold leading-tight text-[#111110]">
              Owner Panel
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#555450]">
              Restricted access: sign in with an authorized store owner or staff
              Gmail account to manage prices, stock, orders, and paid PDF
              receipts.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 p-3 rounded-[8px] bg-[#FDF3F2] border border-[#F3C8C3] text-[13px] text-[#8F1C12]"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowSharedSheetLogin((v) => !v)}
                className="text-[12.5px] font-medium text-[#8B0D0F] hover:underline"
              >
                {showSharedSheetLogin
                  ? 'Hide shared Store Sheet link'
                  : 'New device with a shared Store Sheet link?'}
              </button>
              {showSharedSheetLogin && (
                <div className="mt-2 space-y-1.5">
                  <input
                    type="text"
                    value={sharedSheetLoginInput}
                    onChange={(e) => setSharedSheetLoginInput(e.target.value)}
                    placeholder="Paste shared Google Sheet URL or ID"
                    className="w-full h-[38px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13px] focus:outline-none focus:border-[#8B0D0F]"
                  />
                  <p className="text-[11.5px] text-[#7A7872]">
                    We verify your Gmail directly against that sheet’s{' '}
                    <strong>Admins</strong> tab and Google Drive permissions.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5">
              <GoogleSignInButton
                onClick={handleSignIn}
                loading={isSigningIn}
              />
            </div>

            <p className="mt-4 text-[12px] text-[#7A7872] leading-relaxed">
              Your Google Sheets access token is kept only in memory for this
              tab and is never stored in browser storage. Every change to your
              sheet asks for confirmation first.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const currentAdminEntry = findAdminEntry(user?.email, admins);
  const canManageAccess = currentAdminEntry?.role === 'owner';
  const totalOwners = countOwners(admins);

  const persistAdmins = async (
    nextList: OwnerAdminEntry[],
    successMsg: string,
    supabaseChange?: { action: 'upsert'; email: string; role: OwnerAccessRole } | { action: 'delete'; email: string }
  ) => {
    if (isSupabaseConfigured && supabaseChange) {
      if (supabaseChange.action === 'upsert') {
        await upsertStoreAdminToSupabase(
          supabaseChange.email,
          supabaseChange.role
        );
      } else {
        await deleteStoreAdminFromSupabase(supabaseChange.email);
      }
    }
    if (sheetMeta && accessToken) {
      await writeAdminsToSheet(sheetMeta.spreadsheetId, nextList, accessToken);
    }
    setAdmins(nextList);
    saveCachedAdmins(nextList);
    showToast(successMsg);
  };

  const handleRequestAddAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminFormError(null);
    const email = normalizeEmail(newAdminEmail);
    if (!isValidEmail(email)) {
      setAdminFormError('Please enter a valid Gmail or email address.');
      return;
    }
    if (findAdminEntry(email, admins)) {
      setAdminFormError(`${email} already has access.`);
      return;
    }
    const nextEntry: OwnerAdminEntry = {
      email,
      role: newAdminRole,
      addedBy: normalizeEmail(user?.email || 'owner'),
      addedAt: new Date().toLocaleDateString('en-IN', {
        dateStyle: 'medium',
      }),
    };
    const nextList = [...admins, nextEntry];
    setPendingConfirm({
      title: `Grant ${newAdminRole} access to ${email}?`,
      description: isSupabaseConfigured
        ? `Adds ${email} directly to your live Supabase store allowlist${
            sheetMeta ? ` and "${sheetMeta.title}" Admins tab` : ''
          }. They can sign in with Google immediately on any device.`
        : sheetMeta
        ? `Adds ${email} to the "Admins" tab in "${sheetMeta.title}".`
        : `Adds ${email} to this browser's authorized list.`,
      confirmLabel: 'Add Gmail',
      onConfirm: async () => {
        await persistAdmins(nextList, `Added ${email} as ${newAdminRole}`, {
          action: 'upsert',
          email,
          role: newAdminRole,
        });
        setNewAdminEmail('');
        setNewAdminRole('staff');
      },
    });
  };

  const handleRequestToggleRole = (entry: OwnerAdminEntry) => {
    const nextRole: OwnerAccessRole =
      entry.role === 'owner' ? 'staff' : 'owner';
    if (entry.role === 'owner' && totalOwners <= 1) {
      showToast('At least one Owner account must remain.');
      return;
    }
    const nextList = admins.map((a) =>
      a.email === entry.email ? { ...a, role: nextRole } : a
    );
    setPendingConfirm({
      title: `Change ${entry.email} to ${nextRole}?`,
      description:
        nextRole === 'owner'
          ? 'Owners can manage prices, stock, orders, AND add/remove other Gmail accounts.'
          : 'Staff can manage prices, stock, and orders, but cannot add or remove Gmail accounts.',
      confirmLabel: `Set as ${nextRole}`,
      onConfirm: async () => {
        await persistAdmins(nextList, `Updated ${entry.email} to ${nextRole}`, {
          action: 'upsert',
          email: entry.email,
          role: nextRole,
        });
      },
    });
  };

  const handleRequestRemoveAdmin = (entry: OwnerAdminEntry) => {
    if (entry.role === 'owner' && totalOwners <= 1) {
      showToast('You cannot remove the last remaining Owner account.');
      return;
    }
    const nextList = admins.filter((a) => a.email !== entry.email);
    setPendingConfirm({
      title: `Remove access for ${entry.email}?`,
      description: `Removes ${entry.email} from the authorized list${
        sheetMeta ? ` in "${sheetMeta.title}"` : ''
      }. To revoke Google Sheet access completely, also remove them from Google Drive sharing.`,
      confirmLabel: 'Remove Gmail',
      destructive: true,
      onConfirm: async () => {
        await persistAdmins(nextList, `Removed ${entry.email}`, {
          action: 'delete',
          email: entry.email,
        });
      },
    });
  };

  return (
    <main className="flex-1 bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5E5E2]">
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#555450] hover:text-[#8B0D0F] mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to storefront</span>
            </button>
            <h1 className="font-serif-editorial text-[28px] sm:text-[34px] font-semibold leading-tight text-[#111110]">
              Owner Panel
            </h1>
            <p className="mt-1 text-[13px] text-[#555450]">
              Signed in as{' '}
              <span className="font-medium text-[#111110]">
                {user?.email || 'Store owner'}
              </span>
              {sheetMeta ? (
                <>
                  {' '}
                  · Sheet:{' '}
                  <span className="font-medium text-[#111110]">
                    {sheetMeta.title}
                  </span>
                </>
              ) : (
                ' · No sheet connected yet'
              )}
              {lastSyncedAt ? ` · Synced ${lastSyncedAt}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sheetMeta && (
              <button
                type="button"
                onClick={() =>
                  accessToken &&
                  loadFromConnectedSheet(sheetMeta.spreadsheetId, accessToken)
                }
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold border border-[#D4D4D0] rounded-[8px] hover:border-[#111110] text-[#111110] disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold border border-[#D4D4D0] rounded-[8px] hover:border-[#8B0D0F] hover:text-[#8B0D0F] text-[#111110]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* Status banner */}
        {sheetError && (
          <div
            role="alert"
            className="mt-4 flex items-start justify-between gap-3 p-3.5 rounded-[10px] bg-[#FDF3F2] border border-[#F3C8C3] text-[13px] text-[#8F1C12]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{sheetError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSheetError(null)}
              aria-label="Dismiss error"
              className="p-0.5 hover:opacity-75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!sheetMeta && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 p-4 rounded-[10px] bg-[#FAFAFA] border border-[#E5E5E2]">
            <div className="text-[13.5px] text-[#322F2B]">
              Connect an existing Google Sheet or create a new one in{' '}
              <strong>Sheet Setup</strong> to save price edits, stock counts,
              and orders.
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('sheet')}
              className="px-4 py-2 rounded-[8px] bg-[#8B0D0F] text-white text-[13px] font-semibold hover:bg-[#700A0C]"
            >
              Open Sheet Setup
            </button>
          </div>
        )}

        {/* Quick stats */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="border border-[#E5E5E2] rounded-[10px] p-3.5 bg-[#FAFAFA]">
            <p className="text-[12px] text-[#666560]">Total products</p>
            <p className="mt-1 text-[22px] font-bold tabular-nums text-[#111110]">
              {products.length}
            </p>
          </div>
          <div className="border border-[#E5E5E2] rounded-[10px] p-3.5 bg-[#FAFAFA]">
            <p className="text-[12px] text-[#666560]">Priced items</p>
            <p className="mt-1 text-[22px] font-bold tabular-nums text-[#111110]">
              {pricedCount}
            </p>
          </div>
          <div className="border border-[#E5E5E2] rounded-[10px] p-3.5 bg-[#FAFAFA]">
            <p className="text-[12px] text-[#666560]">Sheet orders</p>
            <p className="mt-1 text-[22px] font-bold tabular-nums text-[#111110]">
              {orders.length}
            </p>
          </div>
          <div className="border border-[#E5E5E2] rounded-[10px] p-3.5 bg-[#FAFAFA]">
            <p className="text-[12px] text-[#666560]">Paid receipts</p>
            <p className="mt-1 text-[22px] font-bold tabular-nums text-[#166E1D]">
              {orders.filter((o) => o.paymentStatus === 'PAID').length}
            </p>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="mt-6 flex items-center gap-2 border-b border-[#E5E5E2] overflow-x-auto no-scrollbar">
          {[
            { id: 'inventory' as const, label: 'Inventory & Prices', icon: Package },
            { id: 'orders' as const, label: 'Orders & Receipts', icon: ReceiptText },
            { id: 'sheet' as const, label: 'Sheet Setup', icon: FileSpreadsheet },
            { id: 'access' as const, label: 'Access', icon: Users },
          ].map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-[13.5px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-[#8B0D0F] text-[#8B0D0F]'
                    : 'border-transparent text-[#555450] hover:text-[#111110]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: INVENTORY */}
        {activeTab === 'inventory' && (
          <section className="mt-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-[420px]">
                <Search className="w-4 h-4 text-[#7A7872] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={invQuery}
                  onChange={(e) => setInvQuery(e.target.value)}
                  placeholder="Search product name, SKU, or category…"
                  className="w-full h-[40px] pl-9 pr-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] focus:outline-none focus:border-[#111110]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all' as const, label: 'All' },
                  { id: 'priced' as const, label: 'Priced' },
                  { id: 'quote' as const, label: 'Quote only' },
                  { id: 'in_stock' as const, label: 'In stock' },
                  { id: 'out_of_stock' as const, label: 'Out of stock' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setInvFilter(f.id)}
                    className={`px-3 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors ${
                      invFilter === f.id
                        ? 'bg-[#111110] text-white border-[#111110]'
                        : 'bg-white text-[#403F3C] border-[#D4D4D0] hover:border-[#111110]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-[#E5E5E2] rounded-[12px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead className="bg-[#FAFAFA] border-b border-[#E5E5E2] text-[12px] font-semibold text-[#555450]">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3 text-right">MRP</th>
                      <th className="py-3 px-3 text-right">Price</th>
                      <th className="py-3 px-3">Stock</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECE8] text-[13.5px]">
                    {filteredProducts.slice(0, 80).map((p) => {
                      const priced = isPriceConfigured(p);
                      const hasOverride = Boolean(inventoryOverrides[p.sku]);
                      return (
                        <tr key={p.id} className="hover:bg-[#FAFAFA]">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 bg-[#F4F4F2] rounded-[6px] overflow-hidden shrink-0">
                                <ProductImage
                                  src={getLocalProductImage(p)}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-[#111110] truncate max-w-[260px]">
                                  {p.name}
                                </p>
                                <p className="text-[11.5px] text-[#7A7872] flex items-center gap-1.5">
                                  <span>{p.sku}</span>
                                  {hasOverride && (
                                    <span className="text-[#166E1D] font-semibold">
                                      · Synced
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-[12.5px] text-[#555450]">
                            {p.category_name}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-[#7A7872]">
                            {priced && p.mrp > 0 ? formatINR(p.mrp) : '—'}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#111110]">
                            {formatProductPrice(p)}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${
                                p.in_stock ? 'text-[#166E1D]' : 'text-[#9A3412]'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  p.in_stock ? 'bg-[#16A34A]' : 'bg-[#EA580C]'
                                }`}
                              />
                              {p.in_stock
                                ? `In (${p.available_stock})`
                                : 'Out / Confirm'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px] font-semibold border border-[#D4D4D0] rounded-[6px] hover:border-[#8B0D0F] hover:text-[#8B0D0F]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {filteredProducts.length > 80 && (
                <p className="px-4 py-2.5 text-[12px] text-[#7A7872] bg-[#FAFAFA] border-t border-[#E5E5E2]">
                  Showing first 80 of {filteredProducts.length} matching items.
                  Use the search box to find a specific SKU or name.
                </p>
              )}
              {filteredProducts.length === 0 && (
                <p className="px-4 py-10 text-center text-[13.5px] text-[#7A7872]">
                  No products match this search or filter.
                </p>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: ORDERS & RECEIPTS */}
        {activeTab === 'orders' && (
          <section className="mt-5 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-[#111110]">
                  Sheet Orders &amp; PDF Receipts
                </h2>
                <p className="text-[13px] text-[#555450]">
                  Only completed, paid orders are saved to the Orders Google
                  Sheet. Unpaid WhatsApp enquiries stay off the sheet until
                  payment is confirmed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewOrderOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-[#8B0D0F] text-white text-[13.5px] font-semibold hover:bg-[#700A0C]"
              >
                <Plus className="w-4 h-4" />
                <span>Log paid order</span>
              </button>
            </div>

            {/* Recent WhatsApp Orders Import Helper */}
            {recentWhatsAppOrders.length > 0 && (
              <div className="border border-[#E5E5E2] rounded-[12px] p-4 bg-[#FAFAFA] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-bold text-[#111110]">
                    Recent WhatsApp orders on this device
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setRecentWhatsAppOrders(readRecentWhatsAppOrders())
                    }
                    className="text-[12px] font-medium text-[#8B0D0F] hover:underline"
                  >
                    Reload list
                  </button>
                </div>
                <div className="space-y-2">
                  {recentWhatsAppOrders.slice(0, 5).map((wa) => {
                    const alreadyInSheet = orders.some(
                      (o) => o.orderId === wa.orderId
                    );
                    return (
                      <div
                        key={wa.orderId}
                        className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E5E5E2] rounded-[8px] px-3.5 py-2.5"
                      >
                        <div className="text-[13px]">
                          <p className="font-semibold text-[#111110]">
                            {wa.orderId} · {wa.customerName || 'WhatsApp buyer'}
                          </p>
                          <p className="text-[12px] text-[#555450]">
                            {wa.items.length} item(s) ·{' '}
                            {formatINR(wa.configuredSubtotal)} ·{' '}
                            {wa.fulfillment === 'delivery'
                              ? 'Home Delivery'
                              : 'In-store Pickup'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewOrder(wa)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-semibold border border-[#D4D4D0] rounded-[6px] hover:border-[#111110]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview PDF</span>
                          </button>
                          {alreadyInSheet ? (
                            <span className="text-[12px] font-semibold text-[#166E1D] inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Saved
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleImportWhatsAppOrder(wa)}
                              className="px-3 py-1.5 text-[12px] font-semibold rounded-[6px] bg-[#166534] text-white hover:bg-[#14532D]"
                            >
                              Confirm Paid &amp; Save
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sheet orders list */}
            {!sheetMeta ? (
              <div className="border border-dashed border-[#D4D4D0] rounded-[12px] p-10 text-center">
                <p className="text-[14px] font-semibold text-[#111110]">
                  No Google Sheet connected
                </p>
                <p className="mt-1 text-[13px] text-[#555450]">
                  Connect or create your sheet in Sheet Setup to load and store
                  orders.
                </p>
              </div>
            ) : orders.length === 0 ? (
              <div className="border border-dashed border-[#D4D4D0] rounded-[12px] p-10 text-center">
                <p className="text-[14px] font-semibold text-[#111110]">
                  No orders in the sheet yet
                </p>
                <p className="mt-1 text-[13px] text-[#555450]">
                  Click “Log paid order” above or confirm payment on a recent
                  WhatsApp order to add completed receipts to your sheet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const isPaid = order.paymentStatus === 'PAID';
                  return (
                    <article
                      key={`${order.orderId}-${order.rowIndex ?? 0}`}
                      className="border border-[#E5E5E2] rounded-[12px] p-4 sm:p-5 bg-white"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[15px] font-bold text-[#111110] tabular-nums">
                              {order.orderId}
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                isPaid
                                  ? 'bg-[#ECFDF3] text-[#166534] border border-[#BBF7D0]'
                                  : 'bg-[#FDF3F2] text-[#8B0D0F] border border-[#F3C8C3]'
                              }`}
                            >
                              {isPaid ? 'PAID' : 'UNPAID'}
                            </span>
                            {order.receiptNo && (
                              <span className="text-[11.5px] font-medium text-[#555450] tabular-nums">
                                {order.receiptNo}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[13px] text-[#403F3C]">
                            {order.customerName || 'Customer'}
                            {order.customerPhone
                              ? ` · ${order.customerPhone}`
                              : ''}{' '}
                            ·{' '}
                            {order.fulfillment === 'delivery'
                              ? 'Home Delivery'
                              : 'In-store Pickup'}
                          </p>
                          <p className="text-[12px] text-[#7A7872]">
                            {order.date}
                            {isPaid && order.paymentMethod
                              ? ` · Paid via ${order.paymentMethod}`
                              : ''}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-[18px] font-bold tabular-nums text-[#111110]">
                            {formatINR(order.configuredSubtotal)}
                          </p>
                          {order.quoteItemCount > 0 && (
                            <p className="text-[11.5px] text-[#8B0D0F]">
                              +{order.quoteItemCount} quote item(s)
                            </p>
                          )}
                        </div>
                      </div>

                      {order.fulfillment === 'delivery' &&
                        (order.deliveryAddress || order.deliveryMapUrl) && (
                          <div className="mt-3 p-2.5 rounded-[8px] bg-[#FAFAFA] border border-[#ECECE8] text-[12.5px] text-[#322F2B] flex flex-wrap items-center justify-between gap-2">
                            <span className="flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#8B0D0F] shrink-0" />
                              <span>
                                {order.deliveryAddress || 'Pinned delivery location'}
                              </span>
                            </span>
                            {toSafeExternalUrl(order.deliveryMapUrl) && (
                              <a
                                href={toSafeExternalUrl(order.deliveryMapUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-[#8B0D0F] hover:underline shrink-0"
                              >
                                <span>Open Map</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}

                      <ul className="mt-3 divide-y divide-[#F0F0EC] text-[13px]">
                        {order.items.map((it, idx) => (
                          <li
                            key={`${it.sku}-${idx}`}
                            className="py-1.5 flex items-center justify-between gap-3"
                          >
                            <span className="text-[#22211F]">
                              {it.name}
                              {it.variantLabel ? (
                                <span className="text-[#666560]">
                                  {' '}
                                  ({it.variantLabel})
                                </span>
                              ) : null}{' '}
                              × {it.quantity}
                            </span>
                            <span className="tabular-nums font-medium text-[#111110] shrink-0">
                              {it.priceConfigured
                                ? formatINR(it.unitPrice * it.quantity)
                                : 'Quote'}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 pt-3 border-t border-[#ECECE8] flex flex-wrap items-center gap-2">
                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayingOrder(order);
                              setPayMethod(PAYMENT_METHODS[0]);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#166534] text-white text-[13px] font-semibold hover:bg-[#14532D]"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Mark as Paid</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPreviewOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#111110] text-[#111110] text-[13px] font-semibold hover:bg-[#111110] hover:text-white transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span>
                            {isPaid
                              ? 'Preview & Download Paid Receipt (PDF)'
                              : 'Preview & Download Order Summary (PDF)'}
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: SHEET SETUP */}
        {activeTab === 'sheet' && (
          <section className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="border border-[#E5E5E2] rounded-[12px] p-5 bg-white space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-[8px] bg-[#ECFDF3] text-[#166534] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-[#111110]">
                    {sheetMeta ? 'Connected Google Sheet' : 'Connect a Google Sheet'}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#555450]">
                    Uses two tabs: <strong>Inventory</strong> (prices &amp; stock)
                    and <strong>Orders</strong> (WhatsApp/store orders &amp;
                    receipts).
                  </p>
                </div>
              </div>

              {sheetMeta ? (
                <div className="p-3.5 rounded-[8px] bg-[#FAFAFA] border border-[#E5E5E2] space-y-2 text-[13px]">
                  <p className="font-semibold text-[#111110]">{sheetMeta.title}</p>
                  <p className="text-[12px] text-[#666560] break-all">
                    ID: {sheetMeta.spreadsheetId}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={`https://docs.google.com/spreadsheets/d/${sheetMeta.spreadsheetId}/edit`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#8B0D0F] hover:underline"
                    >
                      <span>Open in Google Sheets</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `https://docs.google.com/spreadsheets/d/${sheetMeta.spreadsheetId}/edit`;
                        navigator.clipboard?.writeText(url).then(
                          () => showToast('Google Sheet link copied'),
                          () => showToast('Copy failed — use the Sheet ID above')
                        );
                      }}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#111110] hover:text-[#8B0D0F]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy link</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectSheet}
                      className="text-[13px] font-medium text-[#666560] hover:text-[#111110]"
                    >
                      Disconnect
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCreateSheet}
                  disabled={isSyncing}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#8B0D0F] text-white text-[13.5px] font-semibold hover:bg-[#700A0C] disabled:opacity-60"
                >
                  {isSyncing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>Create new Google Sheet automatically</span>
                </button>
              )}

              <form onSubmit={handleConnectSheet} className="space-y-2.5 pt-2 border-t border-[#ECECE8]">
                <label className="block text-[12.5px] font-semibold text-[#322F2B]">
                  {sheetMeta
                    ? 'Switch to another Google Sheet URL / ID'
                    : 'Or paste an existing Google Sheet URL / ID'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sheetInput}
                    onChange={(e) => setSheetInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="flex-1 h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13px] focus:outline-none focus:border-[#111110]"
                  />
                  <button
                    type="submit"
                    disabled={isSyncing}
                    className="inline-flex items-center gap-1.5 px-4 h-[40px] rounded-[8px] border border-[#111110] text-[#111110] text-[13px] font-semibold hover:bg-[#111110] hover:text-white transition-colors shrink-0 disabled:opacity-50"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>{sheetMeta ? 'Switch Sheet' : 'Connect'}</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="border border-[#E5E5E2] rounded-[12px] p-5 bg-white space-y-4">
              <h2 className="text-[16px] font-bold text-[#111110]">
                Sync Controls
              </h2>
              <p className="text-[13px] text-[#555450] leading-relaxed">
                Push your full store catalogue into the sheet once so you can
                also edit prices in bulk right inside Google Sheets, then press{' '}
                <strong>Refresh from Sheet</strong> anytime to pull updates back
                into your live storefront.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={requestSyncFullCatalogue}
                  disabled={!sheetMeta || isSyncing}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#111110] text-white text-[13.5px] font-semibold hover:bg-[#2F2E2B] disabled:opacity-45"
                >
                  <Upload className="w-4 h-4" />
                  <span>Sync full catalogue ({products.length} items) to Sheet</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    sheetMeta &&
                    accessToken &&
                    loadFromConnectedSheet(sheetMeta.spreadsheetId, accessToken)
                  }
                  disabled={!sheetMeta || isSyncing}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] border border-[#D4D4D0] text-[#111110] text-[13.5px] font-semibold hover:border-[#111110] disabled:opacity-45"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh prices, stock &amp; orders from Sheet</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-2 border border-[#E5E5E2] rounded-[12px] p-5 bg-white space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0 ${
                      isSupabaseConfigured
                        ? 'bg-[#ECFDF3] text-[#166534]'
                        : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold text-[#111110]">
                      Live Storefront Database (Supabase)
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#555450]">
                      {isSupabaseConfigured
                        ? liveCatalogSource === 'supabase'
                          ? 'Connected & synced — shoppers on every phone see live prices, stock, and uploaded WebP photos.'
                          : 'Configured — run the one-time SQL setup and push your 404 items below to activate live storefront updates.'
                        : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables to enable live shared pricing and photo uploads.'}
                    </p>
                  </div>
                </div>
              </div>

              {supabaseStatusError && (
                <div className="flex items-start gap-2 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] text-[#991B1B]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{supabaseStatusError}</span>
                </div>
              )}

              {seedProgress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#322F2B]">
                    <span>Pushing catalogue to Supabase…</span>
                    <span className="tabular-nums">
                      {seedProgress.done} / {seedProgress.total}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#ECECE8] overflow-hidden">
                    <div
                      className="h-full bg-[#8B0D0F] transition-all duration-200"
                      style={{
                        width: `${Math.round(
                          (seedProgress.done / Math.max(1, seedProgress.total)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={requestSeedSupabase}
                  disabled={!isSupabaseConfigured || isSeedingSupabase}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#8B0D0F] text-white text-[13.5px] font-semibold hover:bg-[#700A0C] disabled:opacity-45"
                >
                  {isSeedingSupabase ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>Push all {products.length} items to Supabase</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setSupabaseStatusError(null);
                    try {
                      const count = await refreshLiveCatalog();
                      showToast(
                        count > 0
                          ? `Refreshed ${count} live items from Supabase`
                          : 'No live rows in Supabase yet — click Push all items first'
                      );
                    } catch (err: unknown) {
                      const msg =
                        err instanceof Error
                          ? err.message
                          : 'Unable to reach Supabase.';
                      setSupabaseStatusError(msg);
                      showToast(msg);
                    }
                  }}
                  disabled={!isSupabaseConfigured || isSeedingSupabase}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] border border-[#D4D4D0] text-[#111110] text-[13.5px] font-semibold hover:border-[#111110] disabled:opacity-45"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh live catalog</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-2 border border-[#E5E5E2] rounded-[12px] p-5 bg-[#FAFAFA] space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[15.5px] font-bold text-[#111110]">
                    Hand over ownership to the store owner’s Gmail
                  </h2>
                  <p className="mt-1 text-[13px] text-[#555450] leading-relaxed">
                    You can swap Google Sheets or switch to the real owner’s Google account anytime without losing products:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#D4D4D0] bg-white text-[#111110] text-[12.5px] font-semibold hover:border-[#8B0D0F] hover:text-[#8B0D0F] shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out &amp; switch Google account</span>
                </button>
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-[13px] text-[#322F2B]">
                <li>
                  In Google Sheets, click <strong>Share</strong>, add the owner’s Gmail as <strong>Editor</strong>, then transfer ownership to them (or let them create a fresh sheet in their own Gmail).
                </li>
                <li>
                  On the owner’s device, tap the <strong>Account</strong> button in the navbar and choose <strong>Sign in as owner</strong> with their Gmail.
                </li>
                <li>
                  Paste the shared Google Sheet link above and tap <strong>Switch Sheet</strong> / <strong>Connect</strong> (or create a new one and sync the catalogue).
                </li>
              </ol>
            </div>
          </section>
        )}

        {/* TAB 4: AUTHORIZED GMAIL ACCESS */}
        {activeTab === 'access' && (
          <section className="mt-5 grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-5">
            <div className="border border-[#E5E5E2] rounded-[12px] bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E5E2] flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-bold text-[#111110]">
                    Authorized Gmail Accounts
                  </h2>
                  <p className="text-[12.5px] text-[#555450]">
                    Only these Google accounts can open the Owner Panel
                    {sheetMeta
                      ? ' (synced with the sheet’s Admins tab).'
                      : ' (connect a sheet to share across devices).'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAFAFA] border border-[#E5E5E2] text-[12px] font-semibold text-[#111110] shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#8B0D0F]" />
                  <span>{admins.length}</span>
                </span>
              </div>

              <ul className="divide-y divide-[#ECECE8]">
                {admins.map((entry) => {
                  const isSelf =
                    normalizeEmail(user?.email || '') === entry.email;
                  const isOnlyOwner =
                    entry.role === 'owner' && totalOwners <= 1;
                  return (
                    <li
                      key={entry.email}
                      className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-semibold text-[#111110] break-all">
                            {entry.email}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              entry.role === 'owner'
                                ? 'bg-[#FDF3F2] text-[#8B0D0F] border-[#F3C8C3]'
                                : 'bg-[#FAFAFA] text-[#403F3C] border-[#D4D4D0]'
                            }`}
                          >
                            {entry.role === 'owner' ? 'Owner' : 'Staff'}
                          </span>
                          {isSelf && (
                            <span className="text-[11px] font-semibold text-[#166534]">
                              You
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-[#7A7872]">
                          Added by {entry.addedBy}
                          {entry.addedAt ? ` · ${entry.addedAt}` : ''}
                        </p>
                      </div>

                      {canManageAccess && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isOnlyOwner}
                            onClick={() => handleRequestToggleRole(entry)}
                            className="px-2.5 py-1.5 rounded-[6px] border border-[#D4D4D0] text-[12px] font-semibold text-[#322F2B] hover:border-[#111110] disabled:opacity-40"
                          >
                            {entry.role === 'owner'
                              ? 'Make Staff'
                              : 'Make Owner'}
                          </button>
                          <button
                            type="button"
                            disabled={isOnlyOwner}
                            onClick={() => handleRequestRemoveAdmin(entry)}
                            aria-label={`Remove ${entry.email}`}
                            className="p-1.5 rounded-[6px] border border-[#D4D4D0] text-[#7A7872] hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border border-[#E5E5E2] rounded-[12px] p-5 bg-white space-y-4 h-fit">
              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-[8px] bg-[#FDF3F2] text-[#8B0D0F] flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-[15.5px] font-bold text-[#111110]">
                    Add authorized Gmail
                  </h2>
                  <p className="text-[12.5px] text-[#555450]">
                    {canManageAccess
                      ? 'Grant another Gmail access to this Owner Panel.'
                      : 'Only Owner accounts can add or remove Gmail users.'}
                  </p>
                </div>
              </div>

              {canManageAccess ? (
                <form onSubmit={handleRequestAddAdmin} className="space-y-3">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#322F2B] mb-1">
                      Gmail address
                    </label>
                    <input
                      type="email"
                      value={newAdminEmail}
                      onChange={(e) => {
                        setNewAdminEmail(e.target.value);
                        if (adminFormError) setAdminFormError(null);
                      }}
                      placeholder="ownername@gmail.com"
                      className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] focus:outline-none focus:border-[#8B0D0F]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#322F2B] mb-1">
                      Role
                    </label>
                    <select
                      value={newAdminRole}
                      onChange={(e) =>
                        setNewAdminRole(
                          e.target.value === 'owner' ? 'owner' : 'staff'
                        )
                      }
                      className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] bg-white"
                    >
                      <option value="staff">
                        Staff (prices, stock &amp; orders)
                      </option>
                      <option value="owner">
                        Owner (full access + manage Gmails)
                      </option>
                    </select>
                  </div>

                  {adminFormError && (
                    <p
                      role="alert"
                      className="text-[12px] text-[#8F1C12] bg-[#FDF3F2] border border-[#F3C8C3] rounded-[6px] px-3 py-2"
                    >
                      {adminFormError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[8px] bg-[#8B0D0F] hover:bg-[#700A0C] text-white text-[13.5px] font-semibold"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Review &amp; Add Gmail</span>
                  </button>
                </form>
              ) : (
                <div className="p-3 rounded-[8px] bg-[#FAFAFA] border border-[#E5E5E2] text-[12.5px] text-[#555450]">
                  You are signed in as <strong>Staff</strong>. Ask an Owner to
                  grant additional Gmails or promote your account.
                </div>
              )}

              <div className="pt-3 border-t border-[#ECECE8] space-y-2.5 text-[12px] text-[#555450] leading-relaxed">
                <p className="font-semibold text-[#111110]">
                  Required checklist for every new Gmail:
                </p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>Add the Gmail here (saves it to the <strong>Admins</strong> tab).</li>
                  <li>
                    Open your Google Sheet → click <strong>Share</strong> → add that Gmail as{' '}
                    <strong>Editor</strong> (or transfer ownership).
                  </li>
                  <li>
                    While the app is in Testing mode, add that Gmail under{' '}
                    <strong>Google Cloud Console → OAuth consent screen → Test users</strong>{' '}
                    (otherwise Google shows <em>Error 403: access_denied</em>).
                  </li>
                </ol>
                {sheetMeta && (
                  <button
                    type="button"
                    onClick={() => {
                      const inviteUrl = `${window.location.origin}/owner?sheet=${encodeURIComponent(
                        sheetMeta.spreadsheetId
                      )}`;
                      navigator.clipboard?.writeText(inviteUrl).then(
                        () => showToast('Owner invite link copied — send it to the new Gmail'),
                        () => showToast(inviteUrl)
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[#D4D4D0] bg-[#FAFAFA] hover:border-[#8B0D0F] hover:text-[#8B0D0F] text-[#111110] text-[12px] font-semibold transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy direct invite link for new Gmail</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Edit Product Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit product photo, price and stock"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={closeEditModal}
          />
          <form
            onSubmit={handleSubmitEditProduct}
            className="relative z-10 w-full max-w-[480px] max-h-[90vh] overflow-y-auto bg-white rounded-[14px] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-bold text-[#111110]">
                  Edit Photo, Price &amp; Stock
                </h3>
                <p className="text-[12.5px] text-[#666560]">
                  {editingProduct.name} ({editingProduct.sku})
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Close edit modal"
                className="p-1 text-[#555450] hover:text-[#111110]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Product Photo Uploader */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[12.5px] font-semibold text-[#322F2B]">
                  Product Photo (auto-compressed to WebP)
                </label>
                {editImageFile && (
                  <button
                    type="button"
                    onClick={clearEditImageSelection}
                    className="text-[12px] font-medium text-[#8B0D0F] hover:underline"
                  >
                    Remove new photo
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setEditImageDragOver(true);
                }}
                onDragLeave={() => setEditImageDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setEditImageDragOver(false);
                  const dropped = e.dataTransfer.files?.[0] || null;
                  handleSelectEditImageFile(dropped);
                }}
                className={`flex items-center gap-3.5 rounded-[10px] border-2 border-dashed p-3 transition-colors ${
                  editImageDragOver
                    ? 'border-[#8B0D0F] bg-[#FDF2F2]'
                    : 'border-[#D4D4D0] bg-[#FAFAFA]'
                }`}
              >
                <div className="w-[72px] h-[72px] rounded-[8px] border border-[#E5E5E2] bg-white overflow-hidden shrink-0 flex items-center justify-center">
                  {editImagePreviewUrl ? (
                    <img
                      src={editImagePreviewUrl}
                      alt={editingProduct.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ProductImage
                      src={getLocalProductImage(editingProduct)}
                      alt={editingProduct.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-[12px] text-[#555450] leading-snug">
                    {editImageFile
                      ? `${editImageFile.name} (${Math.max(
                          1,
                          Math.round(editImageFile.size / 1024)
                        )} KB → WebP ≤ 150 KB)`
                      : 'Drag & drop a photo here, pick from gallery, or snap with your camera.'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-[#D4D4D0] bg-white text-[12px] font-semibold text-[#111110] hover:border-[#111110] cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Choose Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          handleSelectEditImageFile(e.target.files?.[0] || null);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-[#D4D4D0] bg-white text-[12px] font-semibold text-[#111110] hover:border-[#111110] cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      <span>Camera</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        onChange={(e) => {
                          handleSelectEditImageFile(e.target.files?.[0] || null);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {editUploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11.5px] font-medium text-[#322F2B]">
                    <span>
                      {editUploadProgress < 80
                        ? 'Compressing photo to WebP…'
                        : editUploadProgress < 100
                        ? 'Uploading to Supabase Storage…'
                        : 'Upload complete'}
                    </span>
                    <span className="tabular-nums">{editUploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#ECECE8] overflow-hidden">
                    <div
                      className="h-full bg-[#8B0D0F] transition-all duration-200"
                      style={{ width: `${editUploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[#322F2B] mb-1">
                Pricing Mode
              </label>
              <select
                value={editPriceStatus}
                onChange={(e) =>
                  setEditPriceStatus(
                    e.target.value === 'configured'
                      ? 'configured'
                      : 'price_unavailable'
                  )
                }
                className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] bg-white"
              >
                <option value="configured">Fixed selling price</option>
                <option value="price_unavailable">Quote only (price on request)</option>
              </select>
            </div>

            {editPriceStatus === 'configured' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-semibold text-[#322F2B] mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editMrp}
                    onChange={(e) => setEditMrp(e.target.value)}
                    className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-[#322F2B] mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editSellingPrice}
                    onChange={(e) => setEditSellingPrice(e.target.value)}
                    className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] tabular-nums"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 items-end">
              <label className="flex items-center gap-2.5 h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editInStock}
                  onChange={(e) => setEditInStock(e.target.checked)}
                  className="accent-[#8B0D0F] w-4 h-4"
                />
                <span className="font-medium text-[#111110]">In stock</span>
              </label>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#322F2B] mb-1">
                  Stock Qty
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editStockQty}
                  onChange={(e) => setEditStockQty(e.target.value)}
                  className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[#322F2B] mb-1">
                Notes (optional)
              </label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="e.g. Offer price after 20% discount"
                className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeEditModal}
                className="px-4 py-2 rounded-[8px] border border-[#D4D4D0] text-[13.5px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[8px] bg-[#8B0D0F] text-white text-[13.5px] font-semibold hover:bg-[#700A0C]"
              >
                Review &amp; Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Paid Modal */}
      {payingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mark order as paid"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setPayingOrder(null)}
          />
          <div className="relative z-10 w-full max-w-[400px] bg-white rounded-[14px] p-6 shadow-2xl space-y-4">
            <h3 className="text-[18px] font-bold text-[#111110]">
              {!payingOrder.rowIndex || payingOrder.rowIndex < 2
                ? `Confirm Payment & Save ${payingOrder.orderId}`
                : `Mark ${payingOrder.orderId} as Paid`}
            </h3>
            <p className="text-[13px] text-[#555450]">
              Amount: <strong>{formatINR(payingOrder.configuredSubtotal)}</strong>
              {(!payingOrder.rowIndex || payingOrder.rowIndex < 2) && (
                <span className="block mt-1 text-[12px] text-[#666560]">
                  Only confirm after payment is received. This will add the paid
                  order to your Google Sheet.
                </span>
              )}
            </p>
            <div>
              <label className="block text-[12.5px] font-semibold text-[#322F2B] mb-1.5">
                Payment method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    className={`py-2 rounded-[8px] text-[13px] font-semibold border transition-colors ${
                      payMethod === m
                        ? 'bg-[#166534] text-white border-[#166534]'
                        : 'bg-white text-[#111110] border-[#D4D4D0]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayingOrder(null)}
                className="px-4 py-2 rounded-[8px] border border-[#D4D4D0] text-[13.5px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmMarkPaid}
                className="px-4 py-2 rounded-[8px] bg-[#166534] text-white text-[13.5px] font-semibold"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Order Modal */}
      {newOrderOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Log new order"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setNewOrderOpen(false)}
          />
          <form
            onSubmit={handleSubmitNewOrder}
            className="relative z-10 w-full max-w-[540px] max-h-[90vh] overflow-y-auto bg-white rounded-[14px] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-[#111110]">
                Log Paid Order
              </h3>
              <button
                type="button"
                onClick={() => setNewOrderOpen(false)}
                aria-label="Close new order form"
                className="p-1 text-[#555450] hover:text-[#111110]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={ordName}
                onChange={(e) => setOrdName(e.target.value)}
                placeholder="Customer name"
                className="h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px]"
              />
              <input
                type="tel"
                value={ordPhone}
                onChange={(e) => setOrdPhone(e.target.value)}
                placeholder="Phone number"
                className="h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px]"
              />
            </div>

            <div className="flex gap-2">
              {(['pickup', 'delivery'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setOrdFulfillment(mode)}
                  className={`flex-1 py-2 rounded-[8px] text-[13px] font-semibold border ${
                    ordFulfillment === mode
                      ? 'bg-[#111110] text-white border-[#111110]'
                      : 'bg-white text-[#403F3C] border-[#D4D4D0]'
                  }`}
                >
                  {mode === 'pickup' ? 'In-store Pickup' : 'Home Delivery'}
                </button>
              ))}
            </div>

            {ordFulfillment === 'delivery' && (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={ordAddress}
                  onChange={(e) => setOrdAddress(e.target.value)}
                  placeholder="Delivery address"
                  className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px]"
                />
                <input
                  type="url"
                  value={ordMapUrl}
                  onChange={(e) => setOrdMapUrl(e.target.value)}
                  placeholder="Google Maps link (optional)"
                  className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px]"
                />
              </div>
            )}

            {/* Add items picker */}
            <div className="space-y-2">
              <label className="block text-[12.5px] font-semibold text-[#322F2B]">
                Add items from catalogue
              </label>
              <input
                type="text"
                value={ordPickerQuery}
                onChange={(e) => setOrdPickerQuery(e.target.value)}
                placeholder="Type product name or SKU…"
                className="w-full h-[38px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13px]"
              />
              {pickerMatches.length > 0 && (
                <ul className="border border-[#E5E5E2] rounded-[8px] divide-y divide-[#ECECE8] bg-white">
                  {pickerMatches.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => handleAddProductToNewOrder(m)}
                        className="w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-[#FAFAFA]"
                      >
                        <span className="truncate pr-2">
                          {m.name} ({m.sku})
                        </span>
                        <span className="font-semibold tabular-nums shrink-0">
                          {formatProductPrice(m)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {ordItems.length > 0 && (
                <ul className="divide-y divide-[#ECECE8] border border-[#E5E5E2] rounded-[8px] px-3">
                  {ordItems.map((it, idx) => (
                    <li
                      key={`${it.sku}-${idx}`}
                      className="py-2 flex items-center justify-between gap-2 text-[13px]"
                    >
                      <span className="truncate flex-1">{it.name}</span>
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) => {
                          const qty = Math.max(1, Number(e.target.value) || 1);
                          setOrdItems((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, quantity: qty } : row
                            )
                          );
                        }}
                        className="w-14 h-[30px] px-1.5 border border-[#D4D4D0] rounded-[6px] text-center tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setOrdItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove item"
                        className="p-1 text-[#7A7872] hover:text-[#8B0D0F]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2 p-3 rounded-[8px] bg-[#ECFDF3] border border-[#BBF7D0]">
              <p className="text-[12px] font-semibold text-[#166534]">
                Payment confirmed · Only completed, paid orders are saved to the
                Orders Google Sheet
              </p>
              <select
                value={ordPayMethod}
                onChange={(e) => setOrdPayMethod(e.target.value)}
                aria-label="Payment method"
                className="w-full h-[40px] px-3 border border-[#86EFAC] rounded-[8px] text-[13.5px] bg-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    Paid via {m}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={ordNotes}
              onChange={(e) => setOrdNotes(e.target.value)}
              placeholder="Order notes (optional)"
              className="w-full h-[40px] px-3 border border-[#D4D4D0] rounded-[8px] text-[13.5px]"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewOrderOpen(false)}
                className="px-4 py-2 rounded-[8px] border border-[#D4D4D0] text-[13.5px] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[8px] bg-[#166534] text-white text-[13.5px] font-semibold hover:bg-[#14532D]"
              >
                Confirm Paid &amp; Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mandatory Confirmation Dialog for Google Sheets mutations */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label={pendingConfirm.title}
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => !isConfirmBusy && setPendingConfirm(null)}
          />
          <div className="relative z-10 w-full max-w-[420px] bg-white rounded-[14px] p-6 shadow-2xl space-y-4">
            <h3 className="text-[18px] font-bold text-[#111110]">
              {pendingConfirm.title}
            </h3>
            <p className="text-[13.5px] leading-relaxed text-[#403F3C]">
              {pendingConfirm.description}
            </p>
            {isConfirmBusy && editUploadProgress !== null && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[12px] font-medium text-[#322F2B]">
                  <span>
                    {editUploadProgress < 80
                      ? 'Compressing photo to WebP…'
                      : editUploadProgress < 100
                      ? 'Uploading photo to Supabase…'
                      : 'Saving product details…'}
                  </span>
                  <span className="tabular-nums">{editUploadProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#ECECE8] overflow-hidden">
                  <div
                    className="h-full bg-[#8B0D0F] transition-all duration-200"
                    style={{ width: `${editUploadProgress}%` }}
                  />
                </div>
              </div>
            )}
            {isConfirmBusy && seedProgress && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[12px] font-medium text-[#322F2B]">
                  <span>Pushing products to Supabase…</span>
                  <span className="tabular-nums">
                    {seedProgress.done} / {seedProgress.total}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#ECECE8] overflow-hidden">
                  <div
                    className="h-full bg-[#8B0D0F] transition-all duration-200"
                    style={{
                      width: `${Math.round(
                        (seedProgress.done / Math.max(1, seedProgress.total)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isConfirmBusy}
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-2 rounded-[8px] border border-[#D4D4D0] text-[13.5px] font-semibold disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirmBusy}
                onClick={executeConfirmedAction}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-[8px] text-white text-[13.5px] font-semibold disabled:opacity-60 ${
                  pendingConfirm.destructive
                    ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                    : 'bg-[#8B0D0F] hover:bg-[#700A0C]'
                }`}
              >
                {isConfirmBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{pendingConfirm.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive PDF Receipt / Order Summary Preview Modal */}
      <ReceiptPreviewModal
        order={previewOrder}
        settings={settings}
        mode="owner"
        onClose={() => setPreviewOrder(null)}
        onMarkPaid={(ord) => {
          setPreviewOrder(null);
          setPayingOrder(ord);
          setPayMethod(PAYMENT_METHODS[0]);
        }}
        onDownloaded={(file) => showToast(`Downloaded ${file}`)}
      />
    </main>
  );
}
