#!/usr/bin/env python3
"""写真を四角い切片に切って組み替える「切片コラージュ」（白黒・フォトモンタージュ系）。

  python3 collage.py base.jpg --size 1080x1528 --subject 0.2,0.25,0.85,0.95 \
      --focus 0.42,0.30,0.58,0.36 --extra b.jpg c.jpg --keep 0.35,0.28,0.5,0.45 \
      --seed 3 --tiles 26 --out col.png [--sheet 6] [--grain 10]
  python3 collage.py grain poster.png out.png [--sigma 10]   … 仕上げの粒子（枠まで全体にかける）

座標はすべて 0〜1 の割合。
  --subject  出力の中で主役（人物）が占める範囲。切片の8割強はこの中に置く
  --keep     切片で覆わない範囲。顔の片目＋口など誰か分かる部分と、文字を置く所。出力に対する割合。複数可
  --focus    拡大して階段状に並べる部分（目・手など）。元の写真に対する割合。複数可
  --center   元の写真を出力の比率に切るときの中心（既定は subject の中心に合わせない＝写真の中央）
  --zoom     元の写真をどれだけ寄るか（1＝比率いっぱい、0.8＝少し寄る）
  --extra    別の写真（同じ人物の別カットが理想）。切片の中身に使う
切片の中身：ずらし（同じ写真を少しずらす）／明暗（同じ場所を暗く・明るく）／別写真／拡大（focus の階段）／平らな灰（主役の外だけ）
出力：out.png と out.json（切片の一覧）。--sheet N で seed 違いを N 枚並べた一覧も出す
"""
import sys, json, random, argparse, math
from PIL import Image, ImageOps, ImageDraw, ImageFont, ImageFilter
import numpy as np


def frac4(s):
    v = [float(x) for x in s.split(',')]
    assert len(v) == 4
    return v


def gray(im, cut=1.0):
    g = ImageOps.grayscale(im.convert('RGB'))
    return ImageOps.autocontrast(g, cutoff=cut)


def cover(im, W, H, center=(0.5, 0.5), zoom=1.0):
    """元の写真を W:H に切り、W×H に縮める。center は元の写真に対する割合"""
    w, h = im.size
    s = max(W / w, H / h) / zoom
    cw, ch = W / s, H / s
    cx, cy = center[0] * w, center[1] * h
    x0 = min(max(0, cx - cw / 2), w - cw); y0 = min(max(0, cy - ch / 2), h - ch)
    box = (x0, y0, x0 + cw, y0 + ch)
    return im.resize((W, H), Image.LANCZOS, box=box), box, s


def tone(t, k):
    a = np.asarray(t).astype(float) / 255
    a = a ** k
    return Image.fromarray((a * 255).clip(0, 255).astype('uint8'))


def busy(t):
    a = np.asarray(t).astype(float)
    return a.std()


