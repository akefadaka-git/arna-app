/**
 * ARNA's five application identities.
 *
 * This is presentation metadata only. It never grants access, selects a
 * destination, or overrides the authenticated GET /api/launcher response.
 */
export const APPLICATION_IDENTITIES = {
  app: {
    slug: 'app',
    surface: 'workspace',
    access: 'authenticated',
    name: { am: 'ወርክስፔስ', en: 'Workspace' },
    shortName: { am: 'ወርክስፔስ', en: 'Workspace' },
    icon: '/brand/apps/workspace.svg',
    accentToken: '--arna-color-enterprise-blue',
    visualMetaphor: 'connected-modules',
  },
  portal: {
    slug: 'portal',
    surface: 'shareholder-portal',
    access: 'authenticated',
    name: { am: 'ባለአክሲዮን ፖርታል', en: 'Shareholder Portal' },
    shortName: { am: 'ፖርታል', en: 'Portal' },
    icon: '/brand/apps/portal.svg',
    accentToken: '--arna-color-living-green',
    visualMetaphor: 'people-and-participation',
  },
  admin: {
    slug: 'admin',
    surface: 'administration',
    access: 'authenticated',
    name: { am: 'አድሚንስትሬሽን', en: 'Administration' },
    shortName: { am: 'አድሚን', en: 'Admin' },
    icon: '/brand/apps/admin.svg',
    accentToken: '--arna-color-action-blue',
    visualMetaphor: 'stewardship-and-control',
  },
  finance: {
    slug: 'finance',
    surface: 'finance',
    access: 'authenticated',
    name: { am: 'ፋይናንስ', en: 'Finance' },
    shortName: { am: 'ፋይናንስ', en: 'Finance' },
    icon: '/brand/apps/finance.svg',
    accentToken: '--arna-color-gold-strong',
    visualMetaphor: 'ledger-and-measured-value',
  },
  public: {
    slug: 'public',
    surface: 'public-website',
    access: 'public',
    name: { am: 'የድርጅት ድረ-ገጽ', en: 'Public Website' },
    shortName: { am: 'ድረ-ገጽ', en: 'Website' },
    icon: '/brand/apps/public.svg',
    accentToken: '--arna-color-teal',
    visualMetaphor: 'horizon-and-open-path',
  },
} as const;

export type ApplicationIdentityKey = keyof typeof APPLICATION_IDENTITIES;
export type ApplicationIdentity = (typeof APPLICATION_IDENTITIES)[ApplicationIdentityKey];

/** Resolve only known presentation identities; unknown API slugs remain unbranded. */
export function getApplicationIdentity(slug: string): ApplicationIdentity | undefined {
  return Object.prototype.hasOwnProperty.call(APPLICATION_IDENTITIES, slug)
    ? APPLICATION_IDENTITIES[slug as ApplicationIdentityKey]
    : undefined;
}

/** Public-only identities must never be rendered as authenticated platform links. */
export function isAuthenticatedApplicationIdentity(
  identity: ApplicationIdentity | undefined,
): identity is ApplicationIdentity & { readonly access: 'authenticated' } {
  return identity?.access === 'authenticated';
}
