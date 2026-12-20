/**
 * A3.5 public Legal Center read contract.
 * This module does not fetch data or alter router behavior. The pinned API
 * has no public Legal Content read endpoint or publication transition yet.
 * Existing /legal routes therefore remain static.
 */
export type PublicLegalLocale = 'am' | 'en';

export interface PublicLegalSection {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

export interface PublicLegalDocument {
  readonly slug: string;
  readonly locale: PublicLegalLocale;
  readonly title: string;
  readonly summary: string;
  readonly version: string;
  readonly contentSha256: string;
  readonly manifestSha256: string;
  readonly publishedAt: string;
  readonly effectiveAt: string;
  readonly sections: readonly PublicLegalSection[];
  readonly relatedSlugs: readonly string[];
}

export interface LegalCenterCutoverGates {
  readonly apiParityAccepted: boolean;
  readonly securityAccepted: boolean;
  readonly explicitOwnerCutoverAuthorized: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isSha256 = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value);

const isIsoTimestamp = (value: unknown): value is string =>
  typeof value === 'string'
  && /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?Z$/.test(value)
  && Number.isFinite(Date.parse(value));

/**
 * Validate and project the public allow-list. Unknown/private API fields
 * are intentionally discarded; consumers receive no internal IDs, tenant
 * identifiers, comments, reviewer identities, evidence paths, authority
 * bindings, or audit metadata.
 */
export function parsePublicLegalDocument(value: unknown): PublicLegalDocument | null {
  if (!isRecord(value)) return null;
  const { slug, locale, title, summary, version, content_sha256, manifest_sha256,
    published_at, effective_at, sections, related_slugs } = value;

  if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  if (locale !== 'am' && locale !== 'en') return null;
  if (!isText(title) || !isText(summary) || !isText(version)) return null;
  if (!isSha256(content_sha256) || !isSha256(manifest_sha256)) return null;
  if (!isIsoTimestamp(published_at) || !isIsoTimestamp(effective_at)) return null;
  if (!Array.isArray(sections) || sections.length === 0) return null;
  if (!sections.every((section) => isRecord(section)
    && typeof section.id === 'string'
    && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(section.id)
    && isText(section.heading)
    && Array.isArray(section.paragraphs)
    && section.paragraphs.length > 0
    && section.paragraphs.every(isText))) return null;
  if (!Array.isArray(related_slugs)
    || !related_slugs.every((related) => typeof related === 'string'
      && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(related))) return null;

  return {
    slug,
    locale,
    title,
    summary,
    version,
    contentSha256: content_sha256,
    manifestSha256: manifest_sha256,
    publishedAt: published_at,
    effectiveAt: effective_at,
    sections: sections.map((section) => ({
      id: (section as Record<string, unknown>).id as string,
      heading: (section as Record<string, unknown>).heading as string,
      paragraphs: [...(section as Record<string, unknown>).paragraphs as string[]],
    })),
    relatedSlugs: [...related_slugs],
  };
}

/**
 * Static is the only permitted source until all three gates are affirmative.
 * Missing, false, or partial evidence always keeps the static path.
 */
export function resolveLegalCenterSource(
  gates: LegalCenterCutoverGates,
): 'static' | 'api' {
  return gates.apiParityAccepted
    && gates.securityAccepted
    && gates.explicitOwnerCutoverAuthorized
    ? 'api'
    : 'static';
}
