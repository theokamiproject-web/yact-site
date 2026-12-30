#!/usr/bin/env python3
"""両面（片面も可）チラシの、準備 → 点検 → 書き出し。
  python3 flyer.py new 作業フォルダ [--size 148x210] [--pages 1] [--blank]   --blank と --size は部品のない白紙から
                                                           ひな型を写す（書体の取得・仮の写真・QRまで）。作業フォルダはリポジトリの外に置く
  python3 flyer.py prep 作業フォルダ             flyer.json を読み、書体・写真・QRを作り直す（写真は元データから切り出し、拡大しない）
  python3 flyer.py check 作業フォルダ [もう1種のフォルダ…]   点検。2つ以上渡すと、チラシどうしの表記の違いも見る
  python3 flyer.py export 作業フォルダ -o 出力先  点検 → 入稿用PDF・メール用PDF・見本画像・編集用zip・点検結果
flyer.json の書き方は references/flyer-tools.md。必要なもの: playwright(node)、pip install pillow pypdf pypdfium2 segno opencv-python-headless
"""
import sys, os, re, json, shutil, subprocess, tempfile, zipfile, urllib.request, urllib.parse, datetime, unicodedata, collections
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
HERE = Path(__file__).resolve().parent; TPL = HERE.parent / 'templates' / 'duplex'
CACHE = Path(os.environ.get('FLYER_FONT_CACHE', Path.home() / '.cache' / 'flyer-fonts'))
def load(d): return json.loads((Path(d) / 'flyer.json').read_text('utf-8'))
def die(m): sys.exit('中止: ' + m)

# ---------- 準備 ----------
def fonts(d, cfg):
    (d / 'fonts').mkdir(exist_ok=True); CACHE.mkdir(parents=True, exist_ok=True)
    def one(kv):
        name, spec = kv; dst = d / 'fonts' / name; c = CACHE / name
        if dst.exists(): return
        if not c.exists():
            fam, w = spec.split(':'); u = f'https://fonts.googleapis.com/css2?family={urllib.parse.quote_plus(fam)}:wght@{w}'
            css = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/4.0'}), timeout=60).read().decode()
            url = re.search(r'url\((https://[^)]+\.(?:ttf|otf))\)', css)
            if not url: die(f'書体 {spec} が見つからない（名前と太さを Google Fonts で確認）')
            tmp = c.with_suffix(f'.{os.getpid()}.part'); tmp.write_bytes(urllib.request.urlopen(url.group(1), timeout=120).read()); tmp.replace(c)
        shutil.copy(c, dst)
    with ThreadPoolExecutor(4) as ex: list(ex.map(one, cfg.get('fonts', {}).items()))
def crop_px(im, ph):
    """元データから使う範囲（px）。crop は [左,上,右,下]（px）。なければ、置く寸法の比で中央を切る"""
    W, H = im.size; w, h = ph['mm']
    if ph.get('crop'): return tuple(ph['crop'])
    if W / H > w / h: cw = H * w / h; return (round((W - cw) / 2), 0, round((W + cw) / 2), H)
    ch = W * h / w; return (0, round((H - ch) / 2), W, round((H + ch) / 2))
def orig(d, ph):
    o = Path(os.path.expanduser(ph['original'])); return o if o.is_absolute() else d / o
def photo(d, cfg, ph):
    from PIL import Image, ImageOps
    if not ph.get('original'): return
    im = ImageOps.exif_transpose(Image.open(orig(d, ph))).convert('RGB')
    if ph.get('edited'):  # 色や端を加工した写真を使う（画素の数は、必ず original で数える）
        e = ImageOps.exif_transpose(Image.open(d / ph['edited'])).convert('RGB')
        if e.width > im.width * 1.02: print(f'注意: {ph["edited"]} は元データより大きい（拡大されている）')
        im = e if e.size == im.size else e.resize(im.size, Image.LANCZOS)
    c = im.crop(crop_px(im, ph)); w = ph['mm'][0]
    def save(dpi, name, q):
        t = round(w / 25.4 * dpi); r = c.resize((t, round(c.height * t / c.width)), Image.LANCZOS) if t < c.width else c  # 小さくするだけ。拡大はしない
        n = Image.new('RGB', r.size); n.paste(r); n.save(d / name, quality=q, subsampling=0)  # 撮影情報（位置情報を含む）は写さない
    save(ph.get('max_dpi', 600), ph['out'], 93); save(cfg.get('mail_dpi', 150), 'web_' + ph['out'], 82)
def qr(d, q):
    import segno; segno.make(q['url'], error='m').save(str(d / q['out']), border=q.get('border', 2), scale=4, dark=q.get('dark', '#1F1D36'), light=q.get('light'))
def prep(d):
    d = Path(d); cfg = load(d); fonts(d, cfg)
    for ph in cfg.get('photos', []): photo(d, cfg, ph)
    for q in cfg.get('qr', []): qr(d, q)
