# world-place-points

Find representative locations for countries and territories, extend them with your own JSON or GeoJSON points, and search by name, alias or distance. All lookup and distance calculations run offline without an API key or runtime dependencies.

[日本語](README.ja.md) · [Live demo](https://takumi-dev.github.io/world-place-points/) · [Runnable example](example/main.ts) · [MIT](LICENSE)

## What you can build

- **Country and territory selection** — move a map to a representative point from a country name or code. The built-in locations have English names and Japanese aliases.
- **Travel guides or store directories** — add your own places, organize them under country IDs and look up nearby entries with a maximum distance.
- **Service-area lookups** — supply your own Polygon or MultiPolygon data, then check whether a coordinate is inside or on a boundary. Country borders are not included.

## Example · Add a park to a travel guide

Add a fictional park to the 249 built-in locations, then search for it by its Japanese alias. The original catalog remains unchanged. Open [docs/index.html](docs/index.html) locally to try the demo offline. Use the compact summary button to see up to three results in a narrow layout, and switch back to view all fields.

<img src="docs/views/compact.svg" width="360" alt="Country and territory reference points · world-place-points">

## Quick start

Node.js 22.18 or later is recommended for running the TypeScript examples directly. The library itself has no runtime dependencies.

```sh
npm install world-place-points
```

Before npm publication, install the versioned archive from [GitHub Releases](https://github.com/takumi-dev/world-place-points/releases/tag/v0.1.0):

```sh
npm install https://github.com/takumi-dev/world-place-points/releases/download/v0.1.0/world-place-points-0.1.0.tgz
```

Find a saved park in the UK, within 3 km of a sample coordinate.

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
console.log(nearby?.distanceKm.toFixed(2)) // => 0.70
console.log(world.get('guide:park')) // => undefined
```

## Result structure

`world.get('JP')` returns a `Place` object such as the following (English and Japanese names depend on the runtime's `Intl.DisplayNames` data).

```json
{
  "id": "JP",
  "name": "Japan",
  "lat": 36.767388,
  "lng": 137.469342,
  "aliases": ["日本"],
  "source": "World Countries Centroids",
  "license": "MIT"
}
```

| Property | Type | Meaning |
| --- | --- | --- |
| `id` | `string` | Unique identifier, normalized to uppercase |
| `name` | `string` | Display name |
| `lat`, `lng` | `number` | Latitude and longitude in decimal degrees |
| `aliases` | `readonly string[]` (optional) | Alternative search names |
| `parent` | `string` (optional) | Parent location ID |
| `source` | `string` | Source of the dataset |
| `license` | `string` | Declared dataset license |

`nearest()` returns `{ place, distanceKm }` or `undefined` if no point is within the limit. Distances are great-circle distances to reference points, not road distances or travel times.

### Catalog operations

| API | Result |
| --- | --- |
| `catalog.size` | Number of places |
| `catalog.get(id)` | `Place` or `undefined` |
| `catalog.search(text, { parent?, limit? })` | `Place[]`, exact matches first, then prefix and substring matches |
| `catalog.nearest(lat, lng, { parent?, maxKm? })` | Closest point and distance in km, or `undefined` |
| `catalog.extend(dataset, { onConflict? })` | New immutable catalog; the original is unchanged |
| `createCatalog(...datasets)` | Catalog without bundled country data |
| `parseDataset(input)` | Validated dataset from JSON or GeoJSON Points |

IDs are case-insensitive. `parent` selects direct children of the specified ID. Empty search lists all matching places; `limit` caps results. An existing ID raises an error unless `extend(data, { onConflict: 'replace' })` is explicitly used.

## Search only your own points

Use the `/catalog` subpath to omit the bundled data. Save this as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later.

```ts
import { createCatalog } from 'world-place-points/catalog'

const catalog = createCatalog({
  source: 'Example', license: 'CC0',
  places: [{ id: 'demo:park', name: 'Park', lat: 35, lng: 139 }],
})
const nearby = catalog.nearest(35, 139, { maxKm: 1 })
console.log(catalog.size, nearby?.place.name) // => 1 Park
```

## Import your own GeoJSON points

Input point coordinates follow GeoJSON's `[longitude, latitude]` order. The catalog's `get` results store `lat` and `lng` separately; `nearest` arguments are latitude first. The source and license must be specified for each imported dataset.

```ts
import { world, parseDataset } from 'world-place-points'

const dataset = parseDataset({
  source: 'Illustrative locations', license: 'CC0-1.0',
  type: 'FeatureCollection',
  features: [{ type: 'Feature', properties: {
    id: 'demo:cafe', name: 'Cafe', parent: 'FR',
  }, geometry: { type: 'Point', coordinates: [2.35, 48.86] } }],
})
const guide = world.extend(dataset)
const cafe = guide.get('DEMO:CAFE')
console.log(cafe?.name, cafe?.lat, cafe?.lng) // => Cafe 48.86 2.35
```

## Service areas and the antimeridian

The bundled data has 244 representative centroids and five label points. A representative point is not necessarily a geographic centroid of the complete territory, a capital, a location on land, or a country's legal boundary. The nearest point does not determine which country a coordinate belongs to.

For containment, supply your own Polygon or MultiPolygon features to `createLocator` from `world-place-points/areas`. It returns matching feature properties and whether the point is `inside` or on the `boundary`. Shared boundaries may return more than one feature. Holes exclude their interiors. Split polygons crossing the antimeridian before indexing, as in this example:

```ts
import { createLocator } from 'world-place-points/areas'

const locate = createLocator([{ properties: 'Pacific', geometry: {
  type: 'MultiPolygon', coordinates: [
    [[[179,-18],[180,-18],[180,-16],[179,-16],[179,-18]]],
    [[[-180,-18],[-179,-18],[-179,-16],[-180,-16],[-180,-18]]],
  ],
}}])
console.log(locate(-17, 179.5)) // => [{ properties: 'Pacific', relation: 'inside' }]
console.log(locate(-17, -179.5)) // => [{ properties: 'Pacific', relation: 'inside' }]
console.log(locate(-17, 0)) // => []
```

Both sides of ±180° are covered, but Greenwich is not. The artificial seam is reported as a boundary. Choose how your application treats boundary hits. This is not a legal or maritime-border determination tool.

## Extend the source repository

To include your own dataset in a fork, copy a [template](templates/) into [extensions](extensions/), set unique IDs, source and license, then run `npm test`. Commit the generated `src/extensions.ts`, demo and inputs with the required notices. Missing source/license, invalid coordinates, duplicate IDs, unknown parent or cycles abort the build. A declared license is not proof of redistribution rights; verify your source separately.

## Data sources and regeneration

The code is MIT licensed. The 244 centroid points come from MIT-licensed [World Countries Centroids](https://github.com/gavinr/world-countries-centroids); five label points come from public-domain Natural Earth data. The exact sources and blob IDs are pinned in [tool/sources.json](tool/sources.json). Run `node tool/seed.mjs` to regenerate the seed from those published files with blob verification. Normal library use requires no network. [Data and redistribution notices](NOTICE.md).

## Develop and test locally

```sh
npm ci
npm test
npm run check:examples
node example/main.ts
```

Open [docs/index.html](docs/index.html) directly to explore the offline demo. When reporting a bug, include the smallest redistributable example, expected output and runtime version.
