#!/usr/bin/env python3
"""flyer.py の点検が、実際にあった失敗を見つけるかの試験（仮の文言と仮の写真だけを使う）。
  python3 tests/flyer_check_test.py [--keep フォルダ]
1) ひな型のまま → 知らせが0件  2) 失敗を1つずつ入れた見本 → それぞれ見つける  3) 全部を1組に入れた見本 → 全部見つける"""
import sys, re, json, shutil, tempfile, subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'scripts')); import flyer
from PIL import Image
def sub(d, f, a, b):
    p = d / f; s = p.read_text('utf-8'); assert a in s, f'見本に「{a}」がない'; p.write_text(s.replace(a, b, 1), 'utf-8')
def cfg(d, fn): c = flyer.load(d); fn(c); (d / 'flyer.json').write_text(json.dumps(c, ensure_ascii=False), 'utf-8')
def css(f, t): return lambda d: sub(d, f, '</style>', t + '</style>')
def upscaled(d):  # 依頼主の元は小さいのに、拡大した写真を置いた
    s = Image.open(d / '仮の写真.jpg').resize((1000, 839)); s.save(d / '小さい元.jpg'); s.resize((2200, 1846)).save(d / 'photo.jpg'); cfg(d, lambda c: c['photos'][0].update(original='小さい元.jpg'))
def lowres(d): Image.open(d / '仮の写真.jpg').resize((1460, 1225)).save(d / '元.jpg'); cfg(d, lambda c: c['photos'][0].update(original='元.jpg')); flyer.prep(d)
def gps(d):
    im = Image.open(d / 'photo.jpg'); e = im.getexif(); e.get_ifd(34853).update({1: 'N', 2: (35.0, 0.0, 0.0), 3: 'E', 4: (135.0, 0.0, 0.0)}); im.save(d / 'photo.jpg', exif=e)
# 名前, 見つけるはずの印, 知らせに含まれるはずの語, 入れ方
CASES = [
 ('拡大した写真を高解像度と誤る', '写真', '拡大した画像', upscaled),
 ('写真が300dpiに足りない', '写真', '300未満', lowres),
 ('写真に位置情報が残る', '写真', '位置情報', gps),
 ('写真の元データが不明', '写真', '元データが', lambda d: cfg(d, lambda c: c['photos'][0].update(original=None))),
 ('文字が箱からはみ出す', 'はみ出し', '箱', lambda d: sub(d, 'back.html', 'メールまたはお電話で', '<span style="white-space:nowrap">メールまたはお電話でご連絡ください</span>')),
 ('文字が紙の端に寄りすぎる', '端', '紙の端', css('back.html', '.note{bottom:5mm!important}')),
 ('文を足して下の帯に入り込む', '隠れ', '下に隠れる', lambda d: sub(d, 'back.html', '<ul>', '<ul>' + '<li><b>2024年6月</b><span>まちの朗読会</span></li>' * 5)),
 ('見出しと番号の丸が重なる', '重なり', 'お申し込みの流れ', css('back.html', '.steps4{margin-top:-1mm!important}')),
 ('枠の線が番号の上を通る', '重なり', '枠', css('back.html', '.st .n{z-index:auto!important;}')),
 ('丸バッジの字が円ぎりぎり', '円', '円の半径', lambda d: (sub(d, 'front.html', '先着4施設</span>', '市内先着4施設まで</span>'), sub(d, 'back.html', '先着4施設まで</span>', '先着4施設まで</span>'))),
 ('数字だけ残る短い行', '短い行', '歓迎します', lambda d: sub(d, 'back.html', '謝礼の額はご予算に合わせてご相談させてください。', '少人数の施設からのお申し込みも<br>歓迎します。')),
 ('全角と半角の空白が混ざる', '空白', '混ざる', lambda d: sub(d, 'back.html', '見本 花子', '見本　花子')),
 ('同じ言い回しで空白の有無が違う', '空白', '空白の有無', lambda d: sub(d, 'back.html', 'ご相談ください。日程', 'くわしくは うら面へ。日程')),
 ('札と一覧に同じ情報', '重複', '30〜45分', lambda d: sub(d, 'front.html', '（内容はご相談のうえ決めます）', '時間の目安 30〜45分')),
 ('部品の時間と全体の時間が合わない', '数字', '収まらない', lambda d: sub(d, 'front.html', '15分ほど', '30分ほど')),
 ('先着の数と有料の始まりが合わない', '数字', '5施設目から', lambda d: sub(d, 'back.html', '5施設目からは', '4施設目からは')),
 ('QRが右の余白からはみ出す', '余白', 'qr_site', css('back.html', '.qrs{position:relative;left:6mm}')),
 ('元データの代わりに拡大した加工後を使う', '写真', '拡大した画像', lambda d: (Image.open(d / '仮の写真.jpg').resize((1000, 839)).save(d / '小.jpg'), Image.open(d / '小.jpg').resize((2200, 1846)).save(d / '加工.png'), Image.open(d / '加工.png').save(d / 'photo.jpg'), cfg(d, lambda c: c['photos'][0].update(original='小.jpg', edited='加工.png')))),
 ('進行の合計と全体が合わない', '数字', '合わない', lambda d: (sub(d, 'front.html', '30〜45分', '30〜45人'), sub(d, 'back.html', '<ul>', '<ul><li><b>第1部</b><span>40分</span></li><li><b>休憩</b><span>10分</span></li><li><b>第2部</b><span>55分</span></li>'), sub(d, 'back.html', '参加した方の声', '全体で約90分'))),
 ('紙面の寸法を間違える', '寸法', '.page', css('back.html', '.page{width:218mm}')),
 ('開場が開演より遅い', '数字', '開場', lambda d: sub(d, 'back.html', 'はじめての演劇教室（全', '演劇教室 14時30分開場 14時開演（全')),
 ('曜日が違う', '数字', '日は（', lambda d: sub(d, 'back.html', '夏の野外劇（港の公園）', '夏の野外劇 2026年8月8日（日）')),
 ('QRの行き先が違う', 'QR', '行き先が違う', lambda d: __import__('segno').make('https://example.org/old').save(str(d / 'qr_site.svg'), border=2, scale=4)),
 ('書体の読み込み失敗', '読込', 'ZenMaru700', lambda d: (d / 'fonts/ZenMaru700.ttf').unlink()),
 ('書体を読む前に枠を描く', '読込', 'whenReady', lambda d: (sub(d, 'back.html', 'whenReady(()=>{', '{'), sub(d, 'back.html', '\n});\n</script>', '\n}\n</script>'))),
 ('消したはずの文言が残る', '文言', '残る', lambda d: cfg(d, lambda c: c.update(ban=['野外劇']))),
 ('電話番号が抜ける', '文言', 'がない', lambda d: cfg(d, lambda c: c.update(must=['111-1111-1111']))),
 ('文字と地の色が近い', '色', '基準未満', css('back.html', '.hist li b{color:var(--or)!important}')),
]
# 2種を並べて初めて分かる違い（もう1種のほうに入れる）
PAIR = [('2種で呼び方が違う（保育園／保育所）', '表記', '保育園', lambda d: sub(d, 'back.html', '市内の保育所', '市内の保育園')),
 ('2種で単位が違う（団体／施設）', '表記', '単位', lambda d: (sub(d, 'back.html', '先着4施設まで', '先着4団体まで'), sub(d, 'back.html', '5施設目から', '5団体目から')))]