def dummy(p, mm):
    from PIL import Image, ImageDraw
    k = 8; im = Image.new('RGB', (round(mm[0] * k * 2), round(mm[1] * k * 2)), '#8d86a8'); g = ImageDraw.Draw(im); W, H = im.size
    for y in range(H): v = y / H; g.line([(0, y), (W, y)], fill=(int(60 + 120 * v), int(56 + 90 * v), int(96 + 40 * v)))
    g.ellipse([W * .52, H * .2, W * .86, H * .2 + W * .34], fill='#E8A33D'); g.rectangle([0, H * .8, W, H], fill='#2a2745')
    for x, h in ((.2, .34), (.34, .26), (.62, .42)): r = W * .035; g.ellipse([W * x - r, H * (.8 - h) - r, W * x + r, H * (.8 - h) + r], fill='#1F1D36'); g.polygon([(W * x, H * (.8 - h)), (W * x - r * 1.8, H * .82), (W * x + r * 1.8, H * .82)], fill='#1F1D36')
    im.save(p, quality=90)
BLANK = '''<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>{T}</title>
<link rel="stylesheet" href="style.css">
<style>
/* 白紙。座標は塗り足し込みの紙面（{W}×{H}mm）。左右の余白は紙の端から {M}mm */
</style></head><body>
<div class="page" id="{I}">
</div>
<script src="rough.js"></script>
<script>
whenReady(()=>{{
}});
</script>
</body></html>
'''
def new(d, size=None, pages=2, blank=False):
    d = Path(d)
    if d.exists() and any(d.iterdir()): die(f'{d} は空ではない')
    if subprocess.run(['git', '-C', str(d.resolve().parent), 'rev-parse'], capture_output=True).returncode == 0: print('注意: git の中のフォルダ。公開リポジトリに案件のファイルを置かない')
    shutil.copytree(TPL, d, dirs_exist_ok=True); cfg = load(d)
    if size: cfg['size'] = size; cfg['margin'] = round(12 * size[0] / 210)
    if pages == 1: cfg['pages'] = cfg['pages'][:1]; (d / 'back.html').unlink()
    if blank or size:  # 部品の位置はA4用なので、別の判型は白紙から始める
        W, H = [s + 2 * cfg['bleed'] for s in cfg['size']]; css = (d / 'style.css').read_text('utf-8'); i = css.index('/*'); j = css.index('*/') + 2
        css = css[:i] + f'/* 版面表（ここに5行で書く）\n   判型と余白：{cfg["size"][0]}×{cfg["size"][1]}mm＋塗り足し{cfg["bleed"]}mm＝{W}×{H}mm */' + css[j:]
        (d / 'style.css').write_text(css.replace('216mm', f'{W}mm').replace('303mm', f'{H}mm'), 'utf-8'); cfg['photos'] = []; cfg['qr'] = []
        for p in cfg['pages']: (d / p).write_text(BLANK.format(T=p[:-5], W=W, H=H, M=cfg['margin'] + cfg['bleed'], I=p[:-5]), 'utf-8')
    for ph in cfg['photos']: dummy(d / '仮の写真.jpg', ph['mm']); ph['original'] = '仮の写真.jpg'
    (d / 'flyer.json').write_text(json.dumps(cfg, ensure_ascii=False, indent=1), 'utf-8'); prep(d); print('作成:', d)

