#!/usr/bin/env python3
"""紙・インクの質感を作る（演劇ポスターの「かすれ」「コピー機」「網点」「古い紙」）。

  python3 texture.py distress 文字.png out.png [--amount 1] [--seed 1]
      透過PNG（文字・図形の層）のインクを、かすれ・欠け・点状の抜けで傷める。字の芯は残す
  python3 texture.py paper 幅x高さ out.png [--tone #efede6] [--dirt 1] [--edge 1] [--seed 1]
      汚れた紙（ムラ・しみ・暗い縁・ほこり）。最下層に敷く
  python3 texture.py copy 写真.jpg out.png [--level 0.45] [--color #111111] [--noise 1] [--seed 1]
      コピー機で刷ったような白黒2値（インクだけ透過PNG）。--color で赤刷りなど
  python3 texture.py halftone 写真.jpg out.png [--cell 10] [--angle 45] [--color #111111]
  python3 texture.py line 写真.jpg out.png [--detail 1] [--fill 0] [--color #111111]
      写真をペン画風の線にする（XDoG）。--fill 0.3 で暗い所を少しべたで残す。イラストを頼めないときの代わり
      網点（インクだけ透過PNG）。cell は網点の間隔px。表示で 4px 未満になると灰色に見える

道具の判断基準（references/poster-methods.md）
  distress の amount：0.6＝角が少し欠ける／1＝かすれが見える／1.6＝字の一部が消える（題名には1.2まで）
  copy の level：インクの面積の割合。0.35＝白っぽく飛ぶ／0.45＝標準／0.6＝黒くつぶれる。顔が黒くつぶれたら下げる
"""
import argparse, math
import numpy as np
from PIL import Image, ImageFilter, ImageOps

def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def noise(w, h, cell, rng):
    """値ノイズ（cell px の粗さ）。0〜1"""
    gw, gh = max(2, w // cell + 2), max(2, h // cell + 2)
    g = Image.fromarray((rng.random((gh, gw)) * 255).astype('uint8'))
    return np.asarray(g.resize((w, h), Image.BICUBIC), dtype=float) / 255

def fbm(w, h, base, rng, octaves=4):
    out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octaves):
        out += noise(w, h, max(2, int(base / 2 ** o)), rng) * amp; tot += amp; amp *= 0.5
    return out / tot