def build(args, seed):
    rnd = random.Random(seed)
    W, H = [int(x) for x in args.size.split('x')]
    base_src = gray(Image.open(args.base))
    center = [float(x) for x in args.center.split(',')] if args.center else (0.5, 0.5)
    base, box, scale = cover(base_src, W, H, center, args.zoom)
    m = np.asarray(base).mean() / 255
    if m > 0.02 and abs(m - args.mean) > 0.04:  # 平均の明るさを --mean（既定0.45）に寄せる
        k = np.log(args.mean) / np.log(m)
        base = tone(base, k); base_src = tone(base_src, k)
    extras = []
    for p in (args.extra or []):  # 別写真も同じ平均の明るさにそろえる（1枚だけ暗い・明るいと貼り絵に見える）
        e = gray(Image.open(p)); me = np.asarray(e).mean() / 255
        extras.append(tone(e, np.log(args.mean) / np.log(me)) if 0.02 < me < 0.98 else e)
    out = base.copy()
    U = W / args.unit
    sx0, sy0, sx1, sy1 = [v * d for v, d in zip(frac4(args.subject), (W, H, W, H))]
    keeps = [[v * d for v, d in zip(k, (W, H, W, H))] for k in (args.keep or [])]
    tiles = []

    def snap(v):
        return round(v / U) * U

    def hits_keep(r):
        return any(not (r[2] <= k[0] or r[0] >= k[2] or r[3] <= k[1] or r[1] >= k[3]) for k in keeps)

    def put(img, r, kind, note=''):
        x0, y0, x1, y1 = [int(round(v)) for v in r]
        if x1 - x0 < 4 or y1 - y0 < 4: return
        out.paste(img.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        tiles.append({'kind': kind, 'box': [x0, y0, x1, y1], 'note': note})

    # 1) ふつうの切片：大きいものから置く
    n_main = args.tiles
    cand = []
    for _ in range(n_main * 40):
        inside = rnd.random() < 0.85
        w = rnd.choice([1, 2, 2, 3, 3, 4, 5, 6]) * U
        h = rnd.choice([1, 2, 3, 3, 4, 5, 6, 8]) * U
        if cand and rnd.random() < args.adjacent:  # 既にある切片の辺に付ける（段差のある塊になる）
            (px0, py0, px1, py1), inside = rnd.choice(cand)
            side = rnd.choice('rlbt')
            x = {'r': px1, 'l': px0 - w}.get(side, rnd.choice([px0, px1 - w]))
            y = {'b': py1, 't': py0 - h}.get(side, rnd.choice([py0, py1 - h]))
            x, y = snap(x), snap(y)
        elif inside:
            x = snap(rnd.uniform(sx0 - w * 0.3, sx1 - w * 0.7)); y = snap(rnd.uniform(sy0 - h * 0.3, sy1 - h * 0.7))
        else:
            x = snap(rnd.uniform(0, W - w)); y = snap(rnd.uniform(sy0, H - h))
        r = (max(0, x), max(0, y), min(W, x + w), min(H, y + h))
        if r[2] - r[0] < U * 0.9 or r[3] - r[1] < U * 0.9 or hits_keep(r): continue
        cand.append((r, inside))
        if len(cand) >= n_main: break
    cand.sort(key=lambda c: -(c[0][2] - c[0][0]) * (c[0][3] - c[0][1]))
    weights = [('shift', 0.32), ('tone', 0.2), ('other', 0.36 if extras else 0), ('flat', 0.12)]
    for r, inside in cand:
        small = (r[2] - r[0]) <= 3 * U and (r[3] - r[1]) <= 4 * U
        ok = lambda k: k != 'flat' or (not inside and small)  # 平らな灰は主役の外の小さい切片だけ（大きいと穴に見える）
        ks = [k for k, w in weights if w > 0 and ok(k)]
        ws = [w for k, w in weights if w > 0 and ok(k)]
        kind = rnd.choices(ks, ws)[0]
        x0, y0, x1, y1 = r; w, h = x1 - x0, y1 - y0
        if kind == 'shift':
            dx = rnd.choice([-1, 1]) * rnd.uniform(0.25, 0.6) * w; dy = rnd.choice([-1, 1]) * rnd.uniform(0, 0.4) * h
            src = (x0 + dx, y0 + dy, x1 + dx, y1 + dy)
            src = (min(max(0, src[0]), W - w), min(max(0, src[1]), H - h), 0, 0)
            img = base.crop((int(src[0]), int(src[1]), int(src[0] + w), int(src[1] + h)))
            if rnd.random() < 0.4: img = tone(img, rnd.choice([0.8, 1.25]))
            put(img, r, 'shift', f'dx={dx:.0f} dy={dy:.0f}')
        elif kind == 'tone':
            put(tone(out.crop(tuple(int(v) for v in r)), rnd.choice([0.65, 1.5, 1.8])), r, 'tone')
        elif kind == 'other':
            ex = rnd.choice(extras); ew, eh = ex.size
            best = None
            for _ in range(12):  # 模様のある所を選ぶ（平らな所は避ける）
                cw = ew * rnd.uniform(0.06, 0.2)  # 別写真の幅の8〜30%を切る＝寄りの部分（質感・手・髪）。全景を小さく入れない
                ch = cw * h / w
                if cw > ew or ch > eh: continue
                ax, ay = rnd.uniform(0, ew - cw), rnd.uniform(0, eh - ch)
                t = ex.crop((int(ax), int(ay), int(ax + cw), int(ay + ch)))
                b = busy(t)
                if not best or b > best[0]: best = (b, t)
            if best: put(best[1], r, 'other')
        else:
            g = int(np.asarray(base.crop(tuple(int(v) for v in r))).mean())
            g = max(30, min(225, g + rnd.choice([-28, -18, 18, 28])))
            put(Image.new('L', (int(w), int(h)), g), r, 'flat')

    # 2) 拡大の階段（focus ごとに3枚、右上へ）
    for fi, f in enumerate(args.focus or []):
        fx0, fy0, fx1, fy1 = f
        bw, bh = base_src.size
        fb = (fx0 * bw, fy0 * bh, fx1 * bw, fy1 * bh)
        # focus が出力のどこに写っているか
        ox = (fb[0] - box[0]) * scale; oy = (fb[1] - box[1]) * scale
        ow = (fb[2] - fb[0]) * scale; oh = (fb[3] - fb[1]) * scale
        def plan(up):  # 右へ進みながら上（up）か下へ段をずらす。紙の端か文字の場所に当たったら止める
            x, y = math.ceil((ox + ow) / U) * U, snap(oy + oh if up else oy)  # 元の部分の右隣から始める（元の目を隠さない）
            rs = []
            for i in range(3):
                z = 1.3 + 0.45 * i  # 拡大率 1.3 / 1.75 / 2.2
                tw = snap(max(3 * U, ow * z * 0.8)); th = snap(max(U, min(oh * z * 0.8, tw * 0.5)))  # 横長の帯（高さは幅の半分まで）
                r = (x, y - th, x + tw, y) if up else (x, y, x + tw, y + th)
                r = (max(0, r[0]), max(0, r[1]), min(W, r[2]), min(H, r[3]))
                if r[2] - r[0] < 2 * U or r[3] - r[1] < U or hits_keep(r): break
                rs.append((r, z))
                st = max(U, snap(th * 0.4)); x = snap(x + tw * 0.6); y = y - st if up else y + st  # 段は最低1マス
            return rs
        rs = max(plan(True), plan(False), key=len)
        for i, (r, z) in enumerate(rs):
            src = base_src.crop(tuple(int(v) for v in fb))
            ar = (r[2] - r[0]) / max(1, r[3] - r[1]); sw, sh = src.size
            if sw / sh > ar:
                nw = sh * ar; src = src.crop((int((sw - nw) / 2), 0, int((sw + nw) / 2), sh))
            else:
                nh = sw / ar; src = src.crop((0, int((sh - nh) / 2), sw, int((sh + nh) / 2)))
            if i == 1: src = tone(src, 1.2)
            put(src, r, 'zoom', f'focus{fi} x{z:.2f}')
    return out, tiles


def label(im, text):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 120, 34), fill=255)
    d.text((8, 6), text, fill=0)
    return im


