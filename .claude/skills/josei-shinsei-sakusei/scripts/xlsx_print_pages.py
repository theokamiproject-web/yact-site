"""助成申請書のExcel様式を「様式どおりのページ割り」で印刷用PDFにする。
LibreOfficeは fitToPage＋fitToHeight=N だと手動改ページを無視してページ割りがずれる。
そこで、対象シートだけ残し、横幅だけ1ページに合わせ（fitToHeight=0）、様式の改ページ行を明示する。
usage: python3 xlsx_print_pages.py in.xlsx "シート名" out_dir 52,104,156
  52,104,156 = 各ページの最終行（次ページの見出し「No.2」などの直前の行）
出力: out_dir/<元名>_印刷用.xlsx と .pdf。各ページ先頭の1行を表示するので、No.1〜No.N で始まっているか確認する。
"""
import sys, os, subprocess
import openpyxl
from openpyxl.worksheet.pagebreak import Break, RowBreak
src, sheet, out_dir, breaks = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
os.makedirs(out_dir, exist_ok=True)
wb = openpyxl.load_workbook(src)
if sheet not in wb.sheetnames: sys.exit(f'シートがない: {sheet} / {wb.sheetnames}')
for n in wb.sheetnames:
    if n != sheet: del wb[n]
ws = wb[sheet]
ws.sheet_properties.pageSetUpPr.fitToPage = True
ws.page_setup.fitToWidth = 1
ws.page_setup.fitToHeight = 0
ws.row_breaks = RowBreak()
for b in breaks.split(','):
    ws.row_breaks.append(Break(id=int(b)))
base = os.path.splitext(os.path.basename(src))[0] + '_印刷用'
xo = os.path.join(out_dir, base + '.xlsx'); wb.save(xo)
subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', out_dir, xo],
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
pdf = os.path.join(out_dir, base + '.pdf')
if not os.path.exists(pdf): sys.exit('PDF変換に失敗（soffice）')
info = subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout
pages = int([l for l in info.splitlines() if l.startswith('Pages')][0].split()[-1])
expect = len(breaks.split(',')) + 1
print(f'{pdf}\nページ数: {pages}（想定 {expect}）' + ('' if pages == expect else '  ← 不一致'))
for i in range(1, pages + 1):
    t = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), '-layout', pdf, '-'], capture_output=True, text=True).stdout
    first = next((l.strip() for l in t.splitlines() if l.strip()), '')
    print(f'  p{i}: {first[:60]}')