def blobs(w, h, cell, rate, rng):
    """丸い点（cell px 程度）を面積 rate で散らす。0/1"""
    n = noise(w, h, max(2, cell), rng)
    n = np.asarray(Image.fromarray((n * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(cell / 3)), dtype=float) / 255
    return n > np.quantile(n, 1 - rate)

def distress(a):
    rng = np.random.default_rng(a.seed)
    im = Image.open(a.src).convert('RGBA'); w, h = im.size
    A = im.getchannel('A')
    al = np.asarray(A, dtype=float) / 255
    k = a.amount
    ys, xs = np.nonzero(al > 0.5)
    em = max(20, (ys.max() - ys.min()) if len(ys) else h)     # 字の高さの目安
    r = max(1, int(em / 120))
    core = np.asarray(A.filter(ImageFilter.MinFilter(2 * r + 1)).filter(ImageFilter.MinFilter(2 * r + 1)), dtype=float) / 255
    big = fbm(w, h, int(em / 2.5), rng, 3)
    grain = fbm(w, h, max(2, int(em / 60)), rng, 2)
    scrape = (big < 0.18 + 0.14 * k) & (grain < 0.55)            # インクの乗らないかすれ
    edge = (core < 0.5) & (grain < 0.22 + 0.16 * k)             # 縁の欠け（芯は残す）
    holes = blobs(w, h, max(2, int(em / 40)), 0.02 * k, rng)    # 丸い抜け
    keep = ~(scrape | edge | holes)
    new = al * keep
    fly = blobs(w, h, max(2, int(em / 90)), 0.003 * k, rng) & (al < 0.1)
    near = np.asarray(A.filter(ImageFilter.MaxFilter(2 * r * 4 + 1)), dtype=float) > 0
    new = np.maximum(new, (fly & near) * 1.0)                    # 字の近くのインクの飛び
    m = Image.fromarray((new * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6))
    out = np.asarray(im).copy(); out[..., 3] = np.asarray(m)
    Image.fromarray(out).save(a.out); print('→', a.out)

def paper(a):
    rng = np.random.default_rng(a.seed)
    w, h = map(int, a.size.split('x'))
    base = np.array(hexrgb(a.tone), dtype=float)
    m = fbm(w, h, max(40, w // 5), rng)                            # ムラ
    stain = np.clip((fbm(w, h, max(30, w // 7), rng) - 0.64) * 3, 0, 1) * a.dirt
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / (min(w, h) * 0.05)
    ragged = fbm(w, h, max(6, w // 80), rng, 3)
    edge = np.clip(1.2 - d - ragged * 0.9, 0, 1) * a.edge          # 縁の汚れ（幅は短辺の約5%）
    dust = blobs(w, h, max(2, w // 500), 0.0015 * a.dirt, rng)
    shade = (m - 0.5) * 0.08 - stain * 0.10 - edge * 0.55 - dust * 0.45
    img = np.clip(base[None, None, :] * (1 + shade[..., None]), 0, 255).astype('uint8')
    Image.fromarray(img).save(a.out); print('→', a.out)

def ink_png(mask, color, out):
    h, w = mask.shape
    rgba = np.zeros((h, w, 4), 'uint8'); rgba[..., :3] = hexrgb(color); rgba[..., 3] = (mask * 255).astype('uint8')
    Image.fromarray(rgba).save(out); print('→', out)

def copy(a):
    rng = np.random.default_rng(a.seed)
    g = ImageOps.autocontrast(Image.open(a.src).convert('L'), cutoff=1)
    w, h = g.size
    v = np.asarray(g.filter(ImageFilter.GaussianBlur(max(1, w / 900))), dtype=float) / 255
    n = (fbm(w, h, max(3, w // 150), rng, 2) - 0.5) * 0.10 * a.noise
    vn = v + n
    ink = vn < np.quantile(vn, a.level)                  # level＝インクの面積の割合
    toner = blobs(w, h, max(2, w // 400), 0.002 * a.noise, rng)   # トナーの飛び
    mask = (ink | toner).astype(float)
    mask = np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.5)), dtype=float) / 255
    ink_png(mask, a.color, a.out)

def halftone(a):
    g = Image.open(a.src).convert('L'); w, h = g.size
    v = 1 - np.asarray(g, dtype=float) / 255                  # インクの量
    c = a.cell; th = math.radians(a.angle)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    u = xx * math.cos(th) + yy * math.sin(th); t = -xx * math.sin(th) + yy * math.cos(th)
    du = (u / c) % 1 - 0.5; dt = (t / c) % 1 - 0.5
    dist = np.sqrt(du * du + dt * dt)                          # 網点の中心からの距離（0〜0.71）
    blur = np.asarray(g.filter(ImageFilter.BoxBlur(c / 2)), dtype=float) / 255
    r = np.sqrt(np.clip(1 - blur, 0, 1) / math.pi)             # 面積比 → 半径
    mask = np.clip((r - dist) * c, 0, 1)
    ink_png(mask, a.color, a.out)

def line(a):
    g = ImageOps.autocontrast(Image.open(a.src).convert('L'), cutoff=1)
    w, h = g.size
    k = max(3, int(w / 250) | 1)
    g = g.filter(ImageFilter.MedianFilter(k)).filter(ImageFilter.MedianFilter(k))   # 古い写真の粒子を消す
    s = max(0.8, w / 500) / a.detail                  # 線の細かさ（大きいほど太く粗い）
    g1 = np.asarray(g.filter(ImageFilter.GaussianBlur(s)), dtype=float) / 255
    g2 = np.asarray(g.filter(ImageFilter.GaussianBlur(s * 1.6)), dtype=float) / 255
    d = g1 - g2
    ink = np.clip(-d / 0.035, 0, 1) ** 1.5 * (d < -0.008)      # 暗い側の輪郭だけ線に
    if a.fill > 0:                                       # 暗い所をべたで
        ink = np.maximum(ink, (g1 < np.quantile(g1, a.fill)) * 1.0)
    m = Image.fromarray((np.clip(ink * 1.6, 0, 1) * 255).astype('uint8'))
    m = m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))   # 小さな点を消す
    m = m.filter(ImageFilter.GaussianBlur(0.6))
    ink_png(np.asarray(m, dtype=float) / 255, a.color, a.out)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest='cmd', required=True)
    p = sp.add_parser('distress'); p.add_argument('src'); p.add_argument('out'); p.add_argument('--amount', type=float, default=1); p.add_argument('--seed', type=int, default=1); p.set_defaults(f=distress)
    p = sp.add_parser('paper'); p.add_argument('size'); p.add_argument('out'); p.add_argument('--tone', default='#efede6'); p.add_argument('--dirt', type=float, default=1); p.add_argument('--edge', type=float, default=1); p.add_argument('--seed', type=int, default=1); p.set_defaults(f=paper)
    p = sp.add_parser('copy'); p.add_argument('src'); p.add_argument('out'); p.add_argument('--level', type=float, default=0.45); p.add_argument('--color', default='#111111'); p.add_argument('--noise', type=float, default=1); p.add_argument('--seed', type=int, default=1); p.set_defaults(f=copy)
    p = sp.add_parser('halftone'); p.add_argument('src'); p.add_argument('out'); p.add_argument('--cell', type=float, default=10); p.add_argument('--angle', type=float, default=45); p.add_argument('--color', default='#111111'); p.set_defaults(f=halftone)
    p = sp.add_parser('line'); p.add_argument('src'); p.add_argument('out'); p.add_argument('--detail', type=float, default=1); p.add_argument('--fill', type=float, default=0); p.add_argument('--color', default='#111111'); p.set_defaults(f=line)
    a = ap.parse_args(); a.f(a)

if __name__ == '__main__':
    main()
