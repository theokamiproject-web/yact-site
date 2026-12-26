# 告知動画の見本（架空公演『花道』、20.4秒、1080×1920）
作業用の空フォルダで（要 shapely・numpy・playwright・ffmpeg）。書き出し約15秒。
```
E=…/examples/reel; python3 $E/parts.py && python3 $E/mk.py && node $E/cap.cjs   # f/ に静止画612枚
ffmpeg -framerate 30 -i f/%04d.jpg -i a.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -shortest out.mp4
python3 …/scripts/reel_check.py out.mp4 $E/t.csv
```
`node cap.cjs 1.2 5 9.2 18` で、その秒の静止画だけ出せる（先にこれで構図を見る）。
