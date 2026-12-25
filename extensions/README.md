# Add your data / データの追加

Copy either file from `templates/` into this directory with a new name. Edit the file, then run `npm test`. Commit the source file, refreshed `src/extensions.ts`, notices and `docs/index.html` together. Use a unique prefix like `museum:` and an existing parent ID. Omit parent for a root entry. Only lowercase .json and .geojson extensions are read. The folder is public. Only add redistributable coordinates and metadata.

`templates/` の例をここにコピーして編集し、`npm test` を実行します。ID は大文字化されます。重複、循環、親不明、出典・ライセンスの欠落はエラーです。元データもデモも公開対象です。個人の位置や公開できないファイルを置かないでください。配布元の利用条件と必要なクレジットを確認して NOTICE.md に追記してください。
