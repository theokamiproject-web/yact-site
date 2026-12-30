# 写真の練習（Wikimedia Commons のパブリックドメイン写真）
- 「俊寛」野口兼資 https://commons.wikimedia.org/wiki/File:Shunkan_NOGUCHI_Kanesuke.jpg
- 「能」 https://commons.wikimedia.org/wiki/File:Noh5.jpg

| 画像 | 内容 |
|---|---|
| `crop_shunkan.jpg` | 右を向く人物。顔を左1/3（右に空き）、目を上1/3に。4:5・16:9・1:1・9:16の4比率とも三分割に置けた |
| `crop_noh_zoom.jpg` | 正面・全身。枠いっぱいでは目が0.42で上1/3に来ない → `--zoom 0.85 --keep`（足元を残す）で0.33に |
| `photo_text_duo.jpg` | 暗い所の文字（比15.4、幕なし）／明るい紙の上の文字（比1.12 → 黒幕0.52が必要）／2色化2種 |

解像度：A4全面には「俊寛」181dpi・「能」88dpiで不足 → はがき大以下で使う。
