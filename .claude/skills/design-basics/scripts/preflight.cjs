// チラシのHTMLを開いて、行・図形の位置を測る／PDF・画像に書き出す。flyer.py から呼ぶ（単独でも動く）
// 使い方: node preflight.cjs measure 原稿フォルダ        … 測った結果をJSONで出す
//         node preflight.cjs render 原稿フォルダ 出力先   … ページごとの print_N.pdf・mail_N.pdf・page_N.png
// 位置の単位は mm（塗り足し込みの紙面の左上が0）。わざと重ねる要素は data-ok="overlap"、わざと短い行は data-ok="line" を付ける
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const [, , cmd, dir, out] = process.argv; const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'flyer.json'), 'utf8'));
const B = cfg.bleed, PW = cfg.size[0] + 2 * B, PH = cfg.size[1] + 2 * B, PX = 96 / 25.4;
async function open(b, page, scale = 1) {
  const p = await b.newPage({ viewport: { width: Math.ceil(PW * PX), height: Math.ceil(PH * PX) }, deviceScaleFactor: scale });
  const miss = []; p.on('requestfailed', r => miss.push(decodeURI(r.url()).split('/').pop()));
  p.on('pageerror', e => miss.push('スクリプトの誤り: ' + e.message));
  return [p, miss, async () => {
    await p.goto('file://' + encodeURI(path.resolve(dir, page)));
    await p.evaluate(() => document.fonts.ready);
    // whenReady を使う原稿は描き終わりの印を待つ。使わない原稿は少し待つ
    if (await p.evaluate(() => typeof whenReady === 'function')) await p.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 6000 }).catch(() => {});
    else await p.waitForTimeout(500);
  }];
}
function measure([W, H, PX]) {
  const mm = v => v / PX, out = { lines: [], find: [] };
  // 回転だけを外して測る（回した文字は外接の箱が大きく出るため）
  document.querySelectorAll('body *').forEach(e => { if (e.closest('svg')) return; const t = getComputedStyle(e).transform; if (t && t !== 'none') { const m = new DOMMatrix(t); if (Math.abs(m.b) > .001) e.style.transform = 'none'; } });
  const root = document.querySelector('.page') || document.body, R0 = root.getBoundingClientRect();
  const vis = e => { const s = getComputedStyle(e), q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .05 && q.width > 0 && q.height > 0; };
  const alpha = c => { const m = c.match(/[\d.]+/g) || []; return m.length > 3 ? +m[3] : (c === 'transparent' ? 0 : 1); };
  const inline = e => /^(inline|contents|ruby)/.test(getComputedStyle(e).display) && getComputedStyle(e).display !== 'inline-block' && !/flex|grid/.test(getComputedStyle(e.parentElement).display);
  const blockOf = e => { while (e !== root && inline(e)) e = e.parentElement; return e; };
  const id = e => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (e.className && typeof e.className === 'string') s += '.' + e.className.trim().split(/\s+/).join('.'); return s; };
  const cardOf = e => { while (e && e !== root) { const p = e.parentElement; if (p && !/^(DT|DD|P|H\d|SPAN|FIGURE|BR)$/.test(e.tagName) && [...p.children].filter(c => c.tagName === e.tagName && c.className === e.className && (e.className || e.tagName === 'LI')).length > 1) return e; e = p; } return null; };
  const keys = new Map(), key = e => { if (!e) return null; if (!keys.has(e)) keys.set(e, keys.size); return keys.get(e); };
  const blocks = new Map();
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    const pe = n.parentElement; if (!n.textContent.trim() || pe.closest('svg,script,style') || !vis(pe)) continue;
    const bl = blockOf(pe); if (!blocks.has(bl)) blocks.set(bl, []);
    const fs = parseFloat(getComputedStyle(pe).fontSize), r = document.createRange();
    for (let i = 0; i < n.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(); if (q.width < .01 || q.height < .01) continue; blocks.get(bl).push({ c: n.textContent[i].replace(/[\n\t]/, ' '), q, fs }); }
  }
  for (const [bl, chars] of blocks) {
    const vert = /vertical/.test(getComputedStyle(bl).writingMode); const L = [];
    for (const ch of chars) {
      const c = vert ? ch.q.left + ch.q.width / 2 : ch.q.top + ch.q.height / 2, last = L[L.length - 1];
      // 前の行に、中心が文字の半分以内で並ぶなら同じ行
      if (last && Math.abs(last.c - c) < Math.max(last.fs, ch.fs) * .55) { last.ch.push(ch); if (ch.fs > last.fs) { last.fs = ch.fs; } } else L.push({ c, fs: ch.fs, ch: [ch] });
    }
    const card = cardOf(bl);
    L.forEach((l, i) => {
      const t = l.ch.map(x => x.c).join('').replace(/^ +| +$/g, ''); if (!t) return; const s = l.ch.filter(x => x.c !== ' ');
      // 字の見た目の箱：行の高さ方向は文字サイズの0.86倍に絞る（上下の空きを除く）
      const box = s.map(x => { const k = x.fs * .43, cx = x.q.left + x.q.width / 2, cy = x.q.top + x.q.height / 2; return vert ? [cx - k, x.q.top, cx + k, x.q.bottom] : [x.q.left, cy - k, x.q.right, cy + k]; });
      const b = [Math.min(...box.map(q => q[0])), Math.min(...box.map(q => q[1])), Math.max(...box.map(q => q[2])), Math.max(...box.map(q => q[3]))];
      out.lines.push({ t, b, el: bl, id: id(bl), blk: key(bl), i, n: L.length, vert, fs: l.fs, card: key(card), cardp: card ? key(card.parentElement) : null, ok: (bl.closest('[data-ok]') || { dataset: { ok: '' } }).dataset.ok, sec: key(bl.closest('section,header,footer,.band,.abs')) });
    });
  }
  const add = (code, lv, msg) => out.find.push({ code, lv, msg });
  const bgOf = s => alpha(s.backgroundColor) > .02 || s.backgroundImage !== 'none';
  const SAFE = window.__safe;
  for (const l of out.lines) {
    const [x0, y0, x1, y1] = l.b.map((v, k) => mm(v - (k % 2 ? R0.top : R0.left)));
    l.mm = [x0, y0, x1, y1].map(v => +v.toFixed(1));
    const d = Math.min(x0, y0, W - x1, H - y1);
    if (d < SAFE - .1) add('端', 'NG', `「${l.t.slice(0, 16)}」が紙の端まで ${(d - window.__bleed).toFixed(1)}mm（仕上がり線から ${SAFE - window.__bleed}mm 以上あける）`);
    // 箱からのはみ出し：いちばん近い、地色・枠・手描きの枠・切り抜きを持つ祖先と比べる
    let e = l.el, abs = false, rad = false;
    while (e && e !== root) {
      const s = getComputedStyle(e), q = e.getBoundingClientRect(), bord = ['Top', 'Right', 'Bottom', 'Left'].filter(k => parseFloat(s['border' + k + 'Width']) >= 1 && s['border' + k + 'Style'] !== 'none').length === 4;
      if (bgOf(s) || bord || e.querySelector(':scope > svg.rough') || (s.overflow !== 'visible')) {
        if (abs && !(l.b[0] >= q.left && l.b[2] <= q.right && l.b[1] >= q.top && l.b[3] <= q.bottom)) break; // 箱の外に置いた札・見出し
        const o = Math.max(q.left - l.b[0], q.top - l.b[1], l.b[2] - q.right, l.b[3] - q.bottom);
        const circle = parseFloat(s.borderTopLeftRadius) >= (s.borderTopLeftRadius.includes('%') ? 45 : q.width * .45) && Math.abs(q.width - q.height) < q.width * .1;
        if (circle) {
          const cx = q.left + q.width / 2, cy = q.top + q.height / 2, k = Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([a, b]) => Math.hypot(l.b[a] - cx, l.b[b] - cy))) / (q.width / 2);
          if (k > .9 && !/circle/.test(l.ok)) add('円', 'NG', `「${l.t.slice(0, 16)}」が円の半径の ${Math.round(k * 100)}% まで届く（90%以内に。円を ${Math.ceil(mm(q.width) * k / .86)}mm 以上にするか字を小さく）`);
        } else if (o > 1.2) add('はみ出し', 'NG', `「${l.t.slice(0, 16)}」が箱 ${id(e)} から ${mm(o).toFixed(1)}mm はみ出す`);
        break;
      }
      if (/absolute|fixed/.test(s.position)) abs = true;
      e = e.parentElement;
    }
  }
  // 文字どうし・文字と小さな図形の重なり
  const inter = (a, b) => [Math.min(a[2], b[2]) - Math.max(a[0], b[0]), Math.min(a[3], b[3]) - Math.max(a[1], b[1])];
  for (let i = 0; i < out.lines.length; i++) for (let j = i + 1; j < out.lines.length; j++) {
    const a = out.lines[i], b = out.lines[j]; if (/overlap/.test(a.ok + b.ok)) continue; const [w, h] = inter(a.b, b.b);
    if (w > 1.5 && h > 1.5) add('重なり', 'NG', `文字どうし「${a.t.slice(0, 14)}」と「${b.t.slice(0, 14)}」が重なる（${mm(w).toFixed(1)}×${mm(h).toFixed(1)}mm）`);
  }
  const shapes = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') && vis(e) && !/overlap/.test((e.closest('[data-ok]') || { dataset: { ok: '' } }).dataset.ok)).map(e => { const s = getComputedStyle(e), q = e.getBoundingClientRect(); return { e, s, b: [q.left, q.top, q.right, q.bottom], big: mm(Math.max(q.width, q.height)) }; })
    .filter(o => o.big <= 45 && (o.e.tagName === 'IMG' || bgOf(o.s)));
  for (const o of shapes) for (const l of out.lines) {
    if (o.e.contains(l.el) || l.el.contains(o.e) || /overlap/.test(l.ok)) continue;
    // 同じ小さな箱の中の下地（カードの中の丸など）は、文字と重なったときだけ
    const [w, h] = inter(o.b, l.b); if (w > .6 && h > .6) add('重なり', 'NG', `図形 ${id(o.e)} と文字「${l.t.slice(0, 16)}」が重なる（${mm(w).toFixed(1)}×${mm(h).toFixed(1)}mm）`);
  }
  // ほかの要素の下に隠れた文字（増やした文が下の帯に入り込む、など）
  for (const l of out.lines) {
    if (/overlap/.test(l.ok)) continue; const y = (l.b[1] + l.b[3]) / 2;
    for (const f of [.15, .5, .85]) {
      const x = l.b[0] + (l.b[2] - l.b[0]) * f, top = document.elementsFromPoint(x, l.vert ? l.b[1] + (l.b[3] - l.b[1]) * f : y); let hit = null;
      for (const e of top) { if (e === l.el || l.el.contains(e) || e.contains(l.el)) break; const s = getComputedStyle(e); if (e.closest('svg') ? s.fill !== 'none' && e.tagName !== 'svg' : (bgOf(s) || e.tagName === 'IMG')) { hit = e; break; } }
      if (hit) { add('隠れ', 'NG', `「${l.t.slice(0, 16)}」が ${id(hit)} の下に隠れる`); break; }
    }
  }
  // 手描きの枠の線が、枠に重ねた文字の上を通る
  root.querySelectorAll('svg.rough').forEach(v => { const E = v.parentElement; if (v.querySelectorAll('path[fill="none"]').length !== 1 || (v.querySelector('path[fill="none"]').getAttribute('d').match(/M/g) || []).length !== 4) return; const q = E.getBoundingClientRect();
    for (const l of out.lines) {
      if (/overlap/.test(l.ok)) continue; const [x0, y0, x1, y1] = l.b, ix = x1 > q.left + 2 && x0 < q.right - 2, iy = y1 > q.top + 2 && y0 < q.bottom - 2;
      if (!((ix && [q.top, q.bottom].some(y => y0 + 2 < y && y1 - 2 > y)) || (iy && [q.left, q.right].some(x => x0 + 2 < x && x1 - 2 > x)))) continue;
      let e = l.el, up = false; while (e && e !== root && e !== E) { const z = parseInt(getComputedStyle(e).zIndex); if (z > 0 && bgOf(getComputedStyle(e))) up = true; e = e.parentElement; }
      if (!up) add('重なり', 'NG', `枠 ${id(E)} の線が「${l.t.slice(0, 16)}」の上を通る（文字の側に地色と z-index を付ける）`);
    } });
  // 版面の左右の余白から出た字・小さな図（QRなど）。flyer.json の margin（仕上がり線からのmm）と比べる
  if (window.__margin != null) {
    const M = window.__margin + window.__bleed, seenM = new Set();
    const over = (x0, x1) => Math.max(M - x0, x1 - (W - M));
    for (const l of out.lines) if (!/margin/.test(l.ok) && over(l.mm[0], l.mm[2]) > 1) add('余白', '注意', `「${l.t.slice(0, 16)}」が左右の余白（${window.__margin}mm）から ${over(l.mm[0], l.mm[2]).toFixed(1)}mm 出る`);
    for (const o of shapes) if (o.e.tagName === 'IMG' && !/margin/.test((o.e.closest('[data-ok]') || { dataset: { ok: '' } }).dataset.ok)) { const v = over(mm(o.b[0] - R0.left), mm(o.b[2] - R0.left)); if (v > 1) add('余白', '注意', `図形 ${o.e.getAttribute('src') || id(o.e)} が左右の余白（${window.__margin}mm）から ${v.toFixed(1)}mm 出る`); }
  }
  // 文の途中で切れて、最後の行に6字以下だけ残る
  const by = {}; out.lines.forEach(l => (by[l.blk] = by[l.blk] || []).push(l));
  for (const L of Object.values(by)) for (let i = 1; i < L.length; i++) {
    const a = L[i - 1].t.replace(/\s/g, ''), b = L[i].t.replace(/\s/g, ''); if (L[i].vert || /line/.test(L[i].ok)) continue;
    if (b.length <= 6 && a.length >= Math.max(10, b.length * 2) && !/[。！？!?」』）)、・]$/.test(a) && !/^[（(「]/.test(b)) add('短い行', 'NG', `「…${a.slice(-8)}／${b}」 ${b.length}字だけの行。切れ目を前にずらす`);
  }
  if (Math.abs(mm(R0.width) - W) > .5 || Math.abs(mm(R0.height) - H) > .5) add('寸法', 'NG', `.page が ${mm(R0.width).toFixed(1)}×${mm(R0.height).toFixed(1)}mm。flyer.json の仕上がり＋塗り足しは ${W}×${H}mm`);
  // 写真の置かれた大きさ
  out.imgs = [...root.querySelectorAll('img')].map(e => { const q = e.getBoundingClientRect(); return { src: e.getAttribute('src'), w: mm(q.width), h: mm(q.height), nw: e.naturalWidth, nh: e.naturalHeight, fit: getComputedStyle(e).objectFit }; });
  out.lines.forEach(l => { delete l.el; delete l.b; });
  return out;
}
(async () => {
  const b = await chromium.launch();
  try {
    const res = await Promise.all(cfg.pages.map(async (pg, k) => {
      const [p, miss, go] = await open(b, pg, 1);
      if (cmd === 'measure') { await go(); await p.evaluate(([s, bl, mg]) => { window.__safe = s; window.__bleed = bl; window.__margin = mg; }, [B + (cfg.safe ?? 5), B, cfg.margin ?? null]); const r = await p.evaluate(measure, [PW, PH, PX]); r.page = pg; r.miss = [...new Set(miss)]; if (!(await p.evaluate(() => document.documentElement.dataset.ready === '1' || !document.querySelector('svg.rough')))) r.find.push({ code: '読込', lv: 'NG', msg: '手描きの線を whenReady の外で描いている。書体を読む前に描くと、枠や蛍光ペンがずれる' }); return r; }
      await go(); // Chromeは紙の寸法を丸めるので、1mm大きく出して flyer.py で正確に切る（縮めない）
      const o = { width: (PW + 1) / 25.4 + 'in', height: (PH + 1) / 25.4 + 'in', printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 }, pageRanges: '1' };
      const size = { content: `@page{size:${PW + 1}mm ${PH + 1}mm!important;margin:0!important}` };
      await p.addStyleTag(size); await p.pdf({ ...o, path: path.join(out, `print_${k}.pdf`) });
      const [m, , go2] = await open(b, pg, 1); // メール用：写真だけ低解像度版（web_名前）に置き換える
      for (const ph of cfg.photos || []) { const f = path.resolve(dir, 'web_' + ph.out); if (fs.existsSync(f)) await m.route('**/' + encodeURI(ph.out), r => r.fulfill({ path: f })); }
      await go2(); await m.addStyleTag(size); await m.pdf({ ...o, path: path.join(out, `mail_${k}.pdf`) });
      const [s, , go3] = await open(b, pg, 2); await go3(); const q = B * PX; await s.screenshot({ path: path.join(out, `page_${k}.png`), clip: { x: q, y: q, width: cfg.size[0] * PX, height: cfg.size[1] * PX } });
    }));
    if (cmd === 'measure') console.log(JSON.stringify(res));
  } finally { await b.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
