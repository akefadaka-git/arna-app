export type IconFamily = 'fluent' | 'tabler' | 'openmoji';

export interface IconDefinition {
  body: string;
  width?: number;
  height?: number;
  left?: number;
  top?: number;
  rotate?: number;
  hFlip?: boolean;
  vFlip?: boolean;
}

export interface IconAlias extends Partial<Omit<IconDefinition, 'body'>> {
  parent: string;
}

export interface IconSet {
  prefix: IconFamily;
  width?: number;
  height?: number;
  icons: Record<string, IconDefinition>;
  aliases?: Record<string, IconAlias>;
}

export interface ResolvedIcon extends IconDefinition {
  width: number;
  height: number;
  left: number;
  top: number;
  rotate: number;
  hFlip: boolean;
  vFlip: boolean;
}

const familyLoaders: Record<IconFamily, () => Promise<IconSet>> = {
  fluent: () => import('@iconify-json/fluent/icons.json').then((module) => module.default as IconSet),
  tabler: () => import('@iconify-json/tabler/icons.json').then((module) => module.default as IconSet),
  openmoji: () => import('@iconify-json/openmoji/icons.json').then((module) => module.default as IconSet),
};

const familyCache = new Map<IconFamily, Promise<IconSet>>();

export const ICON_FAMILY_METADATA: ReadonlyArray<{
  family: IconFamily;
  label: string;
  version: string;
  iconCount: number;
  aliasCount: number;
  license: 'MIT' | 'CC-BY-SA-4.0';
  attribution: string;
  licenseUrl: string;
}> = [
  { family: 'fluent', label: 'Fluent UI', version: '1.2.62', iconCount: 20404, aliasCount: 490, license: 'MIT', attribution: 'Fluent UI System Icons — Microsoft Corporation', licenseUrl: 'https://github.com/microsoft/fluentui-system-icons/blob/main/LICENSE' },
  { family: 'tabler', label: 'Tabler', version: '1.2.53', iconCount: 7059, aliasCount: 194, license: 'MIT', attribution: 'Tabler Icons — Paweł Kuna', licenseUrl: 'https://github.com/tabler/tabler-icons/blob/master/LICENSE' },
  { family: 'openmoji', label: 'OpenMoji · multicolour', version: '1.2.29', iconCount: 0, aliasCount: 0, license: 'CC-BY-SA-4.0', attribution: 'OpenMoji — https://openmoji.org/; artwork licensed CC BY-SA 4.0. Adapted or redistributed artwork retains the same licence.', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
];

export function isIconFamily(value: string): value is IconFamily {
  return value === 'fluent' || value === 'tabler' || value === 'openmoji';
}

/** Load one family on demand. Failed imports are evicted so a later attempt can retry. */
export function loadIconFamily(family: IconFamily): Promise<IconSet> {
  const cached = familyCache.get(family);
  if (cached) return cached;

  const request = familyLoaders[family]().then((set) => {
    if (set.prefix !== family || !set.icons || typeof set.icons !== 'object') {
      throw new Error('Invalid ARNA icon family payload: ' + family);
    }
    return set;
  }).catch((error: unknown) => {
    familyCache.delete(family);
    throw error;
  });

  familyCache.set(family, request);
  return request;
}

/** Return sorted base icon names and aliases for the explorer. */
export function listIconNames(set: IconSet): string[] {
  return [...Object.keys(set.icons), ...Object.keys(set.aliases ?? {})].sort((a, b) => a.localeCompare(b));
}

function normalizeQuarterTurns(value: number | undefined): number {
  if (!Number.isFinite(value)) return 0;
  return ((Math.trunc(value ?? 0) % 4) + 4) % 4;
}

function resolveIcon(
  set: IconSet,
  name: string,
  seen: Set<string>,
): ResolvedIcon | null {
  if (seen.has(name)) return null;
  seen.add(name);

  const base = set.icons[name];
  if (base) {
    return {
      body: base.body,
      width: base.width ?? set.width ?? 24,
      height: base.height ?? set.height ?? 24,
      left: base.left ?? 0,
      top: base.top ?? 0,
      rotate: normalizeQuarterTurns(base.rotate),
      hFlip: Boolean(base.hFlip),
      vFlip: Boolean(base.vFlip),
    };
  }

  const alias = set.aliases?.[name];
  if (!alias) return null;
  const parent = resolveIcon(set, alias.parent, seen);
  if (!parent) return null;

  return {
    ...parent,
    width: alias.width ?? parent.width,
    height: alias.height ?? parent.height,
    left: alias.left ?? parent.left,
    top: alias.top ?? parent.top,
    rotate: normalizeQuarterTurns(parent.rotate + (alias.rotate ?? 0)),
    hFlip: parent.hFlip !== Boolean(alias.hFlip),
    vFlip: parent.vFlip !== Boolean(alias.vFlip),
  };
}

export function getIcon(set: IconSet, name: string): ResolvedIcon | null {
  return resolveIcon(set, name, new Set<string>());
}
