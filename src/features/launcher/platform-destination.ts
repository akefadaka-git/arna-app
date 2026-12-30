/**
 * Resolve a launcher catalogue domain to an approved internal platform URL.
 * The API catalogue is the authorization source; this helper is a client-side
 * destination safety boundary and never accepts arbitrary schemes or hosts.
 */
export function resolvePlatformApplicationDestination(domain: string): string | null {
  const host = domain.trim().toLowerCase().replace(/\\.$/, '');
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  if (!host.endsWith('.maalearna.com.et')) return null;
  if (host === 'www.maalearna.com.et' || host === 'api.maalearna.com.et') return null;
  return 'https://' + host;
}
