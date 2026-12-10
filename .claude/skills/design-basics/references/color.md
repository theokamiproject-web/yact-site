# 配色（決める順番・数値・点検）

## 出典
| 内容 | 出典 |
|---|---|
| 文字のコントラスト比 4.5:1（大きい文字 3:1）、大きい文字＝18pt（約24px）以上か14pt（約18.66px）以上の太字 | [W3C Understanding SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)／[G145](https://www.w3.org/WAI/WCAG21/Techniques/general/G145) |
| 7:1（AAA） | [W3C SC 1.4.6](https://www.w3.org/WAI/WCAG21/Understanding/contrast-enhanced) |
| 相対輝度とコントラスト比の式 | [WCAG 2.2 用語集 relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance) |
| 画像の上の文字は「最も条件の悪い背景」で判定。半透明の面（スクリム）は部分に当てる | [NN/g](https://www.nngroup.com/articles/text-over-images/)／[Material Design](https://m1.material.io/style/imagery.html) |
| 色の見え方の多様性：日本人男性の約5%（20人に1人）、女性の約0.2%（500人に1人） | [埼玉県 カラーユニバーサルデザインガイド](https://www.pref.saitama.lg.jp/documents/32578/ud_saitama.pdf)／[鳥取県](https://www.pref.tottori.lg.jp/secure/954753/CUD01_08.pdf)（元は平成12年版障害者白書） |
| 色覚の模擬（P型・D型・T型） | [Machado, Oliveira, Fernandes 2009](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html) |
| Oklab／OKLCH（明度が見た目に近い色空間）。ただしOKLCHの明度はWCAGの比とは別物 | [Oklab（Ottosson 2020）](https://www.wikiwand.com/en/articles/OKLab)／[uxdesign.cc](https://uxdesign.cc/stop-using-oklch-lightness-for-your-color-scale-02025deca49d) |
| 同じ色でも周りの色で違って見える（色の相対性） | [Albers『Interaction of Color』紹介](https://www.themarginalian.org/2013/08/16/interaction-of-color-josef-albers-50th-anniversary/)／[BU](https://www.bu.edu/articles/2018/the-science-of-color) |
| PCCS：色相24とトーン12で色を選ぶ日本の体系 | [Wikipedia: PCCS](https://en.wikipedia.org/wiki/Practical_Color_Coordinate_System) |
| 印刷の総インキ量：340%（新聞240%）／300%以内を推奨する解説もある。小さい文字はK100 | [光村印刷 入稿データシート](https://www.mitsumura.co.jp/assets/pdf/datasheethosokumitsu_201911.pdf)／[Classmethod](https://dev.classmethod.jp/articles/dtp_points/)／[Wikipedia: Rich black](https://en.wikipedia.org/wiki/Rich_black) |

## 決める順番
1. **雰囲気を言葉で3つ**（例：夜・灯り・孤独）。色の名前ではなく場面の言葉
2. **基調色を1つ**選ぶ。下の表で明るさ（L）と鮮やかさ（C）の範囲を決め、色相は作品のモチーフから
3. `node scripts/color.cjs make #基調 --scheme mono|analog|comp|split` で5色（墨・紙・主・副・淡）を出す
4. **役割と面積**を守って当てる：紙60〜75%／主10〜25%（題字・帯）／墨＝本文／副5%以下（一点だけ）／淡＝区切りの面・帯
   - 面積の換算：A4（794×1123）は約89万px²で、主10〜25%＝約9〜22万px²。Instagram（1080×1350）は約146万px²で、主＝約15〜36万px²
   - 淡は紙との比が1.2〜1.3しかない。面と4px以上の帯に使い、1〜2pxの罫は墨で引く
   - 5色すべてを使わなくてよい。使わなかった役割は版面表のコメントに書く（例「淡・主字は不使用」）
5. **測る**：`color.cjs page 原稿.html`（全文字の比）→ `color.cjs sim 画像 out.png`（色覚3型と白黒）
6. 印刷なら、色をCMYKで指定し直し、総インキ量300%以内・小さい文字はK100

## 雰囲気と明るさ・鮮やかさ（作業の目安。規格ではない）
| 雰囲気の言葉 | 基調の L（明るさ） | C（鮮やかさ） | scheme |
|---|---|---|---|
| 静か・冬・回想 | 0.35〜0.50 | 0.03〜0.08 | mono |
| 夜・深い・悲劇 | 0.25〜0.40（地を暗く） | 0.05〜0.10 | comp（灯りの副を明るく） |
| 温かい・家族・喜劇 | 0.55〜0.65 | 0.12〜0.16 | analog |
| 祭り・子ども・にぎやか | 0.60〜0.70 | 0.15以上 | split（副は面積を小さく） |
| 懐かしい・昔・記憶・夏の終わり | 0.55〜0.65 | 0.06〜0.10 | analog（紙を生成りに） |
| やわらかい・やさしい・春 | 0.62〜0.72 | 0.08〜0.12 | analog（紙は基調の色相のまま） |

- **季節の言葉は色相だけを決める**：春＝桜H0〜20・若草H130、夏＝空・海H220〜240・ひまわりH75、秋＝紅葉H40〜60、冬＝H240〜260。行（明るさ・鮮やかさ）は残りの言葉で決める。季節の言葉しかないときは、春→やわらかいの行、冬→静かの行
- **言葉が複数の行にまたがるとき**：作品の「時間」を表す言葉（懐かしい・夜・冬など）で行を決め、「人・題材」の言葉（子ども・家族）は副と面積で足す。例「夏・子ども・懐かしい」→ 懐かしいの行（C0.06〜0.10）で基調を夏の色相に、子どもは副を明るく
- **上書きしてよいもの**：`make` の5色は出発点。副と紙は上書きしてよい（`--accent L,C,H`・`--paper-hue H`）。上書きしたら出力の表（matrix）で文字の組が基準を満たすかを必ず見直す。墨と主は上書きしない（主を変えるなら基調から作り直す）
  - 副の目安：明るい地の上で「にぎやか・子ども」なら L0.70前後・C0.15前後の明るい差し色、夜の地なら L0.8前後
  - 紙の目安：懐かしい・温かい → 色相60〜80（生成り）、冷たい・静か → 基調の色相のまま

## 練習で分かった数値
- **紙（ほぼ白）の上の文字は、色相に関係なく OKLCH の L で決まる**。C=0.14 のとき、3:1 には L≤0.63〜0.66、4.5:1 には L≤0.53〜0.56（色相30〜330°で計算。`examples/color` の記録）
  - 橙・黄・黄緑は「その色らしい明るさ」がこの上限を超えやすい。主は面と太い題字に使い、小さい文字は明度だけ下げた「主字」にする（`make` が自動で出す）
- 自動で作る副は、主と明るさを0.2離す。似た明るさの近い色相だと、色覚3型でも白黒でも区別がつかなかった（色差0.036）
- 夜の地（暗い地）では、副を L0.8前後・C0.15前後の明るく鮮やかな色に上書きする。自動の副は L0.55 で濁った
- 赤と緑（#d62728／#2ca02c）は、色覚3型の最小色差が0.039で見分けにくい。赤と青（#d62728／#1f77b4）は白黒で色差0.010、ほぼ同じ灰色になる
- 鮮やかな赤の文字を鮮やかな青の地に置くと、比1.80でちらつく（×の作例）

## 見分けやすさの目安（color.cjs の色差）
- Oklab距離 0.05未満＝見分けにくい、0.10未満＝要注意（作業上の目安。規格ではない）
- 色だけで区別しない。線の形・文字・位置も変える（凡例、席種、日付の色分けなど）

## 失敗の型
| 症状 | 原因 | 直し方 |
|---|---|---|
| 色が多くて散らかる | 色の役割を決めずに足した | 5色以内。役割の表に当てはまらない色は消す |
| ちらつく | 鮮やかな補色を同じ明るさで隣に置いた | 一方の明るさを0.3以上ずらすか、間に紙色を挟む |
| 品がない | 主の鮮やかさが高く、面積も大きい | C0.10以下に落とすか、面積を25%以下に |
| 灰色の小さい文字が読めない | 比が4.5未満 | 墨に戻す。説明の文字を薄くして段階をつけたいなら、色ではなくサイズで |
| 画面と印刷で違う | RGBの鮮やかな色は印刷で出ない | CMYKで指定し直し、紙に刷った見本で確認する |

## ツール
`scripts/color.cjs`（コマンドは先頭のコメント）
- `pair`：2色の比と判定
- `matrix`：全組の比、色覚3型の最小色差、白黒の色差
- `make`：基調色から5色＋必要なら主字を作り、`matrix` まで
- `page`：HTMLの全文字の比。画像の上の文字は「photo.py text で判定」と出す
- `sim`：通常・P型・D型・T型・白黒の5面
