# ポスターの手法の練習（架空公演3枚）
references/poster-methods.md の7作から手法だけを取り、構図・色を変えて組んだ。公演名以外（劇団・人名・会場・日付）はすべて架空。戯曲はすべてパブリックドメイン（チェーホフ、ゴーリキー）。写真は Wikimedia Commons のパブリックドメインの能の写真（examples/photo と同じ出典）。

- `A.jpg` かもめ … 文字が主役＋1つの色の面。かすれた極太明朝（texture.py distress 0.7）・汚れた紙（paper）
- `B.jpg` どん底 … コピー刷りの赤い写真の帯（texture.py copy）＋稽古場の書き込み＋あらすじを段で敷いた模様
- `C.jpg` 桜の園 … 同じ写真の縦の帯4本＝4幕（photo.py duo で幕ごとに色だけ変え、第四幕だけ人物が消えかける）
- `texture_sheet.jpg` … texture.py の見本（distress 0.6／1／1.4、paper、copy 墨・赤、halftone）
- `src/*.html` … 組み版（冒頭に版面表）。画像の素材は README の手順で作り直す。書体は Google Fonts（Zen Old Mincho 900、Shippori Mincho B1 800、Dela Gothic One、Zen Kaku Gothic New、Klee One、Archivo Black、Playfair Display 900）
- 測定：3枚とも color.cjs page で基準未満0件・要目視0件

## 設計の表（originality.md。一番近い参考との差）
| 項目 | A かもめ ／ 近い参考 B（文字の塊＋青い四角） | B どん底 ／ 近い参考 C（コピー写真＋赤ペン）・D（赤い菱形＋本文の模様） | C 桜の園 ／ 近い参考 G（3コマの反復）・E（2色の写真） |
|---|---|---|---|
| ①判型と枠 | 1.25 → 1.41 **変** | 同じ1.41・枠なし（同） | 1.33 → 1.41 **変** |
| ②地 | 汚れた紙（同） | 白い紙（同） | 平らな灰緑・青緑 → 淡い紙 **変** |
| ③主役の位置 | 中央の文字の塊 → 右上へ裁ち落とした朱の円 **変** | 左上の肖像／中央の菱形 → 全幅の横帯 **変** | 横3コマの積み重ね／地平線 → 縦の帯4本 **変** |
| ④題名の位置 | 縦組み3列で紙面の中央 → 最下部に横組み1行 **変** | 右端の縦（中抜き）／右の縦 → 左端の縦、帯にかかる **変** | 最下部の横組み／右上の縦 → 最上部の横組み **変** |
| ⑤題名の書体・色 | 極太明朝・墨（同。書体の系統は可） | 赤の中抜き → 墨のべた（極太ゴシック）**変** | クリームの明朝 → 墨の明朝 **変** |
| ⑥第2の題字 | 左上の英題 → 左端に縦の英題（セリフ）**変** | 中央の縦の題字 → なし（英題は右上）**変** | ブラックレターの欧文 → 小さなセリフ体 **変** |
| ⑦クレジット | 左下の縦組み＋出演一覧 → 左上の横組み **変** | 左下の出演一覧 → 左下（同） | 左の縦組み → 右下の横組み **変** |
| ⑧日付・会場 | なし → 題名の上・右寄せ **変** | 左端に回して → 右上に横 **変** | 左の縦 → 左下の横 **変** |
| ⑨色 | 墨＋青 → 墨＋朱 **変** | 赤・墨・白（同） | 灰青緑・クリーム → 桜→若葉→熟れ→灰の4段 **変** |
| ⑩技法 | かすれ・汚れた紙（同・可） | コピー刷り・書き込み・本文の模様（同・可） | 反復のコマ・2色の写真（同・可） |
| **変えた数** | **7／10**（③④とも変） | **7／10**（③④とも変） | **9／10**（③④とも変） |

縮小して参考と横に並べ、別の作品に見えることを目で確かめた（並べた画像は参考を含むので置かない）。

## 練習で分かったこと
| 作 | 問題 | 直したこと |
|---|---|---|
| A | 紙の縁の汚れが太く、煙のように見える／かすれが砂のように細かすぎる／円の中の白い抜けが大きすぎる | paper の --edge 0.45・--dirt 0.6／distress を 0.7 に／円は 0.45 |
| A | 円と題名の間が大きく空き、上下に分かれて見える | 円を120px下げ、かもめ1羽を円の中に（遊び1か所） |
| B | 書き込みの墨の字が赤い写真の上で読めない | 書き込みを紙片（地と同じ色＋薄い影）に乗せる。台本に貼った付箋のように見えて意味も合う |
| C | 第四幕を別の場所の写真にしたら、別の写真に見えて「同じ場所から人がいなくなった」が伝わらない | 同じ切り抜きを暗い灰に16%だけ重ねて「消えかける」にした |
| 共通 | 参考に比べて静か（遊びが1か所ずつ） | 参考 A・D は小さな要素を8個以上散らしていた。にぎやかさが要る公演では、散らす数を先に決める |

## 再現（素材）
```
# A
python3 scripts/texture.py paper 1080x1528 paper.png --tone '#eeebe2' --seed 2 --edge 0.45 --dirt 0.6
（Zen Old Mincho 900 で「かもめ」を透過PNGに）python3 scripts/texture.py distress title.png title_d.png --amount 0.7 --seed 3
（朱の円を透過PNGに）python3 scripts/texture.py distress circle.png circle_d.png --amount 0.45 --seed 8
# B
python3 scripts/texture.py copy band_src.jpg band.png --level 0.42 --color '#c0201c' --seed 2   # Noh5.jpg を 1080:620 に切ったもの
python3 scripts/texture.py paper 1080x1528 paper.png --tone '#f3f1ec' --edge 0.3 --dirt 0.5 --seed 4
# C（Teika の写真を x620–1044 で縦に切った fig.jpg）
python3 scripts/photo.py duo fig.jpg --dark '#2a1a1e' --light '#f2b8c2' --out s1.png   # s2 #1f2a22/#cfe0b8、s3 #2b2118/#e7c58a
python3 scripts/photo.py duo fig.jpg --dark '#1c1f24' --light '#b9c0c8' --out s4f.png  # 暗い灰 #24282e に16%で重ねて s4.png
（撮影後）python3 scripts/collage.py grain raw.png out.png --sigma 5〜6
```
