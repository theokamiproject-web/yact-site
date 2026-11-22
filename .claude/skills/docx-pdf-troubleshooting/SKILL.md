---
name: "docx-pdf-troubleshooting"
description: "Word（docx）をLibreOfficeでPDFにしたとき、日本語の書体が中国語用に置き換わる・文字化け・表崩れ・ページあふれが起きたら使う。書体の導入と指定、原因の切り分け、確認の手順。"
---

# docx→PDF 変換トラブル対応（日本語文書）

## When to use
- PDFにした日本語文書の見た目に違和感がある（「フォントがいや」「字が変」）
- `pdffonts` に WenQuanYi、DejaVu、Droid などが出ている
- 文字化け・□・表のはみ出し・ページ数の増加が出た
- 申請書などの提出書類を、クラウド環境（Linux＋LibreOffice）でPDFにするとき全般

## When NOT to use
- 文章の中身の修正 → 各文書作成スキル（shinsei-keireki-writer など）
- ゼロからPDFを組む場合 → pdf スキル

## 1. 診断
```bash
pdffonts out.pdf                    # 埋め込まれた書体を確認
fc-list :lang=ja family | sort -u   # 環境にある日本語書体
pdfinfo out.pdf | grep Pages
pdftoppm -png -r 80 out.pdf pg      # 全ページを画像にして Read で目視
```

判定：
- WenQuanYi / Droid Sans Fallback が出ている → 元docxの指定書体が環境になく、中国語用の書体で代用された。一部の漢字（直・骨・海・述など）が中国語の字形になる。→ 2と3へ
- DejaVu だけで和文が□ → 日本語の書体自体がない → 2と3へ
- 書体は正しいがページが増えた・表がはみ出す → 4へ

## 2. 書体を入れる（BIZ UD、OFLライセンス、GitHubから取得できる）
```bash
mkdir -p ~/.fonts && cd ~/.fonts && for f in bizudmincho/BIZUDMincho-Regular.ttf bizudmincho/BIZUDMincho-Bold.ttf bizudgothic/BIZUDGothic-Regular.ttf bizudgothic/BIZUDGothic-Bold.ttf; do curl -sSfLO "https://raw.githubusercontent.com/google/fonts/main/ofl/$f"; done; fc-cache -f
```
- 外部に出られない環境なら、既存の Noto Sans CJK JP（ゴシック）と Noto Serif CJK JP（明朝）を使う。IPAゴシックでもよい。
- 書体を選んでもらうときは、本文の一部を各書体で描いた見本画像（PIL）を見せる。描く前に fc-match で実ファイルの存在を確認する。存在しない書体は代用され、見本が嘘になる。

## 3. docx側で書体を明示する（python-docx）
スタイルだけでなく、全 run の eastAsia まで指定する。テーマ書体の指定（asciiTheme など）が残っているとそちらが優先されるので、消す。
```python
from docx.oxml.ns import qn
def setfont(el, name):
    rpr = el.get_or_add_rPr(); rf = rpr.find(qn('w:rFonts'))
    if rf is None: rf = rpr.makeelement(qn('w:rFonts'), {}); rpr.insert(0, rf)
    for a in ('w:ascii','w:hAnsi','w:eastAsia','w:cs'): rf.set(qn(a), name)
    for a in ('w:asciiTheme','w:hAnsiTheme','w:eastAsiaTheme','w:cstheme'):
        rf.attrib.pop(qn(a), None)
G, M = 'BIZ UDGothic', 'BIZ UDMincho'
is_head = lambda n: n.startswith('Heading') or n == 'Title'
for st in d.styles:
    if st.type == 1: setfont(st.element, G if is_head(st.name) else M)
def walk(ps):
    for p in ps:
        for r in p.runs:
            setfont(r._r, G if is_head(p.style.name) or (r.bold and r.text.startswith('【')) else M)
walk(d.paragraphs)
for t in d.tables:
    for row in t.rows:
        for c in row.cells: walk(c.paragraphs)
```
既定の組み合わせ（ユーザーが選んだもの）：見出し＝BIZ UDゴシック、本文＝BIZ UD明朝、本文中の【項目名】＝ゴシック太字。

## 4. ページあふれ・表崩れ・空白ページ
- 書体を変えると字幅が変わり、ページが増えることがある → 文章を削る前に `pdfinfo` で枚数を確かめてから判断する。
- 表の列幅は元docxの設定に依存する → セルの文章を短くするのが最も安全。列幅の変更は様式を崩すので避ける。
- 空白ページ → 末尾の空段落や改ページを確認して削除する。
- 画像が帯状に切れて一部しか見えない → 画像を入れた段落に固定の行間（docx-js の `spacing: { line: 300 }` など）が付いている。画像だけの段落は行間を指定せずに作る（`new Paragraph({ children: [new ImageRun(...)] })`）。
- 写真を入れた docx が数MBになる → 入れる前に `convert in.jpg -auto-orient -resize 1600x -quality 85 out.jpg` で縮小する（A4の枠に8〜9cm幅で載せるならこれで足りる）。

## 5. 再確認
- `pdffonts` に、指定した書体だけが出ているか
- 全ページを目視する（文字切れ・表崩れ・空白ページ）
- `pdftotext out.pdf -` で本文を取り出し、字数と文字化けを確認する

## 6. 受け渡しの注意
Wordファイルも渡すときは、次の一言を添える。「BIZ UDはWindows 10以降なら最初から入っている。Macは Google Fonts から無料で入れられる。入っていないと別の書体で表示される。」