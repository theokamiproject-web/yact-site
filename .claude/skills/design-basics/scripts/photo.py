#!/usr/bin/env python3
"""写真の扱い（解像度・切り抜き・文字の重ね・2色化）。根拠は references/photo.md

  python3 photo.py grid  写真.jpg out.jpg                 … 10×10の座標を重ねる（主役の位置 x,y を読むため）
  python3 photo.py info  写真.jpg --mm 210x297            … その印刷サイズでの実効解像度（350/300dpiの判定）
  python3 photo.py crop  写真.jpg --focus 0.42,0.30 --look right --ratios 4:5,16:9,1:1 --out 出力の頭 [--px 1080x1350]
        --out は拡張子なしの頭（例 --out out/c → out/c_4x5.jpg, out/c_sheet.jpg）
        --px を付けると、その画素数に縮めて保存（SNSの原寸に合わせると、text の判定を原稿と同じ座標でできる。比率が1つのとき用）
        focus: 主役（顔・目）の位置。0〜1の割合。look: 主役が向いている方向（left/right/none）
        --zoom 0.8: 枠を8割に寄る  --keep x0,y0,x1,y1: 切ってはいけない範囲（全身など）。警告を出すだけで枠は動かさない → 警告が出たら focus・look・zoom・比率を変える
        → 向いている側に空きを残し、主役を三分割線に置く。各比率の画像と一覧（三分割線入り）を出す
  python3 photo.py text  写真.jpg --box 0.05,0.70,0.9,0.25 --color #ffffff [--large] --out 確認.jpg
        --box は 左,上,幅,高さ の割合（0〜1）。--large は24px以上か太字18.66px以上の文字（基準3:1）
        → 文字を置く範囲の最悪の明るさで比を測り、必要な暗幕（スクリム）の濃さを出す
  python3 photo.py duo   写真.jpg --dark #1c2025 --light #f1f4f7 --out 出力.jpg
        → 明るさを整えて2色（墨と紙など、配色の色）に置き換える
"""
import argparse, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'

def font(n):
    try: return ImageFont.truetype(FONT, n)
    except OSError: return ImageFont.load_default()

def hex2rgb(h):
    h = h.lstrip('#'); h = ''.join(c * 2 for c in h) if len(h) == 3 else h
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])

def lin(v): return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
def lum(rgb): l = lin(rgb); return 0.2126 * l[..., 0] + 0.7152 * l[..., 1] + 0.0722 * l[..., 2]
def ratio(a, b): hi, lo = max(a, b), min(a, b); return (hi + 0.05) / (lo + 0.05)

def load(p): return Image.open(p).convert('RGB')

