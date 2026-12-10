import { resolveCorporateMediaUrl } from '@/features/public-site/api';

const AUTHENTICATED_PLATFORM_HOSTS = new Set([
  'app.maalearna.com.et',
  'portal.maalearna.com.et',
  'admin.maalearna.com.et',
  'finance.maalearna.com.et',
  'api.maalearna.com.et',
]);

/**
 * Resolve a CMS navigation target without exposing authenticated platform hosts
 * or accepting unsafe URL schemes.
 */
export function resolvePublicNavigationHref(value: unknown): string {
  const href = resolveCorporateMediaUrl(value);
  if (!href) return '';

  try {
    const url = new URL(href, 'https://www.maalearna.com.et');
    if (AUTHENTICATED_PLATFORM_HOSTS.has(url.hostname.toLowerCase())) return '';
    return href;
  } catch {
    return '';
  }
}
