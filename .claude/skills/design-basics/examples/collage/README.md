# 切片コラージュの練習（架空公演「俊寛」）
素材：Wikimedia Commons のパブリックドメインの能の写真4枚（「俊寛」野口兼資、「定家」「清経」桜間弓川、「能」）。`examples/photo/README.md` と同じ出典。
公演名・団体名・人名・会場はすべて架空。

- `poster_original.jpg` … 最終版（1080×1528、粒子あり）。参考から技法だけを使い、構図・色を変えた（設計の表で10項目中8つを変更、references/originality.md）。color.cjs page で基準未満0件・要目視0件
  - 写真の列を右に置いて上と右へ裁ち落とし、左の列に縦組みの手描き風題字（墨）。枠なし・紙の地・差し色は群青1か所
- 1回目（参考と同じ構図で組んだ失敗作）は、参考の構図を写しているため画像を置かない。記録は originality.md の表だけ
- `collage_seeds.jpg` … collage.py --sheet 6 の一覧（seed 1〜6）。seed 5 を採用（顔の半分が残り、切片が塊になる）
- `title_seeds.jpg` … scratch_title.py --sheet 4 の一覧（Yuji Boku、墨、縦組）。seed 2 を採用
- `src/poster.html` … 組み版（冒頭に版面表）。`src/col.jpg`（切片コラージュ）と `src/title.png`（題字）を読む。Anton.ttf を同じフォルダに置く

再現：
```
python3 scripts/collage.py Shunkan.jpg --size 684x1188 --center 0.42,0.5 --zoom 0.8 --mean 0.5 \
  --subject 0.0,0.1,1.0,1.0 --keep 0.0,0.86,1.0,1.0 --focus 0.30,0.29,0.40,0.34 \
  --extra Teika.jpg Kiyotsune.jpg Noh5.jpg --unit 9 --tiles 20 --seed 5 --out col.png
python3 scripts/scratch_title.py "俊寛" --font YujiBoku.ttf --em 280 --vertical --weight 0.03 --jitter 1.2 \
  --tails 2 --shear 0 --color "#141414" --seed 2 --out title.png
（poster.html を 1080×1528 で撮って）python3 scripts/collage.py grain poster_raw.png poster.png --sigma 9
```
