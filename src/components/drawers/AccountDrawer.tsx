import { useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Heart,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatProductPrice,
  getLocalProductImage,
} from '../../data/catalog';
import {
  getCurrentGoogleUser,
  getGoogleAccessToken,
  signInWithGoogleSheets,
  signOutGoogle,
} from '../../lib/googleAuth';
import {
  DEFAULT_OWNER_EMAIL,
  isEmailAuthorized,
  normalizeEmail,
  readCachedAdmins,
  saveCachedAdmins,
} from '../../lib/ownerAccess';
import {
  CONNECTED_SHEET_ID_KEY,
  SheetsApiError,
  fetchAdminsFromSheet,
} from '../../lib/sheetsSync';
import { GoogleSignInButton } from '../common/GoogleSignInButton';
import { ProductImage } from '../common/ProductImage';

export function AccountDrawer() {
  const {
    isAccountOpen,
    setAccountOpen,
    wishlistIds,
    products,
    toggleWishlist,
    openProduct,
    navigate,
    settings,
    showToast,
  } = useStore();

  const [signingIn, setSigningIn] = useState(false);
  const [ownerError, setOwnerError] = useState<string | null>(null);
  const [, setAuthTick] = useState(0);

  if (!isAccountOpen) return null;

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));
  const activeUser = getCurrentGoogleUser();
  const activeToken = getGoogleAccessToken();
  const cachedAdmins = readCachedAdmins();
  const isOwnerSessionActive = Boolean(
    activeUser &&
      activeToken &&
      isEmailAuthorized(
        activeUser.email,
        activeUser.emailVerified,
        cachedAdmins
      )
  );

  const handleOwnerSignIn = async () => {
    setOwnerError(null);
    if (isOwnerSessionActive) {
      setAccountOpen(false);
      navigate('/owner');
      return;
    }

    setSigningIn(true);
    try {
      const { user, accessToken } = await signInWithGoogleSheets();
      const email = normalizeEmail(user.email || '');
      const isPrimaryOwner =
        email === normalizeEmail(DEFAULT_OWNER_EMAIL) &&
        user.emailVerified !== false;
      let allowedList = readCachedAdmins();

      let savedSheetId: string | null = null;
      try {
        savedSheetId = window.localStorage.getItem(CONNECTED_SHEET_ID_KEY);
      } catch {
        savedSheetId = null;
      }

      if (savedSheetId) {
        try {
          const sheetAdmins = await fetchAdminsFromSheet(
            savedSheetId,
            accessToken
          );
          if (sheetAdmins.length > 0) {
            allowedList = sheetAdmins;
          }
        } catch (err) {
          if (
            err instanceof SheetsApiError &&
            (err.status === 403 || err.status === 404)
          ) {
            if (isPrimaryOwner) {
              // Never lock out the primary owner due to a stale/deleted/other-account sheet ID
              try {
                window.localStorage.removeItem(CONNECTED_SHEET_ID_KEY);
              } catch {
                // ignore
              }
              showToast('Cleared inaccessible sheet link. Create or reconnect a sheet in Sheet Setup.');
            } else {
              await signOutGoogle();
              setOwnerError(
                `Access denied: ${
                  email || 'This Google account'
                } does not have permission to open the connected Store Google Sheet.`
              );
              return;
            }
          }
        }
      }

      if (!isPrimaryOwner && !isEmailAuthorized(email, user.emailVerified, allowedList)) {
        await signOutGoogle();
        setOwnerError(
          `Access restricted: ${
            email || 'This account'
          } is not authorized. Ask the store owner to add your Gmail in Owner Panel → Access.`
        );
        return;
      }

      if (
        isPrimaryOwner &&
        !allowedList.some((entry) => normalizeEmail(entry.email) === email)
      ) {
        allowedList = [
          {
            email,
            role: 'owner',
            addedBy: 'system',
            addedAt: 'Initial owner',
          },
          ...allowedList,
        ];
      }

      saveCachedAdmins(allowedList);
      setAuthTick((n) => n + 1);
      setAccountOpen(false);
      navigate('/owner');
      showToast(`Signed in as ${email}`);
    } catch (err) {
      setOwnerError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or failed.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleOwnerSignOut = async () => {
    await signOutGoogle();
    setOwnerError(null);
    setAuthTick((n) => n + 1);
    showToast('Signed out from owner panel');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Account and saved items"
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={() => setAccountOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-[420px] bg-white h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-[#E5E4DF] flex items-center justify-between">
          <h2 className="font-display text-[20px] font-bold text-[#111110]">
            Account &amp; Saved
          </h2>
          <button
            type="button"
            onClick={() => setAccountOpen(false)}
            aria-label="Close account drawer"
            className="p-2 text-[#1A1917] hover:text-[#C22719]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div data-lenis-prevent className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="border border-[#E5E4DF] p-4 bg-[#FAFAFA] space-y-3">
            <div>
              <p className="text-[13.5px] font-semibold text-[#111110] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#8B0D0F]" />
                <span>Sign in as Owner</span>
              </p>
              <p className="mt-1 text-[12.5px] text-[#555450] leading-relaxed">
                {isOwnerSessionActive
                  ? `Signed in as ${activeUser?.email}.`
                  : 'Sign in with your authorized Google account (e.g. mailmind46@gmail.com) to manage prices, stock, orders, and your Google Sheet.'}
              </p>
            </div>

            {ownerError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-2.5 rounded-[6px] bg-[#FDF3F2] border border-[#F3C8C3] text-[12px] text-[#8F1C12] leading-snug"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{ownerError}</span>
              </div>
            )}

            {isOwnerSessionActive ? (
              <button
                type="button"
                onClick={handleOwnerSignIn}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[6px] bg-[#8B0D0F] hover:bg-[#700A0C] text-white text-[13px] font-semibold transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Open Owner Panel</span>
              </button>
            ) : (
              <GoogleSignInButton
                onClick={handleOwnerSignIn}
                loading={signingIn}
                fullWidth
              />
            )}

            {isOwnerSessionActive ? (
              <button
                type="button"
                onClick={handleOwnerSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[12px] font-medium text-[#555450] hover:text-[#8B0D0F] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  navigate('/owner');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1 text-[12px] font-medium text-[#555450] hover:text-[#8B0D0F] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Or open Owner Sign-In page</span>
              </button>
            )}
          </div>

          <div className="border border-[#E5E4DF] p-4 bg-[#FAF9F6]">
            <p className="text-[13.5px] font-semibold text-[#111110]">
              Customer Sign-In Coming with Account Page
            </p>
            <p className="mt-1 text-[12.5px] text-[#555450] leading-relaxed">
              Full login, address book, and order tracking will be built once
              the Account reference layout is supplied. Your saved items and bag
              stay preserved locally.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14px] font-bold text-[#111110] inline-flex items-center gap-2">
                <Heart className="w-4 h-4 text-[#C22719]" />
                <span>Saved items ({savedProducts.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  navigate('/wishlist');
                }}
                className="text-[12.5px] font-medium text-[#111110] underline underline-offset-4 hover:text-[#C22719] transition-colors"
              >
                View wishlist
              </button>
            </div>

            {savedProducts.length === 0 ? (
              <p className="text-[13px] text-[#7A7872]">
                Tap the heart icon inside any product to save it here.
              </p>
            ) : (
              <ul className="divide-y divide-[#ECEBE6]">
                {savedProducts.map((p) => (
                  <li key={p.id} className="py-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        openProduct(p);
                      }}
                      className="w-14 h-14 bg-[#F3F1EC] shrink-0 overflow-hidden"
                    >
                      <ProductImage
                        src={getLocalProductImage(p)}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          openProduct(p);
                        }}
                        className="text-left text-[13px] font-semibold text-[#111110] hover:text-[#C22719] line-clamp-1"
                      >
                        {p.name}
                      </button>
                      <p className="text-[12px] text-[#555450] tabular-nums">
                        {formatProductPrice(p)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(p.id)}
                      className="text-[12px] text-[#7A7872] hover:text-[#C22719]"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {settings && (
            <div className="pt-5 border-t border-[#E5E4DF] space-y-2.5 text-[13px] text-[#403F3C]">
              <h3 className="text-[14px] font-bold text-[#111110]">
                Store Contact
              </h3>
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-[#7A7872] shrink-0" />
                <span>{settings.physical_address}</span>
              </p>
              <p className="flex items-center gap-2.5 tabular-nums">
                <Phone className="w-4 h-4 text-[#7A7872] shrink-0" />
                <span>{settings.contact_number}</span>
              </p>
              <p className="text-[12.5px] text-[#7A7872]">
                {settings.business_email}
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
