# 画風を言葉で指定する／手仕事の見た目を作る
きっかけ：Xの投稿「AI作画で画風が書けない人へ」（@awe0_io、2026-12-27、中国語）。公式の埋め込み表示で本文の7番まで読んだ。**8番以降と動画は見ていない**。1番の画風表（GitHub）はこの環境から開けず、中身は読んでいない。下の言葉の表は自前で、画像AIでの出方は試していない。

## 投稿にあった道具（無料。GitHub以外の公式サイトで確認できたことだけ）
| 番号 | 道具 | できること | こちらでの扱い |
|---|---|---|---|
| 1 | Midjourney の画風と言葉の一覧 | 画風の名前を引く | 未読。代わりに styles.md の53様式と下の表 |
| 2 | Fooocus | 文字から絵 | 紹介記事では「不具合の直しだけの保守」「VRAM 4GB以上」。いま新しく始める理由は薄い |
| 3 | [Krita AI Diffusion](https://docs.interstice.cloud/) | 下描き・塗る範囲・3D場面を手がかりに描く | 自分のPCで動かすには RTX 2060以上か Apple シリコン。有料のクラウドもある |
| 4 | [MyPaint](https://www.mypaint.app/en/) | 木炭・鉛筆・墨の筆で手描き | ペンタブがあるなら、題字や下描きに |
| 5 | [Piskel](https://www.piskelapp.com/) | ブラウザでドット絵とGIF | 下の道具で下地を作り、仕上げを人が直す |
| 6 | [Goxel](https://goxel.xyz/) | ボクセルの立体。obj・glTF2で書き出し | Blender（three-d.md）へ持ち込める |
| 7 | [Ink/Stitch](https://inkstitch.org/) | SVGからミシン刺繍のデータ（[DST・PES・JEFなど](https://inkstitch.org/docs/file-formats/)） | ワッペン・帽子のグッズに。GPL3。用意された書体一覧に和文は見当たらない → 題名は `warp_text.py` などで輪郭にしたSVGから作る（未試験。糸の密度は刺繍会社に確認） |

## 手仕事の見た目（`scripts/craft_look.py`）
平塗りの絵（背景透明のPNG、6色くらいまで）を1枚用意すれば、3つに変わる。1枚約5秒。練習 `examples/craft/whale.svg`。
| --look | 向く | コツ |
|---|---|---|
| 刺繍 | 市民劇、民話、児童、グッズの完成予想 | 細い線（幅の2%未満）は縁の糸でつぶれる。塗りの形で描く |
| ドット | ゲームが題材、SNSのアイコン | 横32〜48マス。**目と口は必ず `--paint` でマス単位に直す**（丸は小さいと崩れる）。拡大は整数倍だけ |
| ボクセル | 児童劇、工作のワークショップ | `--depth` 3〜6。細い所は斜めの面に埋もれる。まっすぐ置いた形のほうが読める |
- 質感は1作に1つ（texture-filter.md と同じ決まり）。題名・日時には掛けない
- 刺繍の見本画像は**完成予想で、縫えるデータではない**。グッズの相談に添えるときはそう書く

## 画風を言葉にする（画像AI・絵を頼む相手・検索のどれにも使う）
6つの欄を埋める。**画材と光の2つが決まると、だいたい画風が決まる**。
`何を（主役1つ・動き） ＋ 画材 ＋ 光 ＋ 色（3色まで） ＋ 構図（空ける場所） ＋ 入れない物`
| 欄 | 演劇で使う言葉（英語） |
|---|---|
| 画材 | 木版画 woodblock print／石版画 lithograph／切り絵 paper cutout／水彩 watercolor／墨 sumi ink wash／鉛筆 graphite pencil／木炭 charcoal／ガッシュ gouache／版ずれの2色刷り two-color risograph／刺繍 embroidery／貼り絵 torn-paper collage／銅版画 etching |
| 光 | 1本のスポット single spotlight／逆光 backlit silhouette／足元からの明かり footlights／月明かり moonlight／窓からの横の光 side light from a window／曇り overcast／裸電球 bare bulb |
| 構図 | 上を空ける empty space at the top for a title／真上から top-down view／客席から見た舞台 seen from the audience／影だけ shadow only／ごく小さな人物 tiny figure in a large space |
| 時代 | 昭和30年代の広告 1950s Japanese advertising／大正の口絵 Taisho-era magazine illustration／1920年代の劇場ポスター 1920s theatre poster |
| 入れない | 文字 no text／枠 no border／顔の寄り no close-up faces |
- 例（海辺の会話劇）：`an empty chair on a pier, two-color risograph, moonlight, navy and pale yellow, large empty sky at the top for a title, no text`
- 「美しい」「高品質」「感動的」は画風の指定にならない。画材の名前に置きかえる
- 1回に変えるのは1欄だけ。3案は、画材を変えた3つにする
- 画像AIに題名の文字を描かせない。字は後から組む

## 画像AIを使うかどうか
| | 内容 |
|---|---|
| 向く | 案出し、色と光の相談、人に絵を頼むときの説明図 |
| 使わない | 「生成AI不可」の募集・案件（**この道具で描いた絵や変換も、AIに作らせたものに当たるか先に確認する**）、実在の俳優の顔、いない客・なかった場面を本物に見せる絵 |
- [文化庁のチェックリスト＆ガイダンス](https://www.bunka.go.jp/seisaku/bunkashingikai/chosakuken/seisaku/r06_02/pdf/94101701_01.pdf)（令和6年7月31日）から：
  - 作風などのアイデアが共通するだけでは類似性は認められない。創作的な表現が共通すれば、完全な写しでなくても認められる
  - 作品名・キャラクター名を指示に入れると、元の作品を知って作ったと見られやすい → **作家名・作品名・キャラクター名を書かない**
  - 使う前に画像検索などで似た作品が無いか確かめ、指示の文と作った過程を残す
  - 契約で渡すときは、AIで作ったことを相手に説明する
