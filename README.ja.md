# world-place-points

国や地域の代表点に独自の地点を追加し、名前や別名、現在地からの距離で検索できます。店舗や観光スポットの一覧を手元のデータだけで作れます。

[English](README.md) · [デモ](docs/index.html) · [動くサンプル](example/main.ts) · [MIT](LICENSE)

## 使用例　旅行ガイドに公園を追加して検索する

「追加して検索」を押すと、249件の地名データにサンプルの公園が加わります。変更はブラウザ内だけで有効です。手元の [docs/index.html](docs/index.html) をブラウザで開くと試せます。

国名とコードを照合し、代表点の座標と出典を確認します。「スマホ幅の要約を見る」で、表示中の結果を最大3件まで確認できます。全項目を見るには通常表示に戻してください。

<img src="docs/views/compact.svg" width="360" alt="地域の代表点 · world-place-points">

## 使い方

GitHub から導入する場合は Git と npm が必要です。サンプルの実行には Node.js 22.18 以降を推奨します。実行時の外部依存はありません。

```sh
npm install github:takumi-dev/world-place-points#v0.1.0
```

手元のソースから使う場合は、リポジトリ直下で `npm ci`、`npm pack` の順に実行します。アプリのフォルダで `npm install /path/to/world-place-points-0.1.0.tgz` を実行してください。

旅行ガイドで公園を日本語の別名で検索し、現在地から3km以内にある英国の登録地点も調べます。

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

## 自分のデータだけを検索する

`/catalog` から `createCatalog` を読み込むと、同梱の国データを使わずに検索できます。登録件数は `size`、IDによる取得は `get`、名前や別名による検索は `search` を使います。`parent` で親ID、`limit` で件数を絞れます。`nearest` の `maxKm` は距離の上限です。該当なしの場合、`search` は空配列、`get` と `nearest` は `undefined` を返します。

`nearest` の結果は最寄りの地点 `place` と距離 `distanceKm` の組です。区域を調べる `createLocator` の結果では、`relation` が区域内なら `inside`、境界上なら `boundary` です。

次の例をアプリのフォルダに `example.mts` として保存し、Node.js 22.18以降で `node example.mts` を実行すると、末尾のコメントと同じ結果になります。

```ts
import { createCatalog } from 'world-place-points/catalog'

const catalog = createCatalog({
  source: 'Example', license: 'CC0',
  places: [{ id: 'demo:park', name: 'Park', lat: 35, lng: 139 }],
})
const nearby = catalog.nearest(35, 139, { maxKm: 1 })
console.log(catalog.size, nearby?.place.name) // => 1 Park
```

## データを追加する2つの方法

1. 実行時に `world.extend(data)` を呼ぶと、新しいカタログが返ります。地名・ID・別名で検索し、`parent` で直下に限定できます。自前のデータだけ使う場合は `world-place-points/catalog` から `createCatalog` と `parseDataset` を読み込みます。
2. リポジトリをフォークして [テンプレート](templates/) のどちらかを [extensions](extensions/) にコピー。出典と権利表示を整え、`npm test` を実行します。生成された `src/extensions.ts`、デモ、追加データ、NOTICEを一緒にコミットしてください。開発環境ではファイルを再配置せずに `npm run build` で再生成できます。

入力は JSON（lat, lng）または GeoJSON Point（経度, 緯度）。ID は大文字化し、重複は例外です。実行時の上書きだけ `extend(data, { onConflict: 'replace' })` で明示的に許可できます。親の欠落、循環、座標範囲外、出典またはライセンスの空欄を検出します。記入したライセンスの有効性や再配布権は別途確認してください。

## 代表点と区域

249件のうち244件は代表重心、5件は地図上のラベル位置です。英語と日本語の別名で検索でき、名称は実行環境の `Intl.DisplayNames` に依存します。`nearest` の検索半径はキロメートル単位です。最寄り検索は国の所属を判定しません。国境データは同梱せず、手元のPolygonまたはMultiPolygonを `createLocator` に渡して判定します。日付変更線を横断する区域は事前に分割してください。

```ts
import { createLocator } from 'world-place-points/areas'
const locate = createLocator([{ properties: 'zone', geometry: {
  type: 'Polygon', coordinates: [[[-1,51],[1,51],[0,52],[-1,51]]]
}}])
locate(51.1,0)
```

標準データの更新は `node tool/seed.mjs` で [指定データ](tool/sources.json) から再生成します。[配布条件](NOTICE.md)

## ローカルで試す

リポジトリを取得し、次のコマンドを実行します。デモは [docs/index.html](docs/index.html) を直接開いても動きます。

```sh
npm ci
npm test
npm run check:examples
node example/main.ts
```

不具合の報告には最小の再現例と期待する結果、実行環境を添えてください。公開できるデータだけを使用してください。

## 日付変更線をまたぐ配達区域

[サンプル](example/main.ts)では東経179°から西経179°の区域を東経180°と西経180°で分割し、同じ `MultiPolygon` にまとめます。経度179.5°と−179.5°は区域内、0°は区域外です。分割線上は `boundary` になるので、境界も配達対象とするかを決めてください。