# ---------- 点検 ----------
CJ = r'[ぁ-んァ-ヶ一-龠々〆ー、。）」』】・]'
NUM = r'\d+(?:,\d{3})*'
# 同じ物を指す言い方。1つの組から2つ以上が出たら知らせる（正規表現, 見せ方）
VARIANTS = [
 [('保育園', '保育園'), ('保育所', '保育所')], [('会費', '会費'), ('サポーター費', 'サポーター費')],
 [('お?申し?込み?(?!用?フォーム|用?書|締切|期間|期限|先|者|方法|受付|開始|番号|み)(?<=申込)', '申込'), ('申し込み', '申し込み'), ('申込み', '申込み')],
 [('お問合せ|問合せ', 'お問合せ'), ('お問い合わせ', 'お問い合わせ'), ('お問合わせ', 'お問合わせ')],
 [('子供', '子供'), ('子ども', '子ども'), ('こども(?!園)', 'こども')], [('下さい', '下さい'), ('ください', 'ください')], [('致します', '致します'), ('いたします', 'いたします')],
 [('裏面', '裏面'), ('うら面', 'うら面'), ('ウラ面', 'ウラ面')], [('ホームページ', 'ホームページ'), ('公式サイト', '公式サイト'), ('ウェブサイト|Webサイト|WEBサイト', 'ウェブサイト')],
 [('入場料', '入場料'), ('チケット代', 'チケット代'), ('チケット料金', 'チケット料金'), ('観覧料', '観覧料')], [('[Ee]メール|E-mail|e-mail', 'Eメール'), ('(?<![EeＥ])メール', 'メール')],
 [('TEL|Tel', 'TEL'), ('電話', '電話')], [(r'\d{1,2}:\d{2}', '13:00 の形'), (r'\d{1,2}：\d{2}', '13：00 の形'), (r'(?<![\d〜～~])(?:午前|午後)?\d{1,2}時(?!間)', '13時 の形')],
 [(r'\([月火水木金土日](?:・祝)?\)', '半角 (土)'), (r'（[月火水木金土日](?:・祝)?）', '全角（土）')], [(r'\d〜\d', '〜'), (r'\d～\d', '～'), (r'\d ?~ ?\d', '~'), (r'\d[ー―–]\d', 'ー')],
 [('[０-９]', '全角の数字'), ('[0-9]', '半角の数字')], [('ワークショップ', 'ワークショップ'), (r'(?<![A-Za-z])WS(?![A-Za-z])', 'WS')], [('障害', '障害'), ('障がい', '障がい')],
]
def joined(lines, sep=''):
    """塊（同じ段落）ごとにつないだ文"""
    o = collections.OrderedDict()
    for l in lines: o.setdefault((l['page'], l['blk']), []).append(l)
    return [dict(page=v[0]['page'], t=sep.join(x['t'] for x in v), l=v, card=v[0]['card'], cardp=v[0]['cardp']) for v in o.values()]
