/**
 * Resolve a launcher catalogue destination to an approved internal platform URL.
 *
 * Ordinary applications may target an approved first-party subdomain root.
 * The Workspace host permits only the known internal application paths used by
 * the launcher. Schemes, credentials, ports, query strings, fragments, encoded
 * separators, traversal segments and arbitrary paths are rejected.
 */
export function resolvePlatformApplicationDestination(domain: string): string | null {
  const value = domain.trim().toLowerCase();
  if (value === '') return null;
  if (/[\\\\?#@%]/.test(value)) return null;

  const parts = value.split('/');
  if (parts.length > 2) return null;

  const host = parts[0];
  const path = parts.length === 2 ? `/${parts[1]}` : '';
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  if (!host.endsWith('.maalearna.com.et')) return null;
  if (host === 'www.maalearna.com.et' || host === 'api.maalearna.com.et') return null;

  if (host === 'app.maalearna.com.et') {
    if (!['', '/launcher', '/calendar'].includes(path)) return null;
  } else if (path !== '') {
    return null;
  }

  return `https://${host}${path}`;
}
