#!/usr/bin/env python3
"""手描き風の題字（白い筆線＋中の引っかき線＋長い払い）を透過PNGで作る。

  python3 scratch_title.py "俊寛" --font YujiBoku.ttf --em 520 --out title.png [--vertical] [--seed 3]
      [--shear -0.18] [--jitter 1] [--scratch 1] [--tails 3] [--color #ffffff] [--sheet 4]

本物の手描き（紙に筆・ペンで書いてスキャン → scan_trace.py）が一番よい。これは手描きが用意できないときの代わり。
  --jitter  1字ずつの傾き・大きさ・位置のばらつき（0＝書体のまま、1＝既定、2＝崩す）
  --scratch 線の中の引っかき線の量（0で無し）
  --tails   長い払いの本数（字の外へ伸びる細い線）
  --shear   全体の傾き（負で右上がり）
  --weight  線を太らせる量（字の大きさに対する割合。細い書体なら0.02〜0.04）
  文字の中の「/」で改行（縦組なら次の列）
"""
import argparse, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import numpy as np


def render(a, seed):
    rnd = random.Random(seed)
    font = ImageFont.truetype(a.font, a.em)
    lines = a.text.split('/')
    cells = []
    for li, line in enumerate(lines):
        for ci, ch in enumerate(line):
            cells.append((li, ci, ch))
    n_l = len(lines); n_c = max(len(l) for l in lines)
    E = a.em
    W = int(E * (n_l if a.vertical else n_c) * 1.25 + E * 2); H = int(E * (n_c if a.vertical else n_l) * 1.25 + E * 2)
    m = Image.new('L', (W, H), 0)
    for li, ci, ch in cells:
        g = Image.new('L', (int(E * 1.6), int(E * 1.6)), 0)
        ImageDraw.Draw(g).text((E * 0.8, E * 0.8), ch, font=font, fill=255, anchor='mm')
        j = a.jitter
        sc = 1 + rnd.uniform(-0.12, 0.18) * j
        g = g.resize((int(g.width * sc * rnd.uniform(0.92, 1.08) ** j), int(g.height * sc)), Image.LANCZOS)
        g = g.rotate(rnd.uniform(-7, 7) * j, resample=Image.BICUBIC, expand=True)
        if a.vertical:
            cx = W - E * (1 + li * 1.15); cy = E * (1 + ci * 1.05)
        else:
            cx = E * (1 + ci * 1.05); cy = E * (1 + li * 1.15)
        cx += rnd.uniform(-0.08, 0.08) * E * j; cy += rnd.uniform(-0.08, 0.08) * E * j
        m.paste(255, (int(cx - g.width / 2), int(cy - g.height / 2)), g)
    # 全体の傾き
    m = m.transform(m.size, Image.AFFINE, (1, a.shear, -a.shear * H / 2, 0, 1, 0), resample=Image.BICUBIC)
    # 縁を荒らす：ぼかし＋ノイズ＋しきい値
    rng = np.random.default_rng(seed)
    arr = np.asarray(m.filter(ImageFilter.GaussianBlur(E * 0.006 + 1))).astype(float) / 255
    nz = Image.fromarray((rng.random((H // 3 + 1, W // 3 + 1)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)
    arr = arr + (np.asarray(nz).astype(float) / 255 - 0.5) * 0.28
    mask = Image.fromarray(((arr > 0.5) * 255).astype('uint8'))
    if a.weight > 0:  # 線を太らせる（MaxFilter は奇数の大きさ）
        k = max(3, int(E * a.weight) // 2 * 2 + 1); mask = mask.filter(ImageFilter.MaxFilter(k))
    bbox = mask.getbbox()
    # 長い払い：字の端から外へ伸びる、先の細る線
    d = ImageDraw.Draw(mask)
    ys, xs = np.nonzero(np.asarray(mask)[::4, ::4]); ys *= 4; xs *= 4
    for _ in range(a.tails):
        if not len(xs): break
        i = rnd.randrange(len(xs)); x0, y0 = xs[i], ys[i]
        ang = math.radians(rnd.choice([rnd.uniform(-35, -10), rnd.uniform(160, 190), rnd.uniform(60, 80)]))
        L = E * rnd.uniform(0.7, 1.6); w0 = E * rnd.uniform(0.012, 0.026)  # 払いは細く速く（太いと鎌に見える）
        pts = []
        for k in range(21):
            t = k / 20; bend = math.sin(t * math.pi) * 0.12 * L
            px = x0 + math.cos(ang) * L * t - math.sin(ang) * bend; py = y0 + math.sin(ang) * L * t + math.cos(ang) * bend
            pts.append((px, py, w0 * (1 - t) ** 1.3 + 0.6))
        left = [(px - math.sin(ang) * w, py + math.cos(ang) * w) for px, py, w in pts]
        right = [(px + math.sin(ang) * w, py - math.cos(ang) * w) for px, py, w in pts]
        d.polygon(left + right[::-1], fill=255)
    # 引っかき線：線の中を細く抜く
    if a.scratch:
        cut = Image.new('L', (W, H), 0); dc = ImageDraw.Draw(cut)
        x0b, y0b, x1b, y1b = mask.getbbox()
        n = int(60 * a.scratch * (x1b - x0b) * (y1b - y0b) / (E * E * 2))
        for _ in range(n):
            ang = math.radians(rnd.choice([rnd.gauss(-62, 8), rnd.gauss(-62, 8), rnd.gauss(25, 10)]))
            L = E * rnd.uniform(0.15, 0.7); cx = rnd.uniform(x0b, x1b); cy = rnd.uniform(y0b, y1b)
            dx, dy = math.cos(ang) * L / 2, math.sin(ang) * L / 2
            dc.line((cx - dx, cy - dy, cx + dx, cy + dy), fill=255, width=max(1, int(E * rnd.uniform(0.005, 0.012))))
        mask = ImageChops.subtract(mask, cut)
    mask = mask.crop(mask.getbbox())
    col = tuple(int(a.color.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
    out = Image.new('RGBA', mask.size, col + (0,)); out.putalpha(mask)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('text'); ap.add_argument('--font', required=True); ap.add_argument('--em', type=int, default=480)
    ap.add_argument('--vertical', action='store_true'); ap.add_argument('--seed', type=int, default=1)
    ap.add_argument('--shear', type=float, default=-0.18); ap.add_argument('--jitter', type=float, default=1)
    ap.add_argument('--scratch', type=float, default=1); ap.add_argument('--tails', type=int, default=3)
    ap.add_argument('--weight', type=float, default=0, help='線を太らせる量（字の大きさに対する割合。0.02で一回り太い）')
    ap.add_argument('--color', default='#ffffff'); ap.add_argument('--out', default='title.png'); ap.add_argument('--sheet', type=int, default=0)
    a = ap.parse_args()
    if a.sheet:
        ims = [render(a, s) for s in range(a.seed, a.seed + a.sheet)]
        for i in ims: i.thumbnail((420, 420))
        W = sum(i.width for i in ims) + 20 * len(ims); H = max(i.height for i in ims) + 30
        sh = Image.new('RGB', (W, H), (90, 90, 90)); x = 0; dr = ImageDraw.Draw(sh)
        for s, i in zip(range(a.seed, a.seed + a.sheet), ims):
            sh.paste(i, (x, 30), i); dr.text((x + 4, 6), f'seed {s}', fill=(255, 255, 255)); x += i.width + 20
        p = a.out.rsplit('.', 1)[0] + '_sheet.png'; sh.save(p); print('一覧 →', p)
    im = render(a, a.seed); im.save(a.out); print('→', a.out, im.size)


if __name__ == '__main__':
    main()