def text_checks(docs):
    F = []; add = lambda c, lv, m: F.append(dict(code=c, lv=lv, msg=m)); lines = [l for d in docs for l in d['lines']]; many = len({d['dir'] for d in docs}) > 1
    where = lambda l: (l['dir'] + '/' if many else '') + l['page'].replace('.html', ''); sq = lambda s: re.sub(r'[\s、。・（）()「」:：]', '', s); allow = [sq(a) for d in docs for a in d['cfg'].get('allow', [])]; ok = lambda s: any(a and (a in sq(s) or (len(sq(s)) > 3 and sq(s) in a)) for a in allow)
    allt = '\n'.join(l['t'] for l in lines)
    # 空白の不ぞろい
    sp = collections.defaultdict(list)
    for l in lines:
        for m in re.finditer(rf'(?<=({CJ}))([ \u3000]+)(?=[ぁ-んァ-ヶ一-龠々])', l['t']): sp['全角' if '\u3000' in m.group(2) else '半角'].append((l, m))
    if len(sp) > 1 and not ok('空白'):
        k = min(sp, key=lambda x: len(sp[x])); add('空白', 'NG', f'全角の空白{len(sp["全角"])}か所と半角の空白{len(sp["半角"])}か所が混ざる：' + '／'.join(f'{where(l)}「{l["t"][max(0, m.start() - 6):m.end() + 6]}」({k})' for l, m in sp[k][:4]))
    flat = [(l, re.sub(r'[ \u3000]', '', l['t'])) for l in lines]; seen = set()
    for l, m in sum(sp.values(), []):
        a, b = l['t'][m.start() - 1], re.sub(r'[ \u3000]', '', l['t'][m.end():])[:2]; key = a + b
        hit = [x for x in lines if key in x['t']]
        if hit and key not in seen and not ok(key): seen.add(key); add('空白', 'NG', f'同じ言い回しで空白の有無が違う：{where(l)}「{l["t"][:22]}」と {where(hit[0])}「{hit[0]["t"][:22]}」')
        elif re.match('[ぁ-ん]', a) and len(l['t']) > 8 and not l['vert'] and not hit and key not in seen and not ok(key) and re.search(r'[はがをにでともへ]$', l['t'][:m.start()]): seen.add(key); add('空白', '注意', f'文の途中に空白：{where(l)}「{l["t"][:26]}」')
    # 表記の違い
    for grp in VARIANTS:
        hit = [(name, next((l for l in lines if re.search(rx, l['t'])), None)) for rx, name in grp]; hit = [(n, l) for n, l in hit if l]
        if len(hit) > 1 and not all(ok(n) for n, _ in hit[1:]) and not any(ok(n) for n, _ in hit): add('表記', '注意', '同じ物の書き方が' + str(len(hit)) + '通り：' + '／'.join(f'{n}（{where(l)}「{l["t"][:16]}」）' for n, l in hit))
    lim = collections.defaultdict(set)
    for m in re.finditer(rf'先着\s*({NUM})\s*(施設|団体|校|園|組|名|人|件|社)', allt): lim[m.group(2)].add(m.group(1))
    if len(lim) > 1: add('表記', '注意', '「先着」の単位が ' + '・'.join(lim) + ' と分かれる。数え方を1つにする')
    for d in {x['dir'] for x in docs}:
        L = [l for l in lines if l['dir'] == d]; T = '\n'.join(b['t'] for b in joined(L))
        # 数字の矛盾：無料の数と有料の始まり
        for a in re.finditer(rf'先着\s*({NUM})\s*(施設|団体|校|園|組|名|人|件|社)', T):
            for b in re.finditer(rf'({NUM})\s*{a.group(2)}目(?:から|以降)', T):
                if int(b.group(1)) != int(a.group(1)) + 1: add('数字', 'NG', f'「{a.group(0)}」なのに「{b.group(0)}」（正しくは {int(a.group(1)) + 1}{a.group(2)}目から）')
        ns = {a.group(1) for a in re.finditer(rf'先着\s*({NUM})', T)}
        if len(ns) > 1: add('数字', 'NG', '先着の数が分かれる：' + '・'.join(sorted(ns)))
        # 時間：部品の長さと全体の長さ
        tot = [(int(a), int(b), l) for l in L for a, b in re.findall(r'(\d+)[〜～~ー-](\d+)分', l['t'])] + [(int(a), int(a), l) for l in L for a in re.findall(r'(?:上演|全体|所要)(?:時間)?[^\d]{0,4}(\d+)分', l['t'])]
        part = [(int(m.group(1)), l) for l in L if l['card'] is not None for m in re.finditer(r'(?<![〜～~ー\-\d時])(\d+)分(?![〜～~])', l['t']) if not any(l is t[2] for t in tot)]
        if tot and part:
            lo, hi, tl = tot[0]; s = sum(p for p, _ in part); n = len({l['card'] for l in L if l['cardp'] == part[0][1]['cardp']})
            if s > hi: add('数字', 'NG', f'内容の合計 {s}分 が、全体「{tl["t"][:18]}」を超える')
            elif n > 1 and max(p for p, _ in part) >= lo: p, l = max(part, key=lambda x: x[0]); add('数字', '注意', f'「{l["t"][:18]}」だけで {p}分。ほかに{n - 1}つの内容を組み合わせると、全体「{tl["t"][:18]}」に収まらない')
        # 進行の一覧（行の終わりが「40分」の形で3つ以上）の合計と、全体
        row = [(int(m.group(1)), l) for l in L if (m := re.search(r'(?<![〜～~ー\-\d時])(\d+)分$', l['t'])) and not re.search('全体|所要|上演時間|徒歩|歩いて|から', l['t'])]
        if len(row) > 2 and tot and re.search('全体|所要|上演', tot[-1][2]['t']):
            s, (lo, hi, tl) = sum(p for p, _ in row), tot[-1]
            if s > hi * 1.06 or s < lo * .94: add('数字', 'NG', f'一覧の合計 {"＋".join(str(p) for p, _ in row)}＝{s}分 が、「{tl["t"][:18]}」と合わない')
        # 開場・開演の順、曜日
        def tm(w):  # 「14時開演」のように時刻が直前に付くなら前を、そうでなければ「開演 14:00」の後ろを読む
            r = []
            for m in re.finditer(w, T):
                a = re.search(r'(\d{1,2})[:：時](?:(\d{2})分?)?\s*$', T[:m.start()]) or re.match(r'[^\d]{0,3}(\d{1,2})[:：時](\d{2})?', T[m.end():])
                if a: r.append(int(a.group(1)) * 60 + int(a.group(2) or 0))
            return r
        o, k = tm('開場'), tm('開演')
        if o and k and min(o) >= min(k): add('数字', 'NG', '開場が開演より遅いか同じ')
        yr = None
        for m in re.finditer(r'(?:(20\d\d)年|令和(\d+)年)?\s*(\d{1,2})[月/](\d{1,2})日?\s*[（(]([月火水木金土日])', T):
            y = int(m.group(1)) if m.group(1) else 2018 + int(m.group(2)) if m.group(2) else yr
            if y is None: ys = {int(x) for x in re.findall(r'(20\d\d)年', T)}; y = ys.pop() if len(ys) == 1 else None
            if y is None: add('数字', '注意', f'「{m.group(0)}」は年が書かれておらず、曜日を確かめられない'); continue
            yr = y
            try: w = '月火水木金土日'[datetime.date(y, int(m.group(3)), int(m.group(4))).weekday()]
            except ValueError: add('数字', 'NG', f'「{m.group(0)}」は存在しない日付'); continue
            if w != m.group(5): add('数字', 'NG', f'{y}年{m.group(3)}月{m.group(4)}日は（{w}）。紙面は（{m.group(5)}）')
        # 料金：同じ名前に違う金額
        pr = collections.defaultdict(set)
        for n, v in re.findall(rf'(一般|大人|高校生以下|中学生以下|小中高生|学生|前売|当日|個人|子ども|小学生)[^\d\n]{{0,6}}?({NUM})\s*円', T): pr[n].add(v)
        for n, v in pr.items():
            if len(v) > 1: add('数字', '注意', f'「{n}」の金額が分かれる：' + '・'.join(sorted(v)) + '円')
        # 同じ情報の重複（同じ面の中）
        for pg in {l['page'] for l in L}:
            B = joined([l for l in L if l['page'] == pg]); used = set()
            q = collections.defaultdict(list)
            for i, b in enumerate(B):
                for m in re.finditer(rf'{NUM}(?:[〜～~ー-]{NUM})?(?:分|円|名|人|施設|団体|歳)', b['t']): q[m.group(0)].append(i)
            for v, ix in q.items():
                ix = sorted(set(ix)); par = len({B[i]['card'] for i in ix}) == len(ix) and len({B[i]['cardp'] for i in ix}) == 1 and B[ix[0]]['cardp'] is not None
                if len(ix) > 1 and not par and not ok(v): a, b = [B[i]['t'] for i in sorted(set(ix))[:2]]; used.add((a, b)); add('重複', '注意', f'{where(dict(L[0], page=pg))}「{v}」が2か所：「{a[:18]}」と「{b[:18]}」。片方で足りないか')
            nz = lambda s: re.sub(r'[\s、。・（）()「」]', '', s)
            for i in range(len(B)):
                for j in range(i + 1, len(B)):
                    if B[i]['cardp'] is not None and B[i]['cardp'] == B[j]['cardp'] and B[i]['card'] != B[j]['card']: continue  # 並んだカードの同じ項目
                    a, b = [nz(re.sub(r'\S+@\S+|[\d-]{10,}|開場|開演|\d{1,2}[:：時]\d{0,2}', '', B[x]['t'])) for x in (i, j)]  # 連絡先は手順と問い合わせ先の両方に、同じ開演時刻は日ごとにあってよい
                    if (B[i]['t'], B[j]['t']) in used or min(len(a), len(b)) < 8: continue
                    s = max((a[x:x + 9] for x in range(max(1, len(a) - 8)) if a[x:x + 9] in b), key=len, default='')
                    if len(s) >= 8 and not ok(s) and not re.search('お問い合わせ|劇団|の会', s): add('重複', '注意', f'{where(dict(L[0], page=pg))} 同じ文「{s}…」が2か所')
    return F
