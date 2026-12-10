# 写真の扱い（解像度・切り抜き・文字の重ね・2色化）

## 出典
| 内容 | 出典 |
|---|---|
| 商業印刷の写真は、実際の印刷サイズで350dpi前後（300でも実用）。大判ポスターは150〜200dpi。解像度は後から上げられない | [Canon](https://personal.canon.jp/articles/tips/print-howto/lesson03)／[issoh](https://www.issoh.co.jp/column/details/7979/) |
| 主役が向いている側・動く側に空きを残す（lead room／looking room）。三分割と合わせて使う。絶対の規則ではない | [Wikipedia: Lead room](https://en.wikipedia.org/wiki/Lead_room)／[24ways](https://24ways.org/2008/art-directing-with-looking-room/) |
| 画像の上の文字は最悪の背景で判定する。半透明の黒い箱でも明るい写真では足りないことがある | [NN/g](https://www.nngroup.com/articles/text-over-images/) |
| スクリム（半透明の面）は文字の所だけに。全面にかけない | [Material Design](https://m1.material.io/style/imagery.html)／[Smashing Magazine](https://smashingmagazine.com/2023/08/designing-accessible-text-over-images-part1) |
| 文字のコントラスト比 4.5:1／大きい文字 3:1 | references/color.md |
| 練習の写真：Wikimedia Commons のパブリックドメイン（「俊寛」野口兼資、「能」Noh5.jpg） | [Shunkan](https://commons.wikimedia.org/wiki/File:Shunkan_NOGUCHI_Kanesuke.jpg)／[Noh5](https://commons.wikimedia.org/wiki/File:Noh5.jpg) |

## 手順
1. **解像度を先に確かめる**：`photo.py info 写真 --mm 210x297`（ウェブは `--web 表示幅`、表示幅の2倍の画素が必要）
   - 足りなければ、写真を小さく使う（枠を小さくする）か差し替える。拡大はしない
2. **主役の位置を読む**：`photo.py grid 写真 out.jpg` で座標を重ね、顔（目）の位置 x,y と向きを読む
3. **切り抜く**：`photo.py crop 写真 --focus x,y --look right|left|none --ratios 4:5,16:9,1:1`
   - 向いている側に空き、目は上1/3。端に当たって置けないときは警告が出る → `--zoom 0.85` で寄る
   - 全身を切ってはいけないときは `--keep x0,y0,x1,y1`
4. **文字を置く場所を選ぶ**：`photo.py text 写真 --box x,y,w,h --color #文字色 [--large] --out 確認.jpg`
   - 判定の順：①そのままで基準を満たす暗い（明るい）所を探す → ②反対の文字色にする → ③幕を部分にかける（0.6以下）→ ④不透明の帯
5. **色を合わせる**（必要なら）：`photo.py duo 写真 --dark 墨 --light 紙` で配色の2色に置き換える
6. **目で見る**：人物を端で半分に切っていないか、首・手首・膝など関節で切っていないか、主役の頭上が詰まりすぎていないか

## 練習で分かったこと
- 「俊寛」（右を向いた人物）：顔を左1/3に置くと、4:5・16:9・1:1・9:16の4比率すべてで三分割に置けた。中央に置こうとすると16:9では端に当たって置けなかった
- 「能」（正面・全身）：枠いっぱいでは目が上1/3に来ない（0.42）。`--zoom 0.85` で寄ると0.33に置け、足元（`--keep`）も残った。ただし1:1では右端の囃子方が半分切れる → 人の数で比率を選ぶ
- 文字の比：暗い天井・暗幕の上は比14〜15で幕不要。明るい紙と衣装の上は1.12で、黒幕0.52が必要。幕より「暗い所に文字を移す」が先
- 範囲に白足袋のような小さな明るい点が入ると、最悪の明るさが跳ね、反対色の提案も出なくなる → 範囲は主役から外して取る
- 2色化：配色の墨×紙、または焦茶×灯り色にすると、古い写真・画質の揃わない写真でも紙面の色に揃う
- 古い写真は1280〜1920px程度で、A4全面には181dpi以下（「俊寛」181dpi、「能」88dpi）。A4ならはがき大以下で使う

## 失敗の型
| 症状 | 原因 | 直し方 |
|---|---|---|
| 写真がぼやける・ギザギザ | 実効解像度不足 | 写真を小さく使う。拡大しない |
| 窮屈・落ち着かない | 主役が向いている側を詰めた | 向いている側に空きを（`--look`） |
| 間延びする | 主役を中央に小さく置いた | 寄る（`--zoom`）。目を上1/3に |
| 文字が読めない | 明るい所・騒がしい所に白文字 | 暗い所へ移す → 反対色 → 部分の幕 → 帯 |
| 写真が死ぬ | 全面に濃い幕 | 幕は文字の所だけ、0.6以下 |
| 写真ごとに色がばらばら | 撮影条件の違い | 2色化（duo）か、白黒にそろえる |
