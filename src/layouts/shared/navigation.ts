import type { RouteLocationRaw } from 'vue-router';

export type ShellNavigationLocale = 'am' | 'en';
export type ShellNavigationLabel = string | Readonly<Partial<Record<ShellNavigationLocale, string>>>;

export type ShellNavigationDestination =
  | { readonly kind: 'route'; readonly to: RouteLocationRaw }
  | { readonly kind: 'url'; readonly href: string; readonly target?: '_self' | '_blank' };

export interface ShellNavigationMetadata {
  readonly id: string;
  readonly label: ShellNavigationLabel;
  readonly icon?: string;
  readonly badge?: string;
  readonly status?: 'new' | 'beta' | 'external';
  readonly keywords?: readonly string[];
}

export interface ShellNavigationLeaf extends ShellNavigationMetadata {
  readonly destination: ShellNavigationDestination;
}

export interface ShellNavigationGroup extends ShellNavigationMetadata {
  readonly children: readonly ShellNavigationLeaf[];
}

export type ShellNavigationNode = ShellNavigationLeaf | ShellNavigationGroup;
export type ShellNavigationTree = readonly ShellNavigationNode[];

export function resolveShellNavigationLabel(
  label: ShellNavigationLabel,
  locale: ShellNavigationLocale,
): string {
  if (typeof label === 'string') return label;
  return label[locale] ?? label.en ?? label.am ?? '';
}

export function isShellNavigationGroup(node: ShellNavigationNode): node is ShellNavigationGroup {
  return 'children' in node;
}

/**
 * Public and authenticated navigation share presentation metadata only.
 * Authorization remains in the authenticated route guard/API and is never
 * represented as a public navigation capability.
 */
