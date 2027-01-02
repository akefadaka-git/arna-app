# ARNA shared design resources — licensed multicolour and data visuals

## Multicolour icon family

- Package: `@iconify-json/openmoji@1.2.29`
- Family: OpenMoji, loaded lazily through the shared icon catalogue.
- Artwork licence: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).
- Attribution: OpenMoji — https://openmoji.org/
- Licence text: https://creativecommons.org/licenses/by-sa/4.0/
- The artwork is not MIT-licensed. Redistributed adaptations must retain attribution and comply with the same share-alike licence. The icon explorer exposes the family and its licence link.
- Existing Fluent UI and Tabler packs remain MIT-licensed and unchanged.

## Reusable geographic and chart components

- `MapPanel`: local SVG coordinate plot, input-coordinate validation, selected marker, optional ordered route polyline, and accessible location/coordinate list. It does not fetch map tiles, geocode, track users, or require a map API key. It is a plotting primitive, not a street-map/tile renderer.
- `ChartPanel`: existing bar, line and donut visualizations.
- `SparklineChart`: compact trend visualization with an accessible SVG label.
- `StatComparisonChart`: paired current/previous horizontal bars with a textual value summary.
- All data is supplied by the consuming view; these components do not invent operational data.

## Catalogue growth policy

The catalogue discovers actual checked-in Vue components and lazy-loads their source chunks. Nested source paths are retained in stable IDs. Counts are derived from the source glob; no placeholder entries or generated duplicates are allowed to meet the 1,000+ goal. Add components in small increments with contract tests and exact-SHA CI evidence.