def photo_checks(d, cfg, docs):
    from PIL import Image, ImageOps
    F = []; add = lambda c, lv, m: F.append(dict(code=c, lv=lv, msg=m)); reg = {p['out']: p for p in cfg.get('photos', [])}; mm = {}
    for doc in docs:
        for im in doc['imgs']:
            if im['src'] and not im['src'].endswith('.svg'): mm[im['src']] = max(mm.get(im['src'], (0, 0)), (im['w'], im['h']))
    for css in list(d.glob('*.css')) + [d / p for p in cfg['pages']]:
        for u in re.findall(r'url\(["\']?([^)"\']+\.(?:jpe?g|png|webp))', css.read_text('utf-8')): mm.setdefault(u, None)
    for f, size in mm.items():
        if not (d / f).exists(): add('写真', 'NG', f'{f} がない'); continue
        out = Image.open(d / f); ph = reg.get(f); size = size or (ph and ph['mm'])
        gps = lambda p: bool(Image.open(p).getexif().get_ifd(34853))
        if gps(d / f): add('写真', 'NG', f'{f} に撮影場所（位置情報）が残っている。prep で作り直す')
        if not ph or not ph.get('original'): add('写真', 'NG', f'{f} の元データが flyer.json の photos にない。拡大した画像かどうかを確かめられない'); continue
        if not size: add('写真', '注意', f'{f} の置く寸法が分からない（photos の mm に書く）'); continue
        if not orig(d, ph).exists(): add('写真', 'NG', f'{f} の元データ {ph["original"]} がない'); continue
        with Image.open(orig(d, ph)) as o0: W, H = o0.size; W, H = (H, W) if o0.getexif().get(274) in (5, 6, 7, 8) else (W, H)
        class S: size = (W, H)
        x0, y0, x1, y1 = crop_px(S, ph)
        real = lambda w, h: min(w / size[0], h / size[1]) * 25.4  # 置いた枠を埋める拡大率で計算
        src, now = real(x1 - x0, y1 - y0), real(*out.size)
        if out.width > (x1 - x0) * 1.02: add('写真', 'NG', f'{f} は {out.width}px だが、元の画素は {x1 - x0}px。拡大した画像（見かけ {now:.0f}dpi、実質 {src:.0f}dpi）')
        dpi = min(src, now)
        if dpi < 299.5: add('写真', 'NG' if dpi < 200 else '注意', f'{f} の実質 {dpi:.0f}dpi（元 {x1 - x0}px ÷ 幅{size[0]:.0f}mm）。300未満。300にするには横 {round(size[0] / 25.4 * 300)}px の元データ')
        else: add('写真', 'OK', f'{f} 実質 {dpi:.0f}dpi')
    for im in {i['src'] for doc in docs for i in doc['imgs']}:
        if im and im.endswith('.svg') and im.startswith('qr') and im not in {q['out'] for q in cfg.get('qr', [])}: add('QR', '注意', f'{im} の行き先が flyer.json の qr にない')
    return F
