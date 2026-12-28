# 欧文書体（題名の英語・数字・日付）
出典：[PhotoshopVIP「英語フリーフォント147選」](https://photoshopvip.net/167737)（2026-05-01公開、本文を2026-12-25に確認）。5分類：サンセリフ41・セリフ28・筆記体22・手描き/ブラシ21・ディスプレイ35。書体ごとに一行の紹介とリンクだけで、組み方の説明はない。**記事も「使用条件は各配布ページで確認」と書いている**＝題名の「商用可」だけで使わない。

## 使用条件まで確かめた10書体（Google Fonts で配布、OFLの原文があることを確認。2026-12-25）
| 書体 | 形 | 向く | 合わせる和文 |
|---|---|---|---|
| Rubik 800 | 角の丸い極太 | 喜劇、家族、子ども、**立体の文字** | M PLUS Rounded 1c 900 |
| Montserrat 800 | 幅の広い幾何学 | 現代劇、施設の案内 | Zen Kaku Gothic New 900 |
| Kumbh Sans 800 | Oが真円に近い | 静かな現代劇、ロゴ | Zen Kaku Gothic New 700 |
| Familjen Grotesk 700 | 癖の少ない骨太 | 日付・料金など情報の数字 | BIZ UDPGothic |
| Recursive 800 | 機械の字と手の字の間 | 会社・裁判・番号の劇 | IBM Plex Sans JP |
| Limelight | 縦だけ極太の劇場の看板 | 1920〜30年代、音楽劇 | Kaisei Decol |
| Nixie One | 細いタイプライター | 手紙、朗読、回想（20pt以上で） | Zen Old Mincho |
| Road Rage | かすれた細長い極太 | 社会劇、群像、コラージュ | Dela Gothic One |
| MonteCarlo | 細い飾りの筆記体 | 招待状、翻訳劇の題の添え | Shippori Mincho |
| Praise | 太い筆の筆記体 | 祝祭、レビュー、懐かしい喜劇 | Potta One |

（向き・和文との組は自前の判断）

## 題字の見本12書体（戯曲名で組んだ。すべて書体ファイル内にOFLの記載。`examples/latin-titles.jpg`）
| 書体 | 見本の題 | 合わせた和文 | 黒／白抜きの最小 |
|---|---|---|---|
| Nyght Serif Dark | Macbeth（縦に回す） | しっぽり明朝 700 | 15／29pt |
| Road Rage | An Enemy of the People | Dela Gothic One | 12／23pt |
| Aspekta 900 | R.U.R.（1字ずつ積む） | Zen Kaku Gothic New 900 | 8／9pt |
| Nixie One | Three Sisters | Zen Old Mincho | 10／19pt |
| Mistral SingleLine | The Seagull（線を足して太らせる） | Klee One 600 | 15／29pt |
| Formera | A Doll’s House（数字が上下する。料金表は×） | Zen Kaku Gothic New 500 | 8／9pt |
| Praise | A Midsummer Night’s Dream | Potta One | 10／19pt |
| Rubik 900 | The Government Inspector | M PLUS Rounded 1c 900 | 8／9pt |
| Lavoir | Twelfth Night（小文字なし。合字TH・FTは切る） | Zen Maru Gothic 700 | 8／9pt |
| Limelight | Salome（2字×3段） | Kaisei Decol 700 | 8／16pt |
| MonteCarlo | Cyrano de Bergerac | しっぽり明朝 500 | 19／38pt |
| Prida65 | The Cherry Orchard（小文字なし） | Zen Old Mincho 600 | 29／57pt |

- 最小は `python3 scripts/thin_stroke.py 書体.ttf` で測る（細い線が黒0.1mm・白抜き0.2mmになる大きさ。自前の目安で、刷って確かめてはいない）
- 外した2つ：Recia（配布元の規約の頁を読めなかった）、Serreria Sobria（¥・–・’がない）

## 147書体すべての使用条件（2026-12-25に確認。一覧は `latin-fonts-147.csv`）
**記事の題名は「商用可」だが、無料のままで商用に使えると読めたのは65書体（44%）。69書体は個人利用のみ**（入場料を取る公演のチラシには使わない）。
- 商用可・原文か作者の記載を確認（26。上の10書体を含む）
  - サンセリフ：Rubik、Formera、Rinter、Stilu、Montserrat、Familjen Grotesk、Kumbh Sans、Folies Bergere font、Aspekta Sans Serif、Recursive Sans & Mono
  - セリフ：Helgoland、Cenotaph Titling、Rosemartin、NYGHT SERIF v0.5、Nixie One Typewriter、Ade Display
  - 筆記体：Mistral SingleLine Script、Montecarlo、Praise、Devina Garden
  - 手描き・ブラシ：Gothic 129、Midfriend、Road Rage
  - ディスプレイ：Stanley、Vaderlands、Limelight
- 商用可・配布サイトの表示まで（39。同梱の条件文を読んでから使う）
  - サンセリフ：Bounded、St. Martin、Karst、WT Karsa Mono、Murs Gothic、Peghas、Hamburg Hand Display、Current Free、Aqum、Orbital、Onder、Galgo Condensed、Memoir
  - セリフ：Montreau Serif、Prida65、ZT Otez Serif、FT Milky、Recia、Rondal Serif Free、Cotta、Serreria Sobria
  - 筆記体：Siderland、Luxurious Calligraphy、MILLES、Eisley Claise Handwriting
  - 手描き・ブラシ：Fun Display、Emmeline、Wintersoul、Abuget Brush、Arkipelago
  - ディスプレイ：Feronia、Pixelcastle、Lavoir、Neuropol Y2K、Kudri Weird Headline、Empire、SG Summer、Soffiti、Titoli Di Testa
- Adobe Fonts の契約があれば可（3）：The Youngest、Above The Beyond、Parlare
- 記載が食い違うので使わない（5）：Farabee、Dx Lactos、OldNewspaper、Aventine、One Day
- 有料（4）：Zizo、Rissa、Psygen、Buffet Script（記事のリンク先は作者のページではない）／確認できず（1）：De Breeds
- サイトごとの癖：Pixelbuddha は「Personal license」だと依頼仕事も不可、商用版も印刷5,000部まで。Pixel Surplus の無料商用は25,000部未満、動画は別料金。Free Design Resources は16書体中14が体験版

## 決まり
- 筆記体は大文字だけで組まない（MonteCarlo・Praise の「HOME」は飾りがぶつかって読みにくかった）。先頭だけ大文字
- 欧文は1枚に1書体。日付と数字も同じ書体でそろえると、和文が別でもまとまる
- 和文と組むときは、形の特徴を1つだけそろえる（丸い角・太さ・縦横の太さの差のどれか）
- 日本語の客に向けるなら、欧文は飾りか絵の役。日時・会場・料金は和文でも書く
- 立体にする書体は、いちばん細い線が文字の高さの1割以上のもの（目安）。細い線（Nixie・Limelight の横線）は棒に見える
- 新しい書体を使う前に：①配布ページの使用条件（印刷物・ロゴ・団体の商用）②使う字と「¥」「–」があるか ③条件の文を案件の控えに残す
