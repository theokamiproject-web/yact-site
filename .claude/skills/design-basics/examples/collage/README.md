# 切片コラージュの練習（架空公演「俊寛」）
素材：Wikimedia Commons のパブリックドメインの能の写真4枚（「俊寛」野口兼資、「定家」「清経」桜間弓川、「能」）。`examples/photo/README.md` と同じ出典。
公演名・団体名・人名・会場はすべて架空。

- `v1_vs_final.jpg` … 1枚目（左）と最終版（右）。1枚目は黒い題名が暗い写真に沈み、白いクレジットが明るい切片に重なり、題字が細い
- `poster_final.jpg` … 最終版（1080×1528、粒子あり）。color.cjs page で基準未満0件
- `collage_seeds.jpg` … collage.py --sheet 6 の一覧（seed 4〜9）。seed 6 を採用
- `title_seeds.jpg` … scratch_title.py --sheet 4 の一覧（Zen Kurenaido）。seed 2 を採用
- `src/poster.html` … 組み版（冒頭に版面表）。`src/photo_v2.jpg`（切片コラージュ）と `src/title_w.png`（題字）を読む

再現：
```
python3 scripts/collage.py Shunkan.jpg --size 936x1130 --center 0.45,0.5 --zoom 0.92 --mean 0.5 \
  --subject 0.05,0.12,0.95,0.97 --keep 0.30,0.23,0.46,0.39 --keep 0.54,0.10,0.99,0.22 --keep 0.62,0.62,0.99,0.74 \
  --focus 0.30,0.29,0.40,0.34 --focus 0.48,0.45,0.57,0.50 --extra Teika.jpg Kiyotsune.jpg Noh5.jpg \
  --unit 12 --tiles 22 --seed 6 --out photo_v2.png
python3 scripts/scratch_title.py "俊寛" --font ZenKurenaido.ttf --em 300 --seed 2 --jitter 1.3 --weight 0.03 --out title_w.png
（poster.html を 1080×1528 で撮って）python3 scripts/collage.py grain poster_raw.png poster.png --sigma 9
```
