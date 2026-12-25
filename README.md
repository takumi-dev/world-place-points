# world-place-points

世界の代表座標に独自の地点を追加する

[English](README.en.md) · [デモ](https://takumi-dev.github.io/world-place-points/) · [動くサンプル](example/main.ts) · [MIT](LICENSE)

## 使い方

GitHub から導入する場合は Git と npm が必要です。サンプルの実行には Node.js 22.18 以降を推奨します。実行時の外部依存はありません。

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

## データを追加する2つの方法

1. 実行時に上のように `extend` すると、新しいカタログが返ります。地名・ID・別名で検索し、`parent` で直下に限定できます。自前のデータだけ使う場合は `world-place-points/catalog` から `createCatalog` と `parseDataset` を読み込みます。
2. Forkして [テンプレート](templates/) のどちらかを [extensions](extensions/) にコピー。出典と権利表示を整え、`npm test` を実行します。生成された `src/extensions.ts`、デモ、追加データ、NOTICEを一緒にコミットしてください。開発環境ではファイルを再配置せずに `npm run build` で再生成できます。

入力は JSON（lat, lng）または GeoJSON Point（経度, 緯度）。ID は大文字化し、重複は例外です。実行時の上書きだけ `extend(data, { onConflict: 'replace' })` で明示的に許可できます。親の欠落、循環、座標範囲外、出典またはライセンスの空欄を検出します。記入したライセンスの有効性や再配布権は別途確認してください。

## 代表点と区域

249件のうち244件は代表重心、5件は地図上のラベル位置です。名称は実行時の Intl.DisplayNames に依存します。最寄り検索は国の所属を判定しません。国境データは同梱せず、手元の境界を使えるようにしています。日付変更線を横断する区域は事前に分割してください。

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
