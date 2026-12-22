export type OwnerAccessRole = 'owner' | 'staff';

export interface OwnerAdminEntry {
  email: string;
  role: OwnerAccessRole;
  addedBy: string;
  addedAt: string;
}

// Initial primary owner account. Once a Google Sheet is connected, the
// sheet's "Admins" tab acts as the shared allowlist across devices.
export const DEFAULT_OWNER_EMAIL = 'mailmind46@gmail.com';
export const OWNER_ALLOWLIST_KEY = 'adhya_owner_allowlist_v1';

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function getDefaultAdminEntries(): OwnerAdminEntry[] {
  return [
    {
      email: DEFAULT_OWNER_EMAIL,
      role: 'owner',
      addedBy: 'system',
      addedAt: 'Initial owner',
    },
  ];
}

export function readCachedAdmins(): OwnerAdminEntry[] {
  try {
    const raw = window.localStorage.getItem(OWNER_ALLOWLIST_KEY);
    if (!raw) return getDefaultAdminEntries();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return getDefaultAdminEntries();
    }
    const sanitized = parsed
      .map((item): OwnerAdminEntry | null => {
        if (!item || typeof item.email !== 'string') return null;
        const email = normalizeEmail(item.email);
        if (!isValidEmail(email)) return null;
        return {
          email,
          role: item.role === 'owner' ? 'owner' : 'staff',
          addedBy: typeof item.addedBy === 'string' ? item.addedBy : 'owner',
          addedAt: typeof item.addedAt === 'string' ? item.addedAt : '',
        };
      })
      .filter((entry): entry is OwnerAdminEntry => Boolean(entry));
    return sanitized.length > 0 ? sanitized : getDefaultAdminEntries();
  } catch {
    return getDefaultAdminEntries();
  }
}

export function saveCachedAdmins(entries: OwnerAdminEntry[]): void {
  try {
    const clean = entries
      .map((entry) => ({
        ...entry,
        email: normalizeEmail(entry.email),
      }))
      .filter((entry) => isValidEmail(entry.email));
    window.localStorage.setItem(OWNER_ALLOWLIST_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

export function findAdminEntry(
  email: string | null | undefined,
  entries: OwnerAdminEntry[]
): OwnerAdminEntry | null {
  if (!email) return null;
  const normalized = normalizeEmail(email);
  return entries.find((entry) => normalizeEmail(entry.email) === normalized) || null;
}

export function isEmailAuthorized(
  email: string | null | undefined,
  emailVerified: boolean | undefined,
  entries: OwnerAdminEntry[]
): boolean {
  if (!email || emailVerified === false) return false;
  return Boolean(findAdminEntry(email, entries));
}

export function countOwners(entries: OwnerAdminEntry[]): number {
  return entries.filter((entry) => entry.role === 'owner').length;
}
