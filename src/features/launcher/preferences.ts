export interface LauncherPreferences {
  readonly pinnedSlugs: readonly string[];
}

const STORAGE_PREFIX = 'arna.launcher.preferences.v1';

function storageKey(userId: string | number | null, tenantId: number | null): string | null {
  if (userId === null || userId === '') return null;
  return `${STORAGE_PREFIX}:${String(userId)}:${tenantId === null ? 'default' : String(tenantId)}`;
}

function normalize(value: unknown): LauncherPreferences {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return { pinnedSlugs: [] };
  }
  const candidate = (value as { pinnedSlugs?: unknown }).pinnedSlugs;
  if (!Array.isArray(candidate)) return { pinnedSlugs: [] };
  const pinnedSlugs = [...new Set(candidate.filter(
    (slug): slug is string => typeof slug === 'string' && /^[a-z0-9-]{1,80}$/.test(slug),
  ))].slice(0, 100);
  return { pinnedSlugs };
}

/** Preferences contain only application slugs; no identity or authorization data is persisted. */
export function loadLauncherPreferences(
  userId: string | number | null,
  tenantId: number | null,
): LauncherPreferences {
  const key = storageKey(userId, tenantId);
  if (key === null || typeof localStorage === 'undefined') return { pinnedSlugs: [] };

  try {
    const raw = localStorage.getItem(key);
    return raw === null ? { pinnedSlugs: [] } : normalize(JSON.parse(raw));
  } catch {
    return { pinnedSlugs: [] };
  }
}

export function saveLauncherPreferences(
  userId: string | number | null,
  tenantId: number | null,
  preferences: LauncherPreferences,
): void {
  const key = storageKey(userId, tenantId);
  if (key === null || typeof localStorage === 'undefined') return;

  try {
    localStorage.setItem(key, JSON.stringify(normalize(preferences)));
  } catch {
    // Private browsing, storage quota and browser policy failures are non-fatal.
  }
}
