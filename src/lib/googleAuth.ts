import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SHEETS_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

// Default sign-in provider: basic identity ONLY (no sensitive Sheets scope).
// Avoids Google's "unverified app" warning screen on Owner Panel login.
const basicProvider = new GoogleAuthProvider();
basicProvider.setCustomParameters({ prompt: 'select_account' });

// On-demand provider used ONLY when the owner explicitly connects Google Sheets.
const sheetsProvider = new GoogleAuthProvider();
for (const scope of SHEETS_SCOPES) {
  sheetsProvider.addScope(scope);
}
sheetsProvider.setCustomParameters({ prompt: 'select_account' });

// In-memory Google Sheets access token only (never stored in localStorage or sessionStorage).
let cachedAccessToken: string | null = null;
let isSigningIn = false;

function mapAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code === 'auth/popup-blocked') {
    return new Error(
      'Your browser blocked the Google Sign-In popup. Please allow popups for this site (or open the app in a new tab) and try again.'
    );
  }
  if (code === 'auth/popup-closed-by-user') {
    return new Error(
      'The Google Sign-In window was closed before completing sign-in. Please tap "Sign in with Google" and try again.'
    );
  }
  if (code === 'auth/cancelled-popup-request') {
    return new Error('Another sign-in popup is already open. Please finish or close it first.');
  }
  if (code === 'auth/unauthorized-domain') {
    return new Error(
      `This domain (${window.location.hostname}) is not authorized for Google Sign-In yet. Open the app via its official URL or add this domain in Firebase Auth settings.`
    );
  }
  if (code === 'auth/network-request-failed') {
    return new Error('Network error during Google Sign-In. Check your internet connection and try again.');
  }
  return err instanceof Error ? err : new Error('Google sign-in failed.');
}

export function initGoogleAuth(
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (!isSigningIn) {
        onAuthSuccess?.(user, cachedAccessToken);
      }
    } else {
      cachedAccessToken = null;
      if (!isSigningIn) {
        onAuthFailure?.();
      }
    }
  });
}

/**
 * Clean Google Sign-In (basic email/profile only — no Google Sheets scope).
 * Used for /owner login and Supabase RLS verification without triggering
 * Google's unverified sensitive-scope warning.
 */
export async function signInWithGoogleBasic(): Promise<{ user: User }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, basicProvider);
    return { user: result.user };
  } catch (err: unknown) {
    throw mapAuthError(err);
  } finally {
    isSigningIn = false;
  }
}

/**
 * Optional on-demand authorization for Google Sheets sync.
 * Called only when the owner explicitly connects or syncs a spreadsheet.
 */
export async function signInWithGoogleSheets(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, sheetsProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Google signed in, but did not return Google Sheets permission. Please try again and allow spreadsheet access.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: unknown) {
    throw mapAuthError(err);
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleAccessToken(): string | null {
  return cachedAccessToken;
}

export function getCurrentGoogleUser(): User | null {
  return auth.currentUser;
}

export async function getFirebaseIdToken(): Promise<string | null> {
  const current = auth.currentUser;
  if (!current) return null;
  try {
    return await current.getIdToken();
  } catch {
    return null;
  }
}

export async function signOutGoogle(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}
