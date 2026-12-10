# SNS画像（サイズ・縮小表示・隠れる範囲）

## 出典（公式は少ない。数値は年1回見直す）
| 内容 | 出典 |
|---|---|
| Instagramフィードは1080×1350（4:5）が標準。2025年初めにプロフィールの一覧が1:1から3:4に変わり、中央を3:4で切って表示 | [Buffer](https://buffer.com/resources/instagram-grid/)／[Oktopost](https://www.oktopost.com/blog/instagram-grid-size-guide/)／[Metricool](https://metricool.com/instagram-image-size/) |
| ストーリーズ・リールは1080×1920。ストーリーズは上約250px・下250〜340pxをUIが覆う。リールは下320〜420px、右に約130pxのボタン列 | [Lilach Bullock](https://www.lilachbullock.com/best-instagram-story-size-and-safe-zone/)／[Hopper HQ](https://www.hopperhq.com/blog/instagram-reel-size/)／[Predis](https://predis.ai/resources/instagram-reel-safe-zone/) |
| X：公式はアップロードの比率1:3〜3:1だけ。タイムラインは16:9（1200×675）が切られにくいとする解説が多い | [X API Media best practices](https://docs.x.com/x-api/media/quickstart/best-practices)／[Adobe Express](https://www.adobe.com/express/discover/sizes/twitter)／[Metricool](https://metricool.com/twitter-image-size/) |
| 文字のコントラスト比 | references/color.md |

## 形式と表示の大きさ（sns_preview.cjs の設定）
| 形式 | 原寸 | 表示の幅（CSS px） | 隠れる範囲（原寸px） |
|---|---|---|---|
| ig_feed | 1080×1350 | フィード390／一覧129（3:4に切る） | なし（一覧で左右34pxずつ切れる） |
| ig_story | 1080×1920 | 390 | 上250・下340・左右60 |
| reel | 1080×1920 | 390／一覧129（3:4） | 上220・下420・左60・右130 |
| x | 1200×675 | スマホ300／PC506 | なし |

## 文字の大きさ：表示幅から逆算する
- 表示したときに **11px以上**（フィード）、一覧では**題字が9px以上**を目安にする（作業上の目安）
- 原寸で必要な大きさ ＝ 11 ÷（表示幅 ÷ 原寸幅）
  - Instagram（1080→390）：**30px以上**
  - X（1200→300）：**44px以上**。料金・予約・出演者は画像に入れず、投稿の本文へ
- A4チラシの文字の比率をそのまま縮めると、情報の文字はスマホで5〜10pxになる（練習の1回目）

## 手順
1. 形式ごとに別の原稿を作る（チラシの縮小は使わない）。載せる情報を決める：画像は「題名・日付・会場」、残りは本文
2. 写真は文字と場所を分ける。写真の端は地の色へグラデーションで溶かす（photo.py duo で写真を地と同じ色にすると継ぎ目が消える）
3. `node scripts/sns_preview.cjs 原稿.html --fmt ig_feed|ig_story|reel|x 確認.png`
   - 出るもの：小さい文字、UIで隠れる文字、一覧の3:4で切れる文字、文字どうしの重なり（題字の折り返し）
4. 確認画像で、スマホの幅・一覧の大きさを目で見る。一覧で題字が読めるか、写真の顔がUIの帯に入っていないか

## 練習で分かったこと（架空公演「灯台守の娘」、配色A＋2色化した写真）
| 形式 | 1回目（チラシの比率のまま） | 2回目（表示幅から逆算） |
|---|---|---|
| ig_feed | 題字が3:4の外で一覧で切れる、情報が8.7px | 問題なし。一覧の題字19px |
| ig_story | 題字・日付・情報が上下のUIに入る、情報10.1px | 情報を上へ詰めて問題なし |
| x | 情報5.0〜7.5px | 題名・日付・会場だけ44px以上で問題なし |
- Xは、題字の幅が枠ぎりぎりで折り返し、日付に重なった。ツールに重なりの検出を足した → `white-space:nowrap` と字の大きさで直す
- ストーリーズ用の原稿をリールに流用すると、右のボタン列と下420pxに題字と料金が入った。リールは別に組む
- 縦長の写真の上1/4は、ストーリーズでは名前とアイコンの帯の下になる。顔を上端に置かない

## 失敗の型
| 症状 | 原因 | 直し方 |
|---|---|---|
| スマホで情報が読めない | チラシを縮小した | 形式ごとに組む。原寸30px（X 44px）以上 |
| 一覧で題字が切れる | 4:5の端に題字 | 3:4の中（左右34pxを空ける） |
| ストーリーズで日付が隠れる | 上下の帯に文字 | 上250・下340を空ける |
| 情報が詰まって何も伝わらない | 全部載せた | 画像は3項目、残りは本文 |