hit = lambda F, code, word: [f for f in F if f['lv'] != 'OK' and f['code'] == code and word in f['msg']]
def main():
    keep = Path(sys.argv[sys.argv.index('--keep') + 1]) if '--keep' in sys.argv else None; root = Path(tempfile.mkdtemp()); base = root / 'よい見本'; flyer.new(base); bad = []
    def mk(name, *fns):
        d = root / re.sub(r'[／（）]', '_', name); shutil.copytree(base, d); [fn(d) for fn in fns]; return d
    good, _ = flyer.check([base], quiet=True); g = [f for f in good if f['lv'] != 'OK']; print(f'よい見本の知らせ: {len(g)}件（0のはず）'); [print('   ', f) for f in g]
    ok2 = mk('正しいのに紛らわしい', lambda d: sub(d, 'back.html', '夏の野外劇（港の公園）', '夏の野外劇 14時開演13時30分開場')); g2 = [f for f in flyer.check([ok2], quiet=True, pdf=False, color=False)[0] if f['lv'] != 'OK']; print(f'正しいのに紛らわしい書き方: {len(g2)}件（0のはず）', *g2); g += g2
    def one(c): return c, flyer.check([mk(c[0], c[3])], quiet=True, pdf=c[1] in ('QR', '文言'), color=c[1] == '色')[0]
    def two(c): return c, flyer.check([base, mk(c[0], c[3])], quiet=True, pdf=False, color=False)[0]
    with ThreadPoolExecutor(3) as ex: res = list(ex.map(one, CASES)) + list(ex.map(two, PAIR))
    n = 0
    for (name, code, word, _), F in res:
        h = hit(F, code, word); n += bool(h); print(('見つけた ' if h else '見逃した ') + name + (f' → {h[0]["msg"][:70]}' if h else '')); extra = [f for f in F if f['lv'] != 'OK' and f not in h]
        if not h: bad.append(name); [print('      出た知らせ:', f['code'], f['msg'][:80]) for f in extra]
    # 全部を1組に（両立しないものは、うら面・もう1種へ分ける）
    skip = {'写真が300dpiに足りない', '写真の元データが不明', '写真に位置情報が残る', '進行の合計と全体が合わない', '元データの代わりに拡大した加工後を使う', '書体の読み込み失敗', '書体を読む前に枠を描く'}
    d = mk('全部入り', *[c[3] for c in CASES if c[0] not in skip]); gps(d); e = mk('全部入りの相方', *[c[3] for c in PAIR])
    F = flyer.check([d, e], quiet=True)[0]; want = [c for c in CASES if c[0] not in skip] + PAIR + [c for c in CASES if c[0] == '写真に位置情報が残る']; m = [c[0] for c in want if not hit(F, c[1], c[2])]
    print(f'1つずつ: {n}/{len(res)}　全部入り: {len(want) - len(m)}/{len(want)}' + (f'　見逃し {m}' if m else ''))
    if keep: shutil.copytree(root, keep, dirs_exist_ok=True)
    shutil.rmtree(root); sys.exit(1 if g or bad or m else 0)
if __name__ == '__main__': main()