# ---------- grid ----------
def cmd_grid(a):
    im = load(a.img); d = ImageDraw.Draw(im); W, H = im.size; f = font(max(12, W // 60))
    for i in range(1, 10):
        x, y = W * i / 10, H * i / 10
        d.line([(x, 0), (x, H)], fill=(255, 0, 0), width=1); d.line([(0, y), (W, y)], fill=(255, 0, 0), width=1)
        d.text((x + 3, 3), f'{i/10:.1f}', fill=(255, 0, 0), font=f); d.text((3, y + 3), f'{i/10:.1f}', fill=(255, 0, 0), font=f)
    im.save(a.out, quality=88); print('→', a.out)

# ---------- info ----------
def cmd_info(a):
    im = load(a.img); W, H = im.size
    print(f'画素 {W}×{H}（{W*H/1e6:.1f}百万画素）')
    if a.mm:
        mw, mh = map(float, a.mm.lower().split('x'))
        # 写真を枠に「覆うように」置いたときの実効解像度（短い方の辺で決まる）
        s = max(mw / W, mh / H)  # mm/px
        dpi = 25.4 / s
        judge = 'OK（350以上）' if dpi >= 350 else '可（300以上）' if dpi >= 300 else '粗い（大判ポスターなら150〜200で可）' if dpi >= 150 else '不可：差し替え'
        print(f'{mw:g}×{mh:g}mm に敷くと 実効 {dpi:.0f}dpi → {judge}')
        print(f'350dpiに必要な画素：{mw/25.4*350:.0f}×{mh/25.4*350:.0f}')
    if a.web:
        print(f'ウェブ幅{a.web}pxで表示：高精細画面には{a.web*2}px必要 → {"OK" if W >= a.web*2 else "不足"}')

# ---------- crop ----------
def best_crop(W, H, r, fx, fy, look, zoom=1.0):
    """比率 r(=w/h) の最大の枠で、主役を三分割線に置く。はみ出す場合は寄せられる所まで"""
    cw, ch = (W, W / r) if W / H < r else (H * r, H)
    cw, ch = cw * zoom, ch * zoom  # 寄る（1未満）と、主役を三分割に置く余地ができる
    # 横：右を向いていれば主役を左1/3に（右に空き）。正面なら中央
    tx = {'right': 1 / 3, 'left': 2 / 3, 'none': 0.5}[look]
    ty = 1 / 3  # 目・顔は上1/3
    x0 = fx * W - tx * cw; y0 = fy * H - ty * ch
    x0c = min(max(0, x0), W - cw); y0c = min(max(0, y0), H - ch)
    # 実際に主役がどこに来たか（三分割からのずれ）
    px = (fx * W - x0c) / cw; py = (fy * H - y0c) / ch
    return (x0c, y0c, cw, ch), (px, py)

def cmd_crop(a):
    im = load(a.img); W, H = im.size
    fx, fy = map(float, a.focus.split(','))
    tiles = []
    for rs in a.ratios.split(','):
        p, q = map(float, rs.split(':')); r = p / q
        (x, y, w, h), (px, py) = best_crop(W, H, r, fx, fy, a.look, a.zoom)
        c = im.crop((round(x), round(y), round(x + w), round(y + h)))
        if a.px:
            pw, ph = map(int, a.px.lower().split('x'))
            if c.width < pw: print(f'  ※ 切り抜きが{c.width}px幅で、{pw}pxに拡大になる（画質が落ちる）')
            c = c.resize((pw, ph), Image.LANCZOS)
        name = f'{a.out}_{rs.replace(":", "x")}.jpg'; c.save(name, quality=90)
        want = {'right': 1 / 3, 'left': 2 / 3, 'none': 0.5}[a.look]
        warn = []
        if abs(px - want) > 0.08: warn.append(f'横は端に当たり三分割に置けない（主役 {px:.2f}）')
        if abs(py - 1 / 3) > 0.08: warn.append(f'縦は端に当たり上1/3に置けない（主役 {py:.2f}）→ --zoom 0.8 などで寄る')
        if a.keep:
            k0, k1, k2, k3 = map(float, a.keep.split(','))
            if k0 * W < x - 1 or k1 * H < y - 1 or k2 * W > x + w + 1 or k3 * H > y + h + 1: warn.append('残す範囲（--keep）が切れる')
        print(f'{rs}: {round(w)}×{round(h)}px（元の{w*h/(W*H)*100:.0f}%） 主役の位置 横{px:.2f} 縦{py:.2f} {"／".join(warn) or "三分割に配置"}')
        tiles.append((rs, c, px, py))
    # 一覧：三分割線と主役の点
    th = 360; row = []
    for rs, c, px, py in tiles:
        t = c.resize((round(c.width * th / c.height), th)); d = ImageDraw.Draw(t)
        for k in (1, 2):
            d.line([(t.width * k / 3, 0), (t.width * k / 3, th)], fill=(255, 255, 255), width=1)
            d.line([(0, th * k / 3), (t.width, th * k / 3)], fill=(255, 255, 255), width=1)
        cx, cy = px * t.width, py * th; d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], outline=(255, 60, 60), width=3)
        row.append((rs, t))
    Wt = sum(t.width for _, t in row) + 16 * (len(row) - 1); sheet = Image.new('RGB', (Wt, th + 34), 'white')
    d = ImageDraw.Draw(sheet); x = 0
    for rs, t in row:
        sheet.paste(t, (x, 34)); d.text((x, 4), rs, fill='black', font=font(20)); x += t.width + 16
    sheet.save(f'{a.out}_sheet.jpg', quality=88); print('→', f'{a.out}_sheet.jpg')

