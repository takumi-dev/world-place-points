# Add your data / データの追加

Copy either file from `templates/` into this directory with a new name. Edit the file, then run `npm test`. Commit the source file, refreshed `src/extensions.ts`, notices and `docs/index.html` together. Use a unique prefix like `museum:` and an existing parent ID. Omit parent for a root entry. Only lowercase .json and .geojson extensions are read. The folder is public. Only add redistributable coordinates and metadata.

`templates/` にある例を別名でこのフォルダにコピーします。読み込む拡張子は小文字の `.json` と `.geojson` だけです。`museum:` のように固有の接頭辞を使ってIDを付けます。親を指定する場合は既存のIDを使い、最上位の地点では親を省略します。編集後に `npm test` を実行し、追加したファイル、更新した `src/extensions.ts`、出典情報、`docs/index.html` をまとめてコミットします。ID は大文字化されます。重複、循環、親不明、出典・ライセンスの欠落はエラーです。元データもデモも公開対象です。個人の位置や公開できないファイルを置かないでください。配布元の利用条件と必要なクレジットを確認して NOTICE.md に追記してください。
