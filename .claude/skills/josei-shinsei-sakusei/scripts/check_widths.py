"""Excel様式の1行1セルの記述欄が、セル幅からはみ出さないかを全角換算の幅で調べる／折り返し案を出す。
全角=1、半角=0.5で数える（MS Pゴシック等の比例書体なので目安。最後は必ずPDFを画像にして目視する）。
usage:
  python3 check_widths.py file.xlsx "シート名" C191:C201 41      # 各行の幅を表示し、超過行に印
  python3 check_widths.py --wrap 41 "長い本文……"                  # 41幅で行分けした案を出す（句読点・閉じ括弧は行頭に置かない）
"""
import sys, re, unicodedata
def w(s): return sum(1 if unicodedata.east_asian_width(c) in 'WFA' else 0.5 for c in s or '')
def wrap(text, maxw):
    toks = re.findall(r'[A-Za-z0-9.,:()／%]+|.', text); lines, cur = [], ''
    for t in toks:
        if cur and w(cur + t) > maxw and t not in '、。）」』':
            lines.append(cur); cur = t
        else:
            cur += t
    return lines + ([cur] if cur else [])
if sys.argv[1] == '--wrap':
    mx = float(sys.argv[2])
    for l in wrap(sys.argv[3], mx): print(f'{w(l):5} {l}')
    sys.exit()
import openpyxl
from openpyxl.utils import range_boundaries
path, sheet, rng, mx = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
ws = openpyxl.load_workbook(path)[sheet]
c1, r1, c2, r2 = range_boundaries(rng); over = 0
for r in range(r1, r2 + 1):
    for c in range(c1, c2 + 1):
        cell = ws.cell(r, c); v = cell.value if isinstance(cell.value, str) else ''
        flag = '  ← 超過' if w(v) > mx else ''; over += bool(flag)
        print(f'{cell.coordinate:6} {w(v):5} {v}{flag}')
print(f'超過 {over} 行（上限 {mx}）')
sys.exit(1 if over else 0)