def grain(im, sigma=10, seed=0):
    rng = np.random.default_rng(seed)
    a = np.asarray(im.convert('RGB')).astype(float)
    n = rng.normal(0, sigma, a.shape[:2])
    n = np.asarray(Image.fromarray(((n + 128).clip(0, 255)).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6))).astype(float) - 128
    a = (a + n[..., None]).clip(0, 255)
    return Image.fromarray(a.astype('uint8'))


def main():
    if len(sys.argv) > 1 and sys.argv[1] == 'grain':
        ap = argparse.ArgumentParser(); ap.add_argument('cmd'); ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('--sigma', type=float, default=10)
        a = ap.parse_args(); grain(Image.open(a.src), a.sigma).save(a.out); print('→', a.out); return
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('base'); ap.add_argument('--size', default='1080x1528')
    ap.add_argument('--subject', default='0.15,0.2,0.85,1')
    ap.add_argument('--keep', type=frac4, action='append', help='切片で覆わない範囲。顔の一部と、文字を置く所。複数可')
    ap.add_argument('--focus', type=frac4, action='append')
    ap.add_argument('--extra', nargs='*'); ap.add_argument('--center'); ap.add_argument('--zoom', type=float, default=1.0)
    ap.add_argument('--seed', type=int, default=1); ap.add_argument('--tiles', type=int, default=26)
    ap.add_argument('--unit', type=int, default=24, help='格子の細かさ（幅を何等分するか）')
    ap.add_argument('--mean', type=float, default=0.45, help='写真の平均の明るさ（0〜1）')
    ap.add_argument('--adjacent', type=float, default=0.6, help='切片を既にある切片の隣に付ける割合')
    ap.add_argument('--grain', type=float, default=0); ap.add_argument('--out', default='collage.png')
    ap.add_argument('--sheet', type=int, default=0)
    a = ap.parse_args()
    if a.sheet:
        ims = []
        for s in range(a.seed, a.seed + a.sheet):
            im, _ = build(a, s); im = im.copy(); im.thumbnail((360, 520)); ims.append(label(im, f'seed {s}'))
        W = sum(i.size[0] for i in ims) + 10 * len(ims); H = max(i.size[1] for i in ims)
        sh = Image.new('L', (W, H), 255); x = 0
        for i in ims: sh.paste(i, (x, 0)); x += i.size[0] + 10
        p = a.out.rsplit('.', 1)[0] + '_sheet.png'; sh.save(p); print('一覧 →', p)
    im, tiles = build(a, a.seed)
    if a.grain: im = grain(im, a.grain, a.seed)
    im.save(a.out)
    kinds = {}
    for t in tiles: kinds[t['kind']] = kinds.get(t['kind'], 0) + 1
    json.dump({'seed': a.seed, 'tiles': tiles}, open(a.out.rsplit('.', 1)[0] + '.json', 'w'), ensure_ascii=False, indent=1)
    W, H = im.size
    area = sum((t['box'][2] - t['box'][0]) * (t['box'][3] - t['box'][1]) for t in tiles) / (W * H)
    print(f'→ {a.out}  切片 {len(tiles)} 枚 {kinds}  面積の合計 {area:.0%}（重なりを含む）')


if __name__ == '__main__':
    main()
