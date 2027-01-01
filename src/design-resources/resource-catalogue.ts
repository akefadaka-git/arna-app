export type ResourceStatus = 'available' | 'partial' | 'planned';

export interface DesignResource {
  id: string;
  category: 'typography' | 'icons' | 'components' | 'charts' | 'maps' | 'images' | 'backgrounds' | 'slides' | 'animation' | 'video' | 'graphics';
  title: string;
  status: ResourceStatus;
  summary: string;
  localFirst: boolean;
  licenceRequired: boolean;
}

export const designResources: readonly DesignResource[] = [
  { id: 'fonts-ethiopic', category: 'typography', title: 'Noto Sans Ethiopic variable font', status: 'available', summary: 'Self-hosted Amharic/Ethiopic font with OFL 1.1 notice and recorded SHA-256.', localFirst: true, licenceRequired: true },
  { id: 'fonts-latin', category: 'typography', title: 'Inter and JetBrains Mono', status: 'available', summary: 'Self-hosted Latin UI and code font families with OFL 1.1 notices.', localFirst: true, licenceRequired: true },
  { id: 'icons-fluent-tabler', category: 'icons', title: 'Fluent UI and Tabler icon packs', status: 'available', summary: '27,463 base icons plus 684 aliases; lazy-loaded, searchable and MIT-attributed. These packs are primarily monochrome; curated multicolour variants remain an extension.', localFirst: true, licenceRequired: true },
  { id: 'components-library', category: 'components', title: 'Reusable Vue component catalogue', status: 'partial', summary: 'Runtime-discovered catalogue of checked-in primitives, composites, patterns and visual components. Growth target: 1,000 independently reusable components; the target is not represented as already met.', localFirst: true, licenceRequired: false },
  { id: 'charts', category: 'charts', title: 'Accessible chart primitives', status: 'available', summary: 'Existing bar, line and donut chart panel with labels and a textual legend; values are supplied by the consuming application.', localFirst: true, licenceRequired: false },
  { id: 'maps', category: 'maps', title: 'Geographic maps and data layers', status: 'planned', summary: 'Map panels, markers, choropleths and route overlays require a separately approved local-data and tile-source strategy.', localFirst: true, licenceRequired: true },
  { id: 'images', category: 'images', title: 'Responsive image and media frames', status: 'available', summary: 'Responsive image frame with alt text, lazy loading, asynchronous decoding and local asset support; PNG and SVG are supported by the browser.', localFirst: true, licenceRequired: true },
  { id: 'backgrounds', category: 'backgrounds', title: 'Abstract branded backgrounds', status: 'available', summary: 'Decorative abstract backdrops and CSS surface treatments with semantic tokens.', localFirst: true, licenceRequired: false },
  { id: 'slides', category: 'slides', title: 'Presentation and slide templates', status: 'planned', summary: 'Reusable presentation layouts, typography, charts, transitions and export-ready templates.', localFirst: true, licenceRequired: true },
  { id: 'animation', category: 'animation', title: 'Motion, GIF and animated media', status: 'partial', summary: 'Opt-in CSS motion and GIF rendering through image frames; reduced-motion behavior is required. Curated animation packs and authoring controls remain planned.', localFirst: true, licenceRequired: true },
  { id: 'video', category: 'video', title: 'Video presentation components', status: 'planned', summary: 'Accessible video player, poster frames, captions, transcripts and adaptive delivery policy.', localFirst: true, licenceRequired: true },
  { id: 'futuristic-graphics', category: 'graphics', title: 'Futuristic graphic design elements', status: 'partial', summary: 'Existing CSS perspective panels, text treatments and abstract backdrops; a curated 3D/particle/illustration asset library remains planned.', localFirst: true, licenceRequired: true },
] as const;

export const designResourceSummary = Object.freeze({
  available: designResources.filter((item) => item.status === 'available').length,
  partial: designResources.filter((item) => item.status === 'partial').length,
  planned: designResources.filter((item) => item.status === 'planned').length,
  categories: designResources.length,
});
