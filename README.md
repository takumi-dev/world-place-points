# world-place-points

Combine country and territory reference points with your own locations. Search offline by name, alias or proximity.

[日本語](README.ja.md) · [Offline demo](docs/index.html) · [Example](example/main.ts) · [MIT](LICENSE)

## Example · Add a park to a travel guide

Add a park to the 249 built-in locations, then search by its alias. The change stays in the browser.

Check the country code, representative coordinates and source. Select **スマホ幅の要約を見る** for a narrow preview of up to three results. Switch back for all fields.

<img src="docs/views/compact.svg" width="360" alt="地域の代表点 · world-place-points">

## Quick start

```sh
npm install github:takumi-dev/world-place-points#v0.1.0
```

To install from a checkout, run `npm ci` and `npm pack` in the repository. In your app, run `npm install /path/to/world-place-points-0.1.0.tgz`.

Search the travel guide by Japanese alias and check for a saved place within 3 km in the UK.

```ts
import { world, parseDataset } from 'world-place-points'

const guide = world.extend(parseDataset({
  source: 'Travel guide', license: 'CC0-1.0',
  places: [{ id: 'guide:park', name: 'River Park',
    aliases: ['川辺の公園'], parent: 'GB', lat: 51.5, lng: -0.1 }],
}))
const matches = guide.search('公園', { parent: 'GB' })
const nearby = guide.nearest(51.501, -0.11, { parent: 'GB', maxKm: 3 })
console.log(matches[0]?.name, nearby?.place.name) // => River Park River Park
```

Includes 244 reference centroids and five label points. Use `get`, `search` and `nearest` with a radius in km. Search accepts English and Japanese aliases through Intl.DisplayNames. A nearest point does not establish territorial membership. For containment, pass your own Polygon or MultiPolygon features to `createLocator` from `world-place-points/areas`. Split antimeridian crossings first.

To fork, copy a template into [extensions](extensions/), edit its IDs, source and license, then run `npm test` and commit the generated source and demo with your input and [notices](NOTICE.md). An invalid position, missing source or license, unknown parent, cycle or conflicting ID aborts the build. IDs are case-insensitive. Only the runtime method accepts explicit replacement via `{ onConflict: 'replace' }`. Import `createCatalog` from `world-place-points/catalog` to omit bundled data.

Clone the repository and run `npm ci`, `npm test`, `npm run check:examples` and `node example/main.ts` with Node 22.18 or newer. No runtime dependencies. Please include a minimal redistributable fixture with bug reports.

## Search only your own points

Import `createCatalog` from `/catalog` to work without the bundled countries. Use `size` for the count, `get` for ID lookup and `search` for names or aliases. Filter by `parent` and cap results with `limit`. `nearest` accepts a distance limit in `maxKm`. With no match, `search` returns an empty array and `get` and `nearest` return undefined.

A `nearest` hit contains `place` and `distanceKm`. When testing areas with `createLocator`, check `relation` for `inside` or `boundary`.

Save the following block as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The last comment shows the expected output.

```ts
import { createCatalog } from 'world-place-points/catalog'

const catalog = createCatalog({
  source: 'Example', license: 'CC0',
  places: [{ id: 'demo:park', name: 'Park', lat: 35, lng: 139 }],
})
const nearby = catalog.nearest(35, 139, { maxKm: 1 })
console.log(catalog.size, nearby?.place.name) // => 1 Park
```

## A service area across the antimeridian

The [example](example/main.ts) splits a narrow service area into two parts at ±180° within one MultiPolygon. Both 179.5°E and 179.5°W are inside and Greenwich is outside. The artificial seam returns `boundary`, so decide whether your application includes it.
