# 動きとシルエットの基本（SVG＋CSS／小さなJavaScript）

出典は各項目に。【推測】は経験則や換算。

## 1. 12の原則のうち、小さな生き物に効く5つ（実装の言葉で）
| 原則 | 実装 |
|---|---|
| タイミング | 泳ぎ・羽ばたきの周期 0.8〜1.5秒。小さな反応は100〜300ms |
| スローイン・アウト | 往復は sin 波（JS）か `cubic-bezier(.37,0,.63,1)`＋`alternate`。登場は `cubic-bezier(.33,1,.68,1)` |
| 弧 | 等速の前進（linear）に sin の上下を足して軌跡を曲線に |
| フォロースルー | 部位ごとに位相を遅らせる（下の3） |
| 副次動作 | ひれ・髪・まばたきは主周期と整数比にしない（主1.0s／副1.3s・1.7s） |
出典: https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation ／ https://www.nngroup.com/articles/animation-duration/ ／ https://easings.net

## 2. 泳ぎ（体に乗る波・振れ幅・速さ）
- 波は頭→尾へ進む。体に乗る波：アジ・サバ型 ≤0.5波、ウナギ型 ≈1波。イルカ・人魚は上下方向。
- 振れ幅は頭で小さく尾で急に大きく（2次式）。人魚（ドルフィンキック実測）：肩1：腰1.3：膝2.7：足首4.5：尾5.5。
- 速さ：Strouhal数 St=f·A/U ≈0.3（Aは尾の全振幅）。→ **前進速度 U = f·A/0.3** で決める。
- 人魚パフォーマーは「キック2回→短い滑走」。滑走中は振れ幅を0.3程度まで下げる。
- フィンは脛より約0.15周期遅れ、最大25〜30°しなる【推測を含む】。
出典: Lauder & Tytell 2006 https://bpb-us-e1.wpmucdn.com/sites.harvard.edu/dist/6/58/files/2022/03/Lauder.Tytell.2006.pdf ／ https://pmc.ncbi.nlm.nih.gov/articles/PMC9566274/ ／ https://www.biology.ox.ac.uk/node/1030831 ／ https://aquamermaid.com/blogs/news/mermaid-swimming-techniques

## 3. 遅れてついてくる動き
- 先に動く部分が先に止まり、軽い部分は遅れて長く動く。1節あたりの遅れ ≈ 360°×波数÷節数。髪・布は1段あたり周期の10〜20%遅らせる。
- 髪は「根元は固定、毛先ほど大きく遅れて波打つ」。根元の輪郭は動かさない（頭頂に段差が出る）。
出典: https://education.siggraph.hosting.acm.org/static/HyperGraph/animation/character_animation/principles/follow_through.htm

## 4. シルエット（1色の影絵）で読ませる
- 部位を塊にしない：体と手足・髪の間に大中小の隙間（ネガティブスペース）。触れそうで触れない「接線」は避ける。
- 重なる部分は地の色の細い縁取り（1〜2px）で切れ目を作る（腕・胸びれ）。
- 髪は細い線を数本ではなく、**量のある房（塗り）＋縁からはみ出す細い毛**。頭の丸い輪郭を見せない（禿げて見える）。
- 頭と房の上縁は1本の連続した線にし、角を丸める（段差を作らない）。房は首まわりだけ体に密着、その先は離す（全部密着させると塊＝別の生き物に見える）。
- 先端（鼻先・頭）は輪郭の幅と半円の半径をそろえる（こぶ・角が出る）。
- 確認：`filter:brightness(0)` で黒くし、48px程度まで縮小しても何か分かるか。
出典: https://www.waltdisney.org/sites/default/files/2020-05/T%26T_Silhouette-final2.pdf ／ https://cursa.app/en/page/character-animation-starter-kit-readable-poses-silhouettes-and-line-of-action

## 5. Web実装
- `prefers-reduced-motion: reduce` では動く脇役を出さない（文字のフェードも即表示に）。
- 動きは requestAnimationFrame の経過時間で計算（裏タブで止まる）。動かすのは transform と opacity、またはSVGのパス再計算（頂点30〜40点程度）。
- `transform-box:fill-box` を付けないと transform-origin がSVG全体基準になる。
- 確認用に「時刻を受け取って描く関数」を window に出し、自動の動きを止めるフラグを用意する（止めないと確認画像が上書きされる。実際に起きた）。
出典: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion ／ https://web.dev/articles/animations-guide ／ https://developer.mozilla.org/en-US/docs/Web/CSS/transform-box

## 6. 練習作品：魚の影絵3段階（examples/fish-3stages.html）
| 段階 | 作り方 | 見え方 | 足りないもの |
|---|---|---|---|
| 1 固い | 1枚の絵を等速で動かし上下に揺らす | 滑るシール | 体のしなり |
| 2 なめらか | 背骨の曲線＋一定の振れ幅、1波 | ヘビ・ウナギのよう | 頭が揺れすぎ、尾に力がない |
| 3 生きている | 振れ幅を頭0.3→尾6.2（2次）、0.5波、尾びれ0.25周期遅れ、胸びれ別周期、2回振って1.2秒滑走、頭の向きのゆらぎ | 魚らしい推進 | 滑走中も前進速度が一定（本来は減速） |
**分かったこと**：「なめらか」と「生きている」の差は、振れ幅の分布（頭は動かない）・遅れ（尾びれ・胸びれ）・リズム（加速と滑走）の3つ。
**自分の目で見つけて直した不具合**：鼻先が角ばる（頂点が少ない→40点に）、鼻先にこぶ（先端の幅と頭の半円の半径差）、胸びれが読めない（大きく・地の色の縁取り）。
