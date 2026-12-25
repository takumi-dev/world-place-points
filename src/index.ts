import { createCatalog, parseDataset } from './catalog.js';
import { seed } from './seed.js';
import { extensions } from './extensions.js';
export * from './catalog.js';
const ja = new Intl.DisplayNames(['ja'], { type: 'region' });
const en = new Intl.DisplayNames(['en'], { type: 'region' });
/** Reference points for 249 countries and territories plus any fork extensions.
 * @example
 * world.search('日本')
 * world.get('GB')
 */
export const world = createCatalog(
  ...(['centroid', 'label'] as const).map((method) => ({
    source:
      method === 'centroid'
        ? 'World Countries Centroids'
        : 'Natural Earth label',
    license: method === 'centroid' ? 'MIT' : 'Public domain',
    places: seed
      .filter((r) => r[3] === method)
      .map(([id, lat, lng]) => ({
        id,
        lat,
        lng,
        name: en.of(id) ?? id,
        aliases: [ja.of(id) ?? id],
      })),
  })),
  ...extensions.map(parseDataset),
);
