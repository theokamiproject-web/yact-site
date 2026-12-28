#!/usr/bin/env python3
"""紙に描いた線（スマホ写真・スキャン）をベクター（SVG）にする。根拠は references/logo-making.md「手描きを取り込む」

  python3 scan_trace.py 写真.jpg out.svg [--blur 0.03] [--thresh auto|0.5] [--turd 20] [--alpha 1.0] [--opt 0.2] [--check 確認.jpg]

  1. 明るさのむら（影・照明の傾き）を除く：写真を大きくぼかした「紙だけの像」で割る
  2. 白黒にする：大津の方法で境目を自動で決める（--thresh で手動）
  3. potrace でなぞる：--turd 小さいごみを消す面積(px) / --alpha 角の丸め(0=角ばる〜1.33) / --opt 曲線をまとめる許容差
  4. 塗りを #1d1d1b にし、外接枠に合わせて viewBox を切り詰める（logo_test.cjs がそのまま使える）
必要なもの：Pillow, numpy, potrace（apt install potrace）
"""
import argparse, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('img'); ap.add_argument('out')
ap.add_argument('--blur', type=float, default=0.03, help='紙の像を作るぼかし（画像の長辺に対する割合）')
ap.add_argument('--thresh', default='auto')
ap.add_argument('--turd', type=int, default=20); ap.add_argument('--alpha', type=float, default=1.0); ap.add_argument('--opt', type=float, default=0.2)
ap.add_argument('--max', type=int, default=2000, help='処理する長辺の画素（大きすぎる写真は縮める）')
ap.add_argument('--check')
a = ap.parse_args()

im = Image.open(a.img).convert('L')
if max(im.size) > a.max: im.thumbnail((a.max, a.max), Image.LANCZOS)
g = np.asarray(im, dtype=float) / 255
# 1. 照明のむらを除く。線より十分大きいぼかし＋最大値フィルタで「紙だけ」を推定
r = max(3, int(max(im.size) * a.blur))
paper = im.filter(ImageFilter.MaxFilter(min(31, (r // 2) * 2 + 1))).filter(ImageFilter.GaussianBlur(r))
p = np.asarray(paper, dtype=float) / 255
flat = np.clip(g / np.maximum(p, 1e-3), 0, 1)
# 2. 白黒（大津）
if a.thresh == 'auto':
    hist, _ = np.histogram(flat, bins=256, range=(0, 1)); w = hist / hist.sum(); mu = np.cumsum(w * np.arange(256)); om = np.cumsum(w)
    sb = (mu[-1] * om - mu) ** 2 / (om * (1 - om) + 1e-12); t = np.argmax(sb) / 255
else: t = float(a.thresh)
ink = flat < t
print(f'紙の明るさ（推定）{p.min():.2f}〜{p.max():.2f}（差が大きいほど照明のむらがあった）／白黒の境目 {t:.2f}／インクの割合 {ink.mean()*100:.1f}%')
if ink.mean() > 0.4: print('※ インクが4割を超える：影を線と誤認している。--blur を大きく、または --thresh を下げる')
with tempfile.TemporaryDirectory() as td:
    bmp = os.path.join(td, 'in.bmp')
    Image.fromarray(np.where(ink, 0, 255).astype('uint8')).convert('1').save(bmp)
    raw = os.path.join(td, 'o.svg')
    subprocess.run(['potrace', bmp, '-s', '-o', raw, '-t', str(a.turd), '-a', str(a.alpha), '-O', str(a.opt), '--flat'], check=True)
    svg = open(raw).read()
# 3. 塗りの色と viewBox
ys, xs = np.where(ink)
if len(xs) == 0: sys.exit('線が見つからない')
pad = int(max(im.size) * 0.01)
x0, y0, x1, y1 = max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad), min(im.height, ys.max() + pad)
# potrace の出力は pt 単位で、画素と1:1（72dpi）。transform はそのまま残し、viewBox だけ切る
svg = re.sub(r'width="[^"]+" height="[^"]+" viewBox="[^"]+"', f'width="{x1-x0}" height="{y1-y0}" viewBox="{x0} {y0} {x1-x0} {y1-y0}"', svg)
svg = svg.replace('fill="#000000"', 'fill="#1d1d1b"')
open(a.out, 'w').write(svg)
print(f'→ {a.out}（path {len(re.findall(r"<path", svg))}個）')
if a.check:
    w = 360; h = int(im.height * w / im.width)
    panes = [im.resize((w, h)), Image.fromarray((flat * 255).astype('uint8')).resize((w, h)), Image.fromarray(np.where(ink, 0, 255).astype('uint8')).resize((w, h))]
    out = Image.new('L', (w * 3 + 20, h), 255)
    for i, pn in enumerate(panes): out.paste(pn, (i * (w + 10), 0))
    out.save(a.check); print('→', a.check, '（左から：元／むらを除いた像／白黒）')
