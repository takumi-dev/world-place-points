# world-place-points

国や地域の名称から地図に表示する代表点を検索できます。独自の地点をJSON・GeoJSONで追加し、別名や距離から絞り込むこともできます。APIキーや外部依存はなく、検索と距離の計算はオフラインで動作します。

[English](README.md) · [デモ](https://takumi-dev.github.io/world-place-points/) · [動くサンプル](example/main.ts) · [MIT](LICENSE)

## こんな使い方ができます

- **国や地域を地図に表示する**　国名やコードから代表点を取得し、地図の中心に設定できます。英語名と日本語の別名で検索できます。
- **旅行ガイドや店舗一覧を作る**　独自の地点を国コードで整理し、入力した名称や座標から近くの登録地点を探せます。
- **配送・サービス区域を調べる**　独自のPolygon・MultiPolygonを用意し、入力座標が区域内か境界上かを判定できます。国境データは同梱していません。

## 使用例　旅行ガイドに公園を追加して検索する

249件の収録地点に架空の公園を加えて、日本語の別名から検索します。元のカタログは変更されません。[docs/index.html](docs/index.html) を直接開くとオフラインでも試せます。「スマホ幅の要約を見る」で最大3件の結果を確認でき、通常表示に戻すと全項目が表示されます。

<img src="docs/views/compact.svg" width="360" alt="世界の代表点 · world-place-points">

## 使い方

TypeScriptのサンプルを直接実行するにはNode.js 22.18以降を推奨します。実行時の外部依存はありません。

```sh
npm install world-place-points
```

npm公開前は [GitHub Releases](https://github.com/takumi-dev/world-place-points/releases/tag/v0.1.0) の固定バージョンの配布物を利用できます。

```sh
npm install https://github.com/takumi-dev/world-place-points/releases/download/v0.1.0/world-place-points-0.1.0.tgz
```

旅行ガイドの公園を日本語の別名で検索し、英国に登録した地点のうち指定座標から3km以内の最寄り地点を調べます。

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

## 結果のデータ構造

`world.get('JP')` の結果例です。英語名・日本語名は実行環境の `Intl.DisplayNames` のデータに依存します。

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

| プロパティ | 型 | 内容 |
| --- | --- | --- |
| `id` | `string` | 一意の地点ID。大文字に正規化されます |
| `name` | `string` | 表示名 |
| `lat`、`lng` | `number` | 緯度・経度（度） |
| `aliases` | `readonly string[]`（任意） | 検索に利用する別名 |
| `parent` | `string`（任意） | 親地点のID |
| `source` | `string` | データの出典 |
| `license` | `string` | データに設定したライセンス |

`nearest()` は `{ place, distanceKm }` を返し、指定距離内に該当地点がない場合は `undefined` になります。距離は代表点までの球面距離（km）で、道路距離や移動時間ではありません。

### 関連する操作

| API | 結果 |
| --- | --- |
| `catalog.size` | 登録地点数 |
| `catalog.get(id)` | `Place` または `undefined` |
| `catalog.search(text, { parent?, limit? })` | `Place[]`。完全一致、前方一致、部分一致の順 |
| `catalog.nearest(lat, lng, { parent?, maxKm? })` | 最寄り地点と距離（km）、または `undefined` |
| `catalog.extend(dataset, { onConflict? })` | 新しいカタログ。元のカタログは不変 |
| `createCatalog(...datasets)` | 同梱データを利用しないカタログ生成 |
| `parseDataset(input)` | JSON・GeoJSON Pointからデータを検証・変換 |

IDの大文字小文字は区別しません。`parent` は指定IDの直下の地点に限定し、`limit` で件数を指定できます。空文字の検索は条件に合う全件を返します。重複IDは例外になり、`extend(data, { onConflict: 'replace' })` を明示した場合だけ既存地点を置き換えられます。

## 自分のデータだけを検索する

`/catalog` から `createCatalog` を読み込むと同梱の国・地域データを使わずに検索できます。アプリのフォルダで以下を `example.mts` として保存し、Node.js 22.18以降で `node example.mts` を実行できます。

```ts
import { createCatalog } from 'world-place-points/catalog'

const catalog = createCatalog({
  source: 'Example', license: 'CC0',
  places: [{ id: 'demo:park', name: 'Park', lat: 35, lng: 139 }],
})
const nearby = catalog.nearest(35, 139, { maxKm: 1 })
console.log(catalog.size, nearby?.place.name) // => 1 Park
```

## GeoJSONから独自の地点を追加する

GeoJSONの座標は `[経度, 緯度]`、カタログの戻り値では `lat` と `lng` に分かれ、`nearest` の引数は緯度・経度の順です。追加するデータセットごとに出典・ライセンスが必要です。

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

## 代表点と区域判定の限界

249件のうち244件は代表重心、5件は地図上のラベル位置です。国や地域のすべての領土の重心、首都、陸地上の点とは限りません。最寄りの代表点から国・地域の所属や法的な境界を判断することはできません。

区域内かどうかを調べるには、独自のPolygon・MultiPolygonを `/areas` の `createLocator` に渡します。戻り値は一致した区域の `properties` と、区域内なら `inside`、境界上なら `boundary` の `relation` です。共有境界では複数の区域が返ることがあります。Polygonに穴がある場合、その内部は除外されます。

日付変更線をまたぐ区域は東経180°と西経180°で分割して1つのMultiPolygonにまとめます。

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

経度179.5°と−179.5°は区域内、0°は区域外です。分割線上は `boundary` になるため、境界も対象にするかをアプリ側で決めてください。法的・海上の境界の確定には使えません。

## リポジトリに独自データを追加する

フォークして [テンプレート](templates/) を [extensions](extensions/) にコピーし、一意のID、出典、ライセンスを設定して `npm test` を実行します。生成した `src/extensions.ts`、デモ、入力ファイル、追加データの権利表示を一緒にコミットします。ID重複、親の欠落、循環、無効な座標、出典とライセンスの空欄はエラーとなります。ライセンスの記載だけで再配布権が保証されるわけではないため、出典側の条件を別途確認してください。

## データの再生成

コードはMITです。244件の代表重心は [World Countries Centroids](https://github.com/gavinr/world-countries-centroids)（MIT）、5件のラベル位置はNatural Earth（パブリックドメイン）のデータに由来します。`node tool/seed.mjs` を実行すると [固定した公開ファイル](tool/sources.json) のGit blob IDを検証して再生成します。通常の利用時に外部通信はありません。[データ出典と利用条件](NOTICE.md)

## ローカルで試す

```sh
npm ci
npm test
npm run check:examples
node example/main.ts
```

[docs/index.html](docs/index.html) を直接開いてもデモが動作します。不具合報告には、公開可能な最小の再現例、期待する結果、実行環境を添えてください。