def measure(d, cfg):
    r = subprocess.run(['node', str(HERE / 'preflight.cjs'), 'measure', str(d)], capture_output=True, text=True)
    if r.returncode: die('原稿を開けない: ' + r.stderr[-400:])
    docs = json.loads(r.stdout)
    for x in docs:
        x['dir'] = Path(d).resolve().name; x['cfg'] = cfg
        for l in x['lines']: l['page'] = x['page']; l['dir'] = x['dir']
    return docs
def contrast(d, cfg):
    import math
    px = [math.ceil((s + 2 * cfg['bleed']) * 96 / 25.4) for s in cfg['size']]; F = []
    def one(p):
        r = subprocess.run(['node', str(HERE / 'color.cjs'), 'page', str(d / p), '--w', str(px[0]), '--h', str(px[1])], capture_output=True, text=True).stdout
        return [dict(code='色', lv='NG', msg=f'{p.replace(".html", "")} {l.strip()}') for l in r.splitlines() if l.strip().startswith('基準未満') and '（必要' in l] or ([] if '基準未満 0 件' in r else [dict(code='色', lv='注意', msg=f'{p} の色を測れなかった')])
    with ThreadPoolExecutor(2) as ex: return sum(ex.map(one, cfg['pages']), [])
def render(d, cfg, tmp):
    r = subprocess.run(['node', str(HERE / 'preflight.cjs'), 'render', str(d), str(tmp)], capture_output=True, text=True)
    if r.returncode: die('PDFにできない: ' + r.stderr[-400:])
def build(d, cfg, tmp, kind, out):
    from pypdf import PdfReader, PdfWriter, Transformation
    from pypdf.generic import RectangleObject
    B = cfg['bleed']; k = 72 / 25.4; w, h = [(s + 2 * B) * k for s in cfg['size']]; wr = PdfWriter()
    for i in range(len(cfg['pages'])):
        r = PdfReader(tmp / f'{kind}_{i}.pdf')
        if len(r.pages) != 1: die(f'{cfg["pages"][i]} が{len(r.pages)}ページになる')
        # 画面の1px未満が切り捨てられて端に0.1mmのすき間ができるので、左上を基準に0.06%だけ広げる
        p = r.pages[0]; p.add_transformation(Transformation().translate(0, -float(p.mediabox.height)).scale(1.0006).translate(0, h)); full = RectangleObject([0, 0, w, h]); trim = RectangleObject([B * k, B * k, w - B * k, h - B * k])
        p.mediabox = p.cropbox = p.bleedbox = full if kind == 'print' else trim; p.trimbox = trim; p.artbox = trim; wr.add_page(p)
    wr.add_metadata({'/Title': cfg['name'], '/Producer': 'flyer.py'}); wr.compress_identical_objects(); wr.write(str(out))
