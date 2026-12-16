#!/bin/bash
# 会計書類の写しを1件1ページ（A4縦・200dpi）にする
# usage: build_page.sh 出力.png "会計書類番号　12" 上の画像（請求書） [下の画像（振込明細）]
# 全ページを1つのPDFに: convert $(ls pages/*.png | sort) -density 200 -units PixelsPerInch -compress jpeg -quality 80 写し.pdf
set -e
out=$1; label=$2; top=$3; bot=$4
FONT=$(fc-list :lang=ja file | head -1 | cut -d: -f1)
tmp=$(mktemp --suffix=.png)
convert "$top" -fuzz 8% -trim +repage "$tmp"
if [ -n "$bot" ]; then
  convert -size 1654x2339 xc:white \
    \( "$tmp" -resize 1534x1330 \) -gravity North -geometry +0+170 -composite \
    \( "$bot" -resize 1534x700 \) -gravity North -geometry +0+1560 -composite \
    -gravity NorthEast -font "$FONT" -pointsize 44 -fill black -annotate +80+50 "$label" \
    -stroke black -strokewidth 3 -fill none -draw "rectangle 1000,35 1600,120" "$out"
else
  convert -size 1654x2339 xc:white \
    \( "$tmp" -resize 1534x2080 \) -gravity North -geometry +0+170 -composite \
    -gravity NorthEast -font "$FONT" -pointsize 44 -fill black -annotate +80+50 "$label" \
    -stroke black -strokewidth 3 -fill none -draw "rectangle 1000,35 1600,120" "$out"
fi
rm -f "$tmp"
