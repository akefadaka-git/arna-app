/**
 * Compose a browser title from the canonical ARNA app name, the
 * current build's platform label, and the page's localized title.
 * VITE_APP_NAME is shared across builds; VITE_PLATFORM_NAME is supplied
 * by each Vite mode environment file.
 */
export function composeDocumentTitle(
  pageTitle: string,
  appNameOverride?: string,
  separator = ' — ',
): string {
  const appName = (appNameOverride?.trim() || import.meta.env.VITE_APP_NAME || '').trim();
  const platformName = (import.meta.env.VITE_PLATFORM_NAME || '').trim();
  const page = pageTitle.trim();
  return [appName, platformName, page].filter(Boolean).join(separator);
}