ALIAS = {'mplusrounded1c': 'roundedmplus1c'}  # Google Fonts の名前と、書体の中の名前が違うもの
def pdf_checks(cfg, f, kind):
    from pypdf import PdfReader
    import pypdfium2, cv2, numpy as np
    F = []; add = lambda c, lv, m: F.append(dict(code=c, lv=lv, msg=f'{f.name} {m}')); r = PdfReader(f); B = cfg['bleed']; want = [s + (2 * B if kind == 'print' else 0) for s in cfg['size']]
    if len(r.pages) != len(cfg['pages']): add('PDF', 'NG', f'{len(r.pages)}ページ（{len(cfg["pages"])}のはず）')
    fam = {s.split(':')[0].replace(' ', '').lower() for s in cfg.get('fonts', {}).values()}; names = set()
    for i, p in enumerate(r.pages):
        got = [float(p.mediabox.width) / 72 * 25.4, float(p.mediabox.height) / 72 * 25.4]
        if max(abs(a - b) for a, b in zip(got, want)) > .05: add('PDF', 'NG', f'{i + 1}ページ {got[0]:.2f}×{got[1]:.2f}mm（{want[0]}×{want[1]}mm のはず）')
        for o in ((p.get('/Resources') or {}).get('/Font') or {}).values():
            o = o.get_object(); q = o['/DescendantFonts'][0].get_object() if '/DescendantFonts' in o else o; n = str(o.get('/BaseFont', o.get('/Name', '?'))).split('+')[-1].lstrip('/')
            if o.get('/Subtype') == '/Type3': continue
            ds = q.get('/FontDescriptor'); names.add(n)
            if not ds or not any(x in ds.get_object() for x in ('/FontFile', '/FontFile2', '/FontFile3')): add('書体', 'NG', f'{n} が埋め込まれていない')
    for n in sorted(names):
        if fam and not any(n.lower().replace('-', '').startswith(x) or (x in ALIAS and n.lower().replace('-', '').startswith(ALIAS[x])) for x in fam): add('書体', 'NG', f'指定していない書体 {n} が混ざる（書体の読み込み失敗か、その書体にない字）')
    txt = unicodedata.normalize('NFKC', re.sub(r'\s', '', ''.join(p.extract_text() for p in r.pages))); nz = lambda s: unicodedata.normalize('NFKC', re.sub(r'\s', '', s))
    for s in cfg.get('must', []):
        if nz(s) not in txt: add('文言', 'NG', f'「{s}」がない')
    for s in cfg.get('ban', []):
        if nz(s) in txt: add('文言', 'NG', f'消したはずの「{s}」が残る')
    doc = pypdfium2.PdfDocument(str(f)); got = set(); det = cv2.QRCodeDetector()
    if kind == 'print':  # 塗り足しの端に、色の届かない細いすき間がないか
        for i, pg in enumerate(doc):
            a = np.array(pg.render(scale=600 / 72).to_pil().convert('RGB')).astype(int); m = round(1 / 25.4 * 600)
            for n, e, q in (('左', a[:, 1], a[:, m]), ('右', a[:, -2], a[:, -m]), ('上', a[1], a[m]), ('下', a[-2], a[-m])):
                if (np.abs(e - q).max(1) > 25).mean() > .5: add('PDF', 'NG', f'{i + 1}ページ {n}の端に、色の届かないすき間がある')
    if cfg.get('qr'):
        need = {q['url'] for q in cfg['qr']}
        def scan(im):
            try: okk, t, _, _ = det.detectAndDecodeMulti(im)
            except cv2.error: okk, t = False, []  # 水玉などを目印と取り違えると OpenCV が落ちる。分けた画像で読み直す
            return {x for x in (t if okk else []) if x}
        for z in (300, 200):  # 紙面全体で読めないときは、70mm角に区切って読む（紙面が広いと読み取り器がQRを見落とす）
            for pg in doc:
                if need <= got: break
                im = cv2.cvtColor(np.array(pg.render(scale=z / 72).to_pil().convert('RGB')), cv2.COLOR_RGB2GRAY); got |= scan(im); t = round(70 / 25.4 * z)
                for y in range(0, im.shape[0] - t // 2, t // 2):
                    for x in range(0, im.shape[1] - t // 2, t // 2):
                        if not need <= got and im[y:y + t, x:x + t].std() > 20: got |= scan(im[y:y + t, x:x + t])
        for q in cfg['qr']: add('QR', 'OK' if q['url'] in got else 'NG', f'{q["out"]} → ' + (q['url'] if q['url'] in got else '読み取れない、または行き先が違う' + (f'（読めたもの {"、".join(sorted(got))}）' if got else '')))
    return F
LOOK = ['写っている人・子どもの顔の了解', '写真の中の他人の作品（絵本・ポスター・キャラクター）', '無料や申込の条件（数・回数・交通費・期間）が一通りに読めるか', '電話・メール・日付・金額を、元の資料と1字ずつ照合', '言い回しの違う重複（点検は同じ数字・同じ文だけ見つける）']
def check(dirs, tmp=None, quiet=False, pdf=True, color=True):
    dirs = [Path(d) for d in dirs]; cfgs = [load(d) for d in dirs]; own = tmp is None; tmp = tmp or Path(tempfile.mkdtemp()); F = []
    with ThreadPoolExecutor(6) as ex:
        ms = [ex.submit(measure, d, c) for d, c in zip(dirs, cfgs)]; co = [ex.submit(contrast if color else lambda *_: [], d, c) for d, c in zip(dirs, cfgs)]
        def pdfs(i):
            t = tmp / str(i); t.mkdir(exist_ok=True); render(dirs[i], cfgs[i], t); o = t / '入稿用.pdf'; m = t / 'メール用.pdf'; build(dirs[i], cfgs[i], t, 'print', o); build(dirs[i], cfgs[i], t, 'mail', m)
            return pdf_checks(cfgs[i], o, 'print') + pdf_checks(cfgs[i], m, 'mail')
        ps = [ex.submit(pdfs if pdf else lambda _: [], i) for i in range(len(dirs))]; docs = [m.result() for m in ms]
        for i, (D, c) in enumerate(zip(docs, cfgs)):
            tag = f'[{dirs[i].resolve().name}] ' if len(dirs) > 1 else ''; G = []
            for x in D: G += [dict(f, msg=x['page'].replace('.html', '') + ' ' + f['msg']) for f in x['find']] + [dict(code='読込', lv='NG', msg=f'{x["page"]} が読めないもの: {m}') for m in x['miss']]
            G += photo_checks(dirs[i], c, D) + co[i].result() + ps[i].result(); F += [dict(f, msg=tag + f['msg']) for f in G]
    F += text_checks(sum(docs, []))
    seen = set(); F = [f for f in F if not ((f['code'], f['msg']) in seen or seen.add((f['code'], f['msg'])))]
    if own: shutil.rmtree(tmp)
    n = {k: sum(f['lv'] == k for f in F) for k in ('NG', '注意', 'OK')}
    rep = [f'点検 NG {n["NG"]}件・注意 {n["注意"]}件'] + [f'  [{f["lv"]}] {f["code"]}: {f["msg"]}' for k in ('NG', '注意', 'OK') for f in F if f['lv'] == k] + ['目で確かめること（機械では分からない）'] + ['  □ ' + x for x in LOOK]
    if not quiet: print('\n'.join(rep))
    return F, rep

# ---------- 書き出し ----------
def export(d, out, force):
    d = Path(d).resolve(); out = Path(out); cfg = load(d); name = cfg['name']; prep(d); tmp = Path(tempfile.mkdtemp())
    F, rep = check([d], tmp); ng = [f for f in F if f['lv'] == 'NG']
    if ng and not force: shutil.rmtree(tmp); die(f'NG {len(ng)}件。直してから書き出す（わざとなら原稿に data-ok、または --force）')
    out.mkdir(parents=True, exist_ok=True); t = tmp / '0'; B = cfg['bleed']; w, h = cfg['size']
    shutil.copy(t / '入稿用.pdf', out / f'{name}_入稿用_{w + 2 * B}x{h + 2 * B}mm.pdf'); shutil.copy(t / 'メール用.pdf', out / f'{name}_メール用.pdf')
    for i, p in enumerate(cfg['pages']): shutil.copy(t / f'page_{i}.png', out / f'{name}_見本_{i + 1}.png')
    (out / f'{name}_点検結果.txt').write_text('\n'.join(rep), 'utf-8')
    read = (HERE.parent / 'templates' / '編集のしかた.txt').read_text('utf-8').replace('{NAME}', name).replace('{SIZE}', f'{w + 2 * B}×{h + 2 * B}').replace('{BLEED}', str(B)).replace('{PAGES}', '・'.join(cfg['pages']))
    read = read.replace('{PHOTOS}', '\n'.join(f'・{p["out"]}：横{p["mm"][0]}×縦{p["mm"][1]}mm（{round(p["mm"][0] / 25.4 * 300)}×{round(p["mm"][1] / 25.4 * 300)}px 以上）' for p in cfg.get('photos', [])) or '・写真なし')
    # 編集用に入れるのは、原稿から実際に使うファイルだけ（元の写真は位置情報や了解前の顔があるので入れない）
    use = set(cfg['pages']) | {p['out'] for p in cfg.get('photos', [])} | {q['out'] for q in cfg.get('qr', [])} | {str(p.relative_to(d)) for g in ('*.css', '*.js') for p in d.glob(g)}
    for f in list(use):
        if f.endswith(('.html', '.css')): use |= {u for u in re.findall(r'(?:src=|href=|url\()["\']?([^"\')>]+)', (d / f).read_text('utf-8')) if (d / u).is_file()}
    with zipfile.ZipFile(out / f'{name}_編集用.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr(f'{name}/はじめに読んでください.txt', ('\ufeff' + read.replace('\r\n', '\n').replace('\n', '\r\n')).encode('utf-8'))
        for f in sorted(use): z.write(d / f, f'{name}/{f}')
        z.write(HERE.parent / 'templates' / 'OFL.txt', f'{name}/fonts/ライセンス_OFL.txt')
    shutil.rmtree(tmp); print('書き出し:'); [print(f'  {p.name}  {p.stat().st_size / 1024:.0f}KB') for p in sorted(out.iterdir())]
def main():
    a = sys.argv[1:]
    if len(a) < 2 or a[0] in ('-h', '--help'): print(__doc__); return
    if a[0] == 'new': new(a[1], [int(x) for x in a[a.index('--size') + 1].split('x')] if '--size' in a else None, int(a[a.index('--pages') + 1]) if '--pages' in a else 2, '--blank' in a)
    elif a[0] == 'prep': prep(a[1])
    elif a[0] == 'check': sys.exit(1 if any(f['lv'] == 'NG' for f in check(a[1:])[0]) else 0)
    elif a[0] == 'export': export(a[1], a[a.index('-o') + 1] if '-o' in a else Path(a[1]) / '書き出し', '--force' in a)
    else: print(__doc__)
if __name__ == '__main__': main()
