import type { Component } from 'vue';

export type ComponentCategory = 'primitives' | 'composites' | 'patterns' | 'visual';

export interface ComponentCatalogueEntry {
  id: string;
  name: string;
  category: ComponentCategory;
  source: string;
  load: () => Promise<Component>;
}

/**
 * Discover real source components and split them into independently loaded
 * chunks. This catalogue never fabricates entries to meet the 1,000-component
 * growth target; the count always comes from checked-in Vue component files.
 */
const componentModules = import.meta.glob<{ default: Component }>(
  '../components/{primitives,composites,patterns,visual}/**/*.vue',
);

function toEntry(source: string, loader: () => Promise<{ default: Component }>): ComponentCatalogueEntry {
  const match = source.match(/^\.\.\/components\/(primitives|composites|patterns|visual)\/(.+)\.vue$/);
  if (!match) throw new Error('Unrecognized component catalogue source: ' + source);
  const category = match[1] as ComponentCategory;
  const relativePath = match[2];
  const name = relativePath.split('/').at(-1) ?? relativePath;
  return {
    id: category + '/' + relativePath.replaceAll('/', ':').toLocaleLowerCase('en'),
    name,
    category,
    source,
    load: async () => (await loader()).default,
  };
}

export const componentCatalogue: readonly ComponentCatalogueEntry[] = Object.entries(componentModules)
  .map(([source, loader]) => toEntry(source, loader))
  .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

export const componentCatalogueCounts = Object.freeze({
  available: componentCatalogue.length,
  target: 1000,
  remaining: Math.max(0, 1000 - componentCatalogue.length),
  targetReached: componentCatalogue.length >= 1000,
});

export async function loadCatalogueComponent(id: string): Promise<Component> {
  const entry = componentCatalogue.find((item) => item.id === id);
  if (!entry) throw new Error('Unknown ARNA design-system component: ' + id);
  return entry.load();
}
