# LPに求められるもの（目的・観客・共有・検索・計測）

調査日 2026-12-08。【推測】は経験則・換算。各行の出典を参照。

## 1. 結論：公演LPの主目的は「時期で変わる」
| 時期 | 主目的 | 1画面目に置くもの | 予約導線 | 国内の例（HTMLの並び順で確認） |
|---|---|---|---|---|
| 発売前 | 認知 | キービジュアル・題名・日程1行・「発売日」 | なし／発売日の告知 | 『野田秀樹のから騒ぎ』KV・題名・告知のみ https://www.tohostage.com/karasawagi/ ／ 源氏物語展 KV直下にカウントダウン https://genjiten.jp |
| 発売中 | 予約（行動） | KV直下に予約ボタン・日程・料金 | 1画面目＋日程の直後＋固定ボタン | 『THE BEE』KV直後にチケットと当日券・リセール https://www.nodamap.com/thebee2026/ ／ 『髑髏城の七人』KV直下に発売バナー、4会場の日程・料金・窓口 https://www.vi-shinkansen.co.jp/dokuro2026/ |
| 公演中 | 予約＋理解 | 当日券・残席・上演時間・アクセス | 当日券を最上部へ | 【推測】 |
| 終演後 | 記録・ファン化 | 舞台写真・クレジット・配信/通販 | 外す（配信・通販に差し替え） | 劇団☆新感線 公演一覧 https://www.vi-shinkansen.co.jp/stage ／ NODA・MAP https://www.nodamap.com/site/play |
→ **1画面目の行動の呼びかけ（CTA）を、HTMLの1か所で差し替えられる作りにしておく**【推測】。

## 2. 目的別に優先される要素
| 要素 | 認知 | 予約 | 理解 | ファン化 | 記録 |
|---|---|---|---|---|---|
| ファーストビュー | KV・題名 | CTA＋日程・料金 | 1行の作品紹介 | キャストの顔 | 舞台写真 |
| 行動の呼びかけ（CTA） | 発売日・SNSフォロー | 予約（同じ文言を3か所） | 「あらすじを読む」 | SNS・メルマガ | 配信・通販 |
| 信頼の材料 | 主催・劇団の実績 | 料金の明示・窓口・後援 | 原作・作家 | 稽古場・言葉 | クレジット |
| 情報の順番 | 絵→題→日程 | 日程→料金→予約→詳細 | あらすじ→作家→出演 | 人→言葉→日程 | 写真→記録 |
| OGP画像 | 最重要 | 日付入り | — | 人物 | 写真 |
| 計測 | 表示数・SNS流入 | 予約クリック | 読了（スクロール） | SNS遷移 | — |
根拠：
- 閲覧時間の57%がファーストビュー、17%が2画面目（NN/g 2018）https://www.nngroup.com/articles/scrolling-and-attention/
- LPは1施策1CTA、CTAは行動の言葉でファーストビューに https://unbounce.com/landing-page-articles/what-is-a-landing-page/
- 見出し・段落は最初の2語で要点（F型の読み方）https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/
- 社会的証明は迷う地点に置き、小さい数字は逆効果 https://www.nngroup.com/articles/social-proof-ux/
- 主ボタンは専用スタイル・位置一定・具体的な文言 https://baymard.com/blog/button-design

## 3. 観客ごとに「最初に知りたい3つ」【推測（ヒアリングで確認する）】
| 観客 | 1 | 2 | 3 | デザインへの効き方 |
|---|---|---|---|---|
| 初めての人 | どんな話・どんな雰囲気か | 日時・場所・料金 | 初めてでも大丈夫か（上演時間・服装・当日の流れ） | 1行の紹介、FAQ「初めての方へ」 |
| 高齢の人 | 日時・場所（大きく） | 予約の仕方（電話も） | 会場への行き方・座席 | 文字17px〜・ボタン44px〜・電話番号をタップで発信・ピンチ拡大を禁止しない |
| 演劇ファン | 作・演出・出演 | 作品の企み（原作・新作か） | 日程と残席 | クレジットを早めに、STORYは短く深く |
| 関係者（助成・後援・劇場） | 主催者と事業の位置づけ | 助成・後援の表記が正しいか | 問い合わせ先 | 助成ロゴの枠、正式名称、フッター |
| 報道 | 何が新しいか（話題性） | 写真・素材の入手先 | 取材の問い合わせ先 | プレス素材のリンク、連絡先 |

## 4. SNSで共有されたときの見え方（OGP）
- 必須タグ：og:title / og:type / og:image / og:url https://ogp.me/
- 画像：1200×630（1.91:1、最小600×315、8MB以下）https://developers.facebook.com/docs/sharing/webmasters/images/
- X：twitter:card=summary_large_image（2:1）。公式ページは確認できず要再確認 https://developer.x.com/en/docs/x-for-websites/cards/overview/summary-card-with-large-image
- LINEは og:title / og:description / og:image の3つ https://developers.line.biz/ja/faq/tags/line-app/
→ 画像は1200×630、題名と日付は中央寄せ（2:1に切られても欠けない）【推測】。

## 5. 検索での見え方
- title・meta descriptionに文字数の上限はない（端末幅で切られる）。ページ固有の簡潔な文に https://developers.google.com/search/docs/appearance/title-link ／ https://developers.google.com/search/docs/appearance/snippet
- イベントの構造化データ（Googleのイベント表示）https://developers.google.com/search/docs/appearance/structured-data/event
  - 必須：name / startDate / location（name・address）
  - 推奨：description / endDate / eventStatus / image（幅1920推奨・最小720、16:9・4:3・1:1）/ offers（price・priceCurrency・availability・validFrom・url）/ organizer / performer
  - 中止・延期は eventStatus を変える（startDate は消さない）
- @type は TheaterEvent（https://schema.org/TheaterEvent）。公演回ごとに並べ、offers.url に予約先【推測】。

## 6. 計測（静的サイトの最小構成）
- GA4の拡張計測を有効にすると、外部リンクのクリック（outbound）と90%スクロールが自動で取れる https://support.google.com/analytics/answer/9216061?hl=ja
- 予約ボタンを区別したいときだけ `gtag('event','ticket_click',{city:'tokyo'})` を1つ追加 https://developers.google.com/analytics/devguides/collection/ga4/events
- UTMは source / medium / campaign を必ず。チラシQR・X・メールで分ける https://support.google.com/analytics/answer/10917952?hl=ja
- 計測の説明をフッターに（外部送信規律は宣伝サイトには適用外だが、書き方は参考になる）https://www.soumu.go.jp/main_sosiki/joho_tsusin/d_syohi/gaibusoushin_kiritsu.html

## 7. 高齢の人・初めての人
- 高齢者は小さい文字・薄い色・小さいボタンで押し損じる（NN/g、5か国123人）https://www.nngroup.com/articles/usability-for-senior-citizens/
- 押せる要素は角丸の矩形＋枠、リンクは本文と区別できる色で統一 https://www.nngroup.com/articles/clickable-elements/
- タップ領域：WCAG 2.2 AA は24×24px以上、重要な操作は44×44 https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- 日本：デジタル庁「ウェブアクセシビリティ導入ガイドブック」（JIS X 8341-3:2016準拠）https://www.digital.go.jp/resources/introduction-to-web-accessibility-guidebook
→ 予約ボタンは高さ44px以上・全幅・「〇〇で予約する（外部サイトへ）」。
