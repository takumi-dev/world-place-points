# world-place-points

## Contributing

Use synthetic IDs and coordinates to demonstrate a missing parent or a duplicate ID. For catalog changes, include the source and redistribution terms in NOTICE.md and review the generated files. Add a regression test, run the checks below and include the expected and actual results in the pull request. Review any changes to the generated demo before committing.

## 変更を提案するには

独自地点は架空の座標とIDで再現し、親IDの誤りや重複時の期待結果も示してください。データを追加するときは出典と利用条件を明記してください。

修正前に現象を再現するテストを追加し、変更後に次のコマンドを実行します。プルリクエストには再現手順と期待結果、実行結果を書き、生成されたデモの差分も確認してください。

### Node.js 22.18+

```sh
npm ci
npm test
npm run check:examples
node example/main.ts
```
