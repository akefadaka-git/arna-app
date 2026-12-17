/**
 * Resolve a launcher catalogue destination to an approved first-party URL.
 * The API remains the authorization source; this is a client-side URL boundary.
 */
const APPROVED_PLATFORM_HOSTS = new Set([
  'app.maalearna.com.et',
  'portal.maalearna.com.et',
  'admin.maalearna.com.et',
  'finance.maalearna.com.et',
  'hr.maalearna.com.et',
  'arna.maalearna.com.et',
]);

export function resolvePlatformApplicationDestination(domain: string): string | null {
  const value = domain.trim().toLowerCase();
  if (value === '' || /[\\\\?#@%]/.test(value)) return null;

  const parts = value.split('/');
  if (parts.length > 2) return null;

  const host = parts[0];
  const path = parts.length === 2 ? `/${parts[1]}` : '';
  if (!/^[a-z0-9.-]+$/.test(host) || !APPROVED_PLATFORM_HOSTS.has(host)) return null;

  if (host === 'app.maalearna.com.et') {
    if (!['', '/launcher', '/calendar'].includes(path)) return null;
  } else if (path !== '') {
    return null;
  }

  return `https://${host}${path}`;
}
