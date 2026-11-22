# 改訂版の作り方（1つの原稿から「変更箇所表示版」と「清書版」を出す／版を分けて保存する）

## docx-js（node の `require('docx')`）で企画書を組むときの印の付け方
原稿の文字列に印を入れ、生成時に切り替える。清書版と表示版で原稿が食い違う事故を防ぐ。

- `[[+…+]]` … 追加・変更した箇所。`mark` モードのときだけ黄色の蛍光ペン
- `[[?…?]]` … 要確認。常に赤字・太字で「【要確認：…】」と出す

```js
const MARK = process.argv[3] === "mark";
const run1 = (text, o = {}) => new TextRun({ text, font: { ascii: FONT, eastAsia: FONT, hAnsi: FONT },
  size: o.size || 20, bold: !!o.bold, color: o.color, highlight: o.highlight });
function runs(text, o = {}) {
  return String(text).split(/(\[\[\+[\s\S]*?\+\]\]|\[\[\?[\s\S]*?\?\]\])/).filter(t => t).map(t => {
    if (t.startsWith("[[+")) return run1(t.slice(3, -3), { ...o, highlight: MARK ? "yellow" : undefined });
    if (t.startsWith("[[?")) return run1("【要確認：" + t.slice(3, -3) + "】", { ...o, bold: true, color: "C00000" });
    return run1(t, o);
  });
}
// 段落・表のセル・箇条書きの文字は、すべて runs() を通して作る
```

```bash
node kikaku.js 企画書_改訂案N（変更箇所表示）.docx mark
node kikaku.js 企画書_改訂案N.docx
soffice --headless --convert-to pdf --outdir out 企画書_改訂案N.docx
pdftotext 企画書_改訂案N.pdf - | grep -c 要確認   # 清書として出すなら 0 であること
```
- 原稿スクリプト自体も版ごとにコピーする（kikaku_kaitei3.js → kikaku_kaitei4.js）。前の版に戻すときに使う。
- 置換で原稿を直すときは、置換前の文字列が1回だけ出てくることを assert で確かめる。
- 未解決の印が残っていないかを数えるときは、判定用の文字列そのもの（`startsWith("[[?")` やコメント）も数に入るので、その分を差し引く。

## 変更点一覧（Google ドキュメント）を版ごとに作る
- 初版：Drive の create_file に HTML（表を含む）を渡すと Google ドキュメントに変換される。作ったら read_file_content で読み返して、全欄が入っているか確かめる。
- 次の版：copy_file で前の版を複製し（名前に「改訂案N」）、Google Docs の update_doc で
  - replaceAllText：版番号・冒頭の説明・確定した数字、要確認一覧の該当行の頭に「【解消】」を付ける
  - insertText（endOfSegmentLocation）：末尾に「N．改訂案Nの追加変更」として No.・変更前・変更後・理由を追記
  - 返り値の occurrencesChanged がすべて 1 か確認する（0 なら文字列が一致していない）
- 一覧の各行は「書類・欄／変更前／変更後／理由」。ユーザーの指示が元の訂正は、理由にそう書く。

## ドライブへのファイル保存
- 申請書・企画書などの完成ファイルは、create_file の base64Content に `sha256:<64桁>:<絶対パス>` の形でファイル参照を渡す（`sha256sum` で計算）。base64 を手で打たない。
- 1回の呼び出しは約3MBまで。スマホの元写真（4〜5MB）は送れない → 縮小版を送るか、ユーザーに直接アップしてもらうかを聞く。
- 既存の版は上書きしない。ファイル名に「改訂案」「改訂案2」…を付けて新規に置く。
