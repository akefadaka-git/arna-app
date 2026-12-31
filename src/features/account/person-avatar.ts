/**
 * Return readable initials for a person without corrupting Ethiopic or
 * other Unicode names. Uses the first code point of the first two
 * whitespace-delimited name parts; it never changes letter casing.
 */
export function getPersonInitials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/u).filter(Boolean);
  if (parts.length === 0) return '';
  return parts.slice(0, 2).map((part) => Array.from(part)[0] ?? '').join('');
}
