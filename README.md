# world-place-points

Extend a catalog of world reference points with JSON or GeoJSON

[日本語](README.ja.md) · [Offline demo](docs/index.html) · [Example](example/main.ts) · [MIT](LICENSE)

```sh
npm install github:takumi-dev/world-place-points#v0.1.0
```

```ts
import { world, parseDataset } from 'world-place-points'

const local = world.extend(parseDataset({
  source: 'Example', license: 'CC0-1.0',
  places: [{ id: 'demo:park', name: 'River Park',
    aliases: ['川辺の公園'], parent: 'GB', lat: 51.5, lng: -0.1 }]
}))
local.search('公園', { parent: 'GB' })
local.nearest(51.501, -0.11, { maxKm: 3 })
world.get('demo:park') // undefined
```

Includes 244 reference centroids and five label points. Use `get`, `search` and `nearest` with a radius in km. Search accepts English and Japanese aliases through Intl.DisplayNames. A nearest point does not establish territorial membership. For containment, pass your own Polygon or MultiPolygon features to `createLocator` from `world-place-points/areas`. Split antimeridian crossings first.

To fork, copy a template into [extensions](extensions/), edit its IDs, source and license, then run `npm test` and commit the generated source and demo with your input and [notices](NOTICE.md). An invalid position, missing source or license, unknown parent, cycle or conflicting ID aborts the build. IDs are case-insensitive. Only the runtime method accepts explicit replacement via `{ onConflict: 'replace' }`. Import `createCatalog` from `world-place-points/catalog` to omit bundled data.

Clone the repository and run `npm ci`, `npm test`, `npm run check:examples` and `node example/main.ts` with Node 22.18 or newer. No runtime dependencies. Please include a minimal redistributable fixture with bug reports.
