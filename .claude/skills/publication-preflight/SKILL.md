---
name: publication-preflight
description: 入稿前チェック（preflight）の実行と読み方。ページ数・サイズ・塗り足し・欠落素材・本文あふれ・ノンブル・フォント・解像度・色の確認結果（PASS/WARNING/FAIL/MANUAL CHECK）を扱う。HTML→PDF（Chromium/Vivliostyle）で作ったカラー冊子を、CMYK変換・アウトライン化・本文黒のK100化・表紙連結して印刷所へ出す仕上げ（「入稿準備」「CMYKにして」「フォントをアウトライン化」）にも使う。
---
# Publication preflight

`npm run publication:preflight -- <id>`（または `publication:all`）。要 `build`+`render` 済み。結果は `output/<id>/preflight.{md,json}`。FAIL があれば終了コード1。

**これは入稿適合の保証書ではない。** 項目は AUTOMATED CHECK（決定的な測定）/ HEURISTIC（経験則）/ MANUAL CHECK（未確認）に分類され、総合判定に「ready」はない。

## ステータス
- **PASS**: 自動で確認でき、問題なし
- **WARNING**: 問題の可能性。理由を確認して判断（例: Type 3 フォント、RGB画像、本文枠が疎）
- **FAIL**: 修正が必要（欠落素材・本文切れ・ページ数不一致・ノンブル誤り・未解決のBLOCKER/HIGH）
- **MANUAL CHECK**: v0.1 では自動確認できない。**確認済みではない**（CMYK/PDF-X、クロップマーク、批評・校正の未完了）

## 項目
P00 公開境界（非公開の号が公開ツリーにある→FAIL）, P01 flatplan/schema, P02 未配置記事, P03 未知layout, P04 欠落素材, P05 キャプション欠落(FAIL), P06 原稿量, P08 総ページ数, P09 PDFページ数, P10 PDFが最新か, P11 仕上がりサイズ(TrimBox), P12 塗り足し(BleedBox), P13 トンボ, P14 フォント埋め込み, P15 テーマフォント有無, P17 白ページ, P18 画像破損, P19 本文あふれ/はみ出し, P20 ノンブル欠落/重複/誤り, P21 セーフエリア, P22 実効ppi, P23 断ち落とし画像の塗り足し, P24/P25 画像色空間, P26 PDF色/PDF-X, P27 Critic（見た成果物に結び付いたレビューのみ判定。古いレビューは MANUAL CHECK）, P28 Proofreader, P29 孤立行(HEURISTIC), P30 未充填頁(HEURISTIC), P31 目次の欠落, P35 同じ見開きの似た写真(HEURISTIC。構図の向き＋色の配置で比較。意図した連続は flatplan に intentional_similar: true＋notes), P36 2色刷り（inks 宣言時のみ。全ページ画像を画素ごとに知覚色差で判定し、墨＋特色で刷れない色があれば FAIL。版分けは未対応）, P32-P34 ICC・オーバープリント/トラッピング/インキ総量・印刷会社適合（MANUAL CHECK）

## 対処
- P19 FAIL: 台割のページ配分/variant/原稿量。`rhythm.md` の `fill` 列を根拠に
- P10 FAIL: ソース変更後に再build。P16: 再render
- P22: 画像を高解像度に差し替え（元データは残す）
- P14 Type 3: Chromium出力の仕様。印刷所のpreflight可否を確認
- MANUAL CHECK は号の記録（`notes/decisions.md`）に「誰が・いつ・何を確認したか」を残す

## v0.1 のスコープ外
CMYK自動変換、PDF/X適合保証、印刷会社別プロファイル。これらは MANUAL CHECK として残す。

## カラー冊子の入稿仕上げ（[由来=失敗・確定 2026-11] v0.1外の作業を手で行う）
npm の preflight を通さずに組んだ冊子（Chromium/Vivliostyle のRGB・フォント入りPDF）を印刷所に出すとき。手順の詳細と表示項目は `scripts/color-print-finish.py` の冒頭に書いてある。
1. 本文ページだけを抜き（`pdfseparate`→`pdfunite`）、`python3 .claude/skills/publication-preflight/scripts/color-print-finish.py 本文.pdf 入稿.pdf --cover 表紙.pdf --bleed 3`（gs が無ければ `apt-get install -y ghostscript`）。
2. 表示を確認: ページ数＝注文ページ数／全ページ同寸／フォント0／最小ppi≥300／インキ総量（上限は印刷会社の値）。
3. 追加確認: 全ページの縮小一覧を目視／仕上がり線から3mm以内の文字／QRコードは変換後PDFを300dpiでラスタライズして再デコード。報告ではPASS項目と未確認（掲載同意など）を分ける。
- 失敗例: 濃い色の文字はCMYK化で4色ベタ（総量280%超）になり、小さい文字がにじむ → K100化し、`tiff32nc` で文字部が (0,0,0,100) か数える。
- 受領した表紙は `pdfinfo -box`・`pdffonts`・色演算子を確認してから連結（TrimBoxは連結後にまとめて設定）。表紙に文字を足すならグリフをパス化して重ね、差し替え版に同じ文字が無いか確認する。
- 写真の朱・赤系は画面よりくすむと伝える。ソースを直したらスクリプトからやり直し、最終版を「これを入稿」と明示する。