# ---------- text ----------
def cmd_text(a):
    im = load(a.img); W, H = im.size
    bx, by, bw, bh = map(float, a.box.split(','))
    box = (round(bx * W), round(by * H), round((bx + bw) * W), round((by + bh) * H))
    px = np.asarray(im.crop(box), dtype=float) / 255
    L = lum(px); tc = hex2rgb(a.color); Lt = float(lum(tc[None, None, :])[0, 0])
    need = 3.0 if a.large else 4.5
    light_text = Lt > 0.4
    # 最悪の背景：白い文字なら明るい側の98%点、暗い文字なら暗い側の2%点（ハイライトの点は無視）
    worst = float(np.percentile(L, 98 if light_text else 2))
    med = float(np.median(L))
    r0 = ratio(Lt, worst)
    # 背景の騒がしさ：明るさの標準偏差と、輪郭の量
    edges = np.asarray(Image.fromarray((L * 255).astype('uint8')).filter(ImageFilter.FIND_EDGES), dtype=float) / 255
    busy = float(L.std()); edge = float((edges > 0.15).mean())
    print(f'範囲 {box} 文字色 {a.color}（輝度{Lt:.3f}） 必要 {need}:1')
    print(f'背景の明るさ：中央値 {med:.3f} / 最悪 {worst:.3f} → そのままの比 {r0:.2f}  {"OK" if r0 >= need else "不足"}')
    print(f'背景の騒がしさ：明るさのばらつき {busy:.3f} / 輪郭の割合 {edge*100:.0f}%  {"→ 細い文字は避け、帯（不透明の面）かぼかしを" if busy > 0.12 or edge > 0.12 else ""}')
    # 必要な暗幕の濃さ（sRGBで合成：画素×(1-α)+幕色×α。ブラウザの既定の合成と同じ）
    scrim = np.zeros(3) if light_text else np.ones(3)
    alpha = None
    for k in range(0, 101):
        al = k / 100
        Lw = float(np.percentile(lum(px * (1 - al) + scrim * al), 98 if light_text else 2))
        if ratio(Lt, Lw) >= need: alpha = al; break
    # 反対の文字色（白⇔墨）なら幕なしで足りるか
    opp_L = 0.012 if light_text else 0.90
    opp_worst = float(np.percentile(L, 2 if light_text else 98))
    if r0 < need and ratio(opp_L, opp_worst) >= need:
        print(f'→ 文字を{"墨" if light_text else "白"}にすれば幕なしで {ratio(opp_L, opp_worst):.2f}。幕より先にこちら')
    if alpha is None: print('暗幕では届かない → 文字色を変える')
    else:
        print(f'必要な暗幕：{"黒" if light_text else "白"}を不透明度 {alpha:.2f}（CSS: background:rgba({0 if light_text else 255},{0 if light_text else 255},{0 if light_text else 255},{alpha:.2f})）')
        if alpha > 0.6: print('  ※ 0.6を超える幕は写真が死ぬ。文字の位置を暗い所へ移すか、帯にする方がよい')
    if a.out:
        out = im.copy()
        if alpha:
            ov = Image.new('RGB', (box[2] - box[0], box[3] - box[1]), tuple(int(v * 255) for v in scrim))
            reg = Image.blend(im.crop(box), ov, alpha); out.paste(reg, box[:2])
        d = ImageDraw.Draw(out); d.rectangle(box, outline=(255, 60, 60), width=2)
        fs = max(14, (box[3] - box[1]) // 4)
        d.text((box[0] + fs // 2, box[1] + fs // 2), '公演タイトル 2027.3.14', fill=tuple(int(v * 255) for v in tc), font=font(fs))
        out.save(a.out, quality=88); print('→', a.out)

# ---------- duo ----------
def cmd_duo(a):
    im = load(a.img); L = np.asarray(im.convert('L'), dtype=float) / 255
    lo, hi = np.percentile(L, a.clip), np.percentile(L, 100 - a.clip)  # 明るさを整える（両端の0.5%を切る）
    t = np.clip((L - lo) / max(1e-6, hi - lo), 0, 1) ** a.gamma
    dk, lt = hex2rgb(a.dark), hex2rgb(a.light)
    rgb = dk[None, None, :] * (1 - t[..., None]) + lt[None, None, :] * t[..., None]
    Image.fromarray((rgb * 255).astype('uint8')).save(a.out, quality=90)
    print(f'明るさの範囲 {lo:.2f}〜{hi:.2f} を 0〜1 に。→', a.out)

ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
g = sp.add_parser('grid'); g.add_argument('img'); g.add_argument('out')
g = sp.add_parser('info'); g.add_argument('img'); g.add_argument('--mm'); g.add_argument('--web', type=int)
g = sp.add_parser('crop'); g.add_argument('img'); g.add_argument('--focus', required=True); g.add_argument('--look', default='none', choices=['left', 'right', 'none']); g.add_argument('--ratios', default='4:5,16:9,1:1'); g.add_argument('--zoom', type=float, default=1.0); g.add_argument('--keep', help='切ってはいけない範囲 x0,y0,x1,y1（割合）。警告のみ'); g.add_argument('--px', help='保存する画素数 例 1080x1920'); g.add_argument('--out', required=True, help='拡張子なしの頭')
g = sp.add_parser('text'); g.add_argument('img'); g.add_argument('--box', required=True, help='左,上,幅,高さ（割合0〜1）'); g.add_argument('--color', default='#ffffff'); g.add_argument('--large', action='store_true'); g.add_argument('--out')
g = sp.add_parser('duo'); g.add_argument('img'); g.add_argument('--dark', default='#1d1d1b'); g.add_argument('--light', default='#f4f1ea'); g.add_argument('--clip', type=float, default=0.5); g.add_argument('--gamma', type=float, default=1.0); g.add_argument('--out', required=True)
a = ap.parse_args(); globals()['cmd_' + a.cmd](a)
