# 題字・ロゴの作例（架空）
- `title_ABCDE.jpg`：「灯台守の娘」A ベタ組／B 見た目の字間＋かな86%／C 置換1か所（台の口に灯り）／D 置換3か所（やりすぎ）／E 中抜き
- `logo_lockup.jpg`：劇団ロゴ「ともしび」ベタ組／見た目の字間／反転
- `logo_test.jpg`・`mark_test.jpg`：`logo_test.cjs` の出力。16pxではロゴタイプが読めない → マーク単体版が必要
- 再生成: 作業用ディレクトリで `npm i opentype.js@1.3.4 @fontsource/shippori-mincho-b1 @fontsource/zen-maru-gothic` → `NM=$PWD/node_modules node title_c.mjs`（opentype.js 2.0.0 はこの書体で座標が NaN になるので 1.3.4 を使う）

## 自己採点（10点満点）
- 題字C：6点。字間とかなの調整は効いた。口の中の丸は「灯り」にも「目」にも見え、意味が一つに定まらない
- ロゴ：6点。炎の形は直して読めるようになった。16pxでの弱さ（円の線が細い）が未解決
- `block_sample.py` … 塊の作字の見本（千秋楽・幕間・花道）。手法は references/block-kanji.md
