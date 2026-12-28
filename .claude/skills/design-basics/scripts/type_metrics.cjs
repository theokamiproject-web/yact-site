// 文字組みと余白の数値を測る（HTMLを開いて計測。印刷物もHTML/SVGで組んだものなら使える）
// 使い方: node type_metrics.cjs page.html --body "p" [--w 390 --h 844] [--root "body"]
// 出すもの: 本文の文字サイズ・行間(em)・行長(字)、ジャンプ率、使っている文字サイズの種類、
//           縦の間隔の種類と8の倍数かどうか、紙面端からの余白（上下左右）
// 注意: 間隔はSVGの中を数えない。紙面端からの余白は「文字・画像の端」から測る（罫や面の端ではない）ので、罫で始まる柱があると天が版面より大きく出る
const { chromium } = require('playwright'); const path = require('path');
const a = process.argv.slice(2); const file = a[0];
const opt = k => { const i = a.indexOf('--' + k); return i < 0 ? null : a[i + 1]; };
const W = +(opt('w') || 390), H = +(opt('h') || 844), bodySel = opt('body') || 'p', root = opt('root') || 'body';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto('file://' + path.resolve(file)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const r = await p.evaluate(([bodySel, root]) => {
    const vis = e => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const textEls = [...document.querySelectorAll(root + ' *')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const sizes = {}; textEls.forEach(e => { const f = Math.round(parseFloat(getComputedStyle(e).fontSize)); const n = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join('').length; sizes[f] = (sizes[f] || 0) + n; });
    const body = [...document.querySelectorAll(bodySel)].filter(vis).map(e => { const s = getComputedStyle(e); const f = parseFloat(s.fontSize); const lh = s.lineHeight === 'normal' ? f * 1.2 : parseFloat(s.lineHeight); const ls = s.letterSpacing === 'normal' ? 0 : parseFloat(s.letterSpacing); const w = e.getBoundingClientRect().width; const vert = s.writingMode.startsWith('vertical'); const len = vert ? e.getBoundingClientRect().height : w; const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter(q => q.width > 1); const lastTop = Math.max(...rs.map(q => vert ? -q.left : q.top)); const last = rs.filter(q => (vert ? -q.left : q.top) >= lastTop - 2).reduce((t, q) => t + (vert ? q.height : q.width), 0) / (f + ls); return { f, gap: (lh - f) / f, chars: len / (f + ls), ls: ls / f, align: s.textAlign, last, txt: e.textContent.trim().slice(0, 8) }; });
    // 縦の間隔：同じ親の中で、隣り合うブロックの下端→上端
    const gaps = []; [document.querySelector(root), ...document.querySelectorAll(root + ' *')].filter(par => !par.closest('svg')).forEach(par => { const kids = [...par.children].filter(vis).filter(k => getComputedStyle(k).position !== 'absolute' && getComputedStyle(k).position !== 'fixed'); for (let i = 1; i < kids.length; i++) { const g = Math.round(kids[i].getBoundingClientRect().top - kids[i - 1].getBoundingClientRect().bottom); if (g > 0 && g < 400) gaps.push(g); } });
    const all = textEls.map(e => e.getBoundingClientRect()); const doc = document.documentElement; const pageH = () => { const bs = getComputedStyle(document.body); return /hidden|clip/.test(bs.overflow + bs.overflowY) ? document.body.getBoundingClientRect().height : doc.scrollHeight; }; // 紙の外へはみ出す装飾（overflow:hidden で切る）を紙の高さに数えない
    const ext = { l: Math.min(...all.map(q => q.left)), r: doc.clientWidth - Math.max(...all.map(q => q.right)), t: Math.min(...all.map(q => q.top + scrollY)), b: pageH() - Math.max(...all.map(q => q.bottom + scrollY)) };
    return { sizes, body, gaps, ext };
  }, [bodySel, root]);
  await b.close();
  const sz = Object.keys(r.sizes).map(Number).sort((x, y) => x - y);
  const bf = r.body.length ? r.body[0].f : sz[0];
  const avg = k => r.body.reduce((s, x) => s + x[k], 0) / Math.max(1, r.body.length);
  const out = [];
  out.push(`文字サイズの種類: ${sz.length}（${sz.join(' / ')}px）` + (sz.length > 5 ? '  ← 5種類を超えると散らかる。役割ごとに4〜5種類へ' : ''));
  // 見た目の段階：小さい方から、1.15倍未満の差を同じ段階にまとめる（ウェブは一度きりの要素で種類が増えるため、段階で見る）
  const lv = []; for (const x of sz) { const L = lv[lv.length - 1]; if (L && x < L[0] * 1.15) L.push(x); else lv.push([x]); }
  out.push(`見た目の段階: ${lv.length}（${lv.map(L => L.length > 1 ? L[0] + '–' + L[L.length - 1] : L[0]).join(' / ')}px）` + (lv.length > 6 ? '  ← 6段階超。役割を整理する' : lv.length > 5 ? '  ← 6段階：ウェブなら許容、印刷なら5以内に' : ''));
  out.push(`ジャンプ率（最大÷本文）: ${(sz[sz.length - 1] / bf).toFixed(1)}倍` + ((sz[sz.length - 1] / bf) < 2.5 ? '  ← 低い（落ち着く／平板）。主役を立てたいなら4倍以上' : ''));
  const steps = sz.map((s, i) => i ? (s / sz[i - 1]).toFixed(2) : null).filter(Boolean);
  out.push(`隣り合うサイズの比: ${steps.join(', ')}` + (steps.some(s => s < 1.15) ? '  ← 1.15未満の差は「違う大きさ」に見えず誤差に見える' : ''));
  if (r.body.length) {
    out.push(`本文: ${bf}px、行間 ${avg('gap').toFixed(2)}em（行送り ${(1 + avg('gap')).toFixed(2)}）、行長 約${Math.round(avg('chars'))}字、字間 ${avg('ls').toFixed(2)}em、揃え ${r.body[0].align}`);
    if (avg('gap') < 0.5) out.push('  ← 行間が二分（0.5em）未満。JLReqの範囲外で詰まって見える');
    if (avg('gap') > 1.0) out.push('  ← 行間が全角（1em）超。行がばらけて見える（見出し・短文の演出なら可）');
    if (avg('chars') > 40) out.push('  ← 横組で40字超。JLReqは横組35字程度・最大40字');
    r.body.filter(x => x.last < 2.5).forEach(x => out.push('  ← 段落の最終行が' + Math.round(x.last) + '字だけ（「' + x.txt + '…」）。1〜2字の行は避ける。CSSなら text-wrap:pretty、印刷なら行長か文言を変える'));
    if (avg('chars') < 10) out.push('  ← 10字未満。新聞でも11〜12字。短すぎて読みにくい');
  }
  const gs = [...new Set(r.gaps)].sort((x, y) => x - y);
  const off8 = gs.filter(g => g % 4);
  out.push(`縦の間隔の種類: ${gs.length}（${gs.join(', ')}px）` + (off8.length ? `  ← 4の倍数でない: ${off8.join(', ')}` : '') + (gs.length > 6 ? '  ← 段階が多い。3〜4段階（例 8/24/64）に' : '') + (gs.length && gs.length < 3 ? '  ← 間隔が1〜2種類だけ＝等間隔の疑い。グループが見えないかを目で確認（このスクリプトは隣り合う要素の間しか測らない）' : ''));
  const gl = []; for (const x of gs.filter(g => g >= 4)) { const L = gl[gl.length - 1]; if (L && x < L[0] * 1.3) L.push(x); else gl.push([x]); }
  out.push(`間隔の段階（4px未満を除き、1.3倍未満の差をまとめる）: ${gl.length}（${gl.map(L => L.length > 1 ? L[0] + '–' + L[L.length - 1] : L[0]).join(' / ')}px）` + (gl.length > 6 ? '  ← 段階が多い' : ''));
  out.push(`紙面端からの余白 上${Math.round(r.ext.t)} 右${Math.round(r.ext.r)} 下${Math.round(r.ext.b)} 左${Math.round(r.ext.l)}px`);
  console.log(out.join('\n'));
})();
