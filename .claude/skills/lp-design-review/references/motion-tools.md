# 動きの時間の基準と、動きの道具14件（2026-12-26 確認）
## 時間（NN/g、https://www.nngroup.com/articles/animation-duration/ ）
| 動き | 長さ |
|---|---|
| 押した・選んだの反応 | 約100ms |
| 画面の大きな切り替え、箱が開く | 200〜300ms |
| ほとんどの動き | 100〜400ms。400msは大きく動くものだけ |
| 500ms以上 | 待たされていると感じる。公演LPでは冒頭の1回だけに許す |
泳ぐ・揺れるなど景色の動きは操作の反応ではないので別（motion-silhouette.md）。

## 道具（公演LPで使うかの判断）
| 道具 | 中身・条件 | 判断 |
|---|---|---|
| Paper Shaders | 画像の質感・動く地。Apache-2.0 | **採用**：`design-basics/scripts/texture_filter.cjs`（静止画に焼いて使う） |
| GSAP 3.15 | 動きの部品。28KB(gzip)。追加機能も商用も無料（同梱README）。独自の使用条件 | 連続する場面転換が3つ以上あるときだけ |
| Motion 15 | 動きの部品。MIT。全部入りで72KB(gzip) | 普段はCSSとIntersectionObserverで足りる |
| Lenis 1.3 | 慣性スクロール。MIT、7KB。Safariは60fps・省電力時30fps上限、CSSのscroll-snap不可、iframeの上で止まる（作者の説明） | 使わない。料金表を急いで見る客に遅れが出る |
| Theatre.js | 時間軸で動きを編集。Apache-2.0。coreの最終更新2024-05 | 使わない |
| React Bits | React用の部品240点。MIT＋Commons Clause（作品に組み込む商用は可、部品の転売・再配布は不可） | 静的HTMLでは使わない |
| Rive | 操作で変わる絵。無料版は起動時にRiveの表示、消すのは月9ドルから | 使わない |
| Unicorn Studio | WebGLの場面。無料は8回まで公開・ロゴ入り、有料は年168ドル | 使わない |
| Spline | 3D。透かしなしの書き出しは有料 | Blenderで代える |
| Cavalry | 2D動画ソフト（Mac・Win）。個人は無料 | 人が手で動画を作るとき。この環境では動かない |
| 60fps／godly.website／motionin.design | 見本集。motionin.design は月9ドルから、指示文の再配布は不可 | 見るだけ。写さない |
| eyecannndy | 映像の手法の見本集 | 自動閲覧を断る設定のため中身は未確認 |

道具を足す前に数える：足す容量（KB）、動かなくても伝わるか、1年後に直せるか。実案件AのLPは部品0で水面・泡・人魚を動かせている。
