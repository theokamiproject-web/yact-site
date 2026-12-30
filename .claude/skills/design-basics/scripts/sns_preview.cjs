#!/usr/bin/env node
// SNS画像の縮小表示とセーフゾーンの点検。根拠は references/sns.md
//   node sns_preview.cjs 原稿.html|画像.png --fmt ig_feed|ig_story|reel|x out.png
//   HTMLのときは文字の位置と大きさも測る（切れる・隠れる・小さすぎる文字を列挙）
'use strict';
const path = require('path'), fs = require('fs');

// 形式：原寸・表示の大きさ（CSS px）・隠れる範囲（原寸px）
const FMT = {
  ig_feed: { w: 1080, h: 1350, views: [['スマホのフィード', 390], ['プロフィールの一覧（3:4で中央を切る）', 129, '3:4']], unsafe: null },
  ig_story: { w: 1080, h: 1920, views: [['スマホ全画面', 390]], unsafe: { top: 250, bottom: 340, left: 60, right: 60 } },
  reel: { w: 1080, h: 1920, views: [['スマホ全画面', 390], ['プロフィールの一覧（3:4）', 129, '3:4']], unsafe: { top: 220, bottom: 420, left: 60, right: 130 } },
  x: { w: 1200, h: 675, views: [['スマホのタイムライン', 300], ['PCのタイムライン', 506]], unsafe: null },
};
// 文字の最小（表示したときのCSS px）。作業上の目安：フィードで11px、一覧で9px（題字だけ読めればよい）
const MIN = { feed: 11, grid: 9 };

(async () => {
  const [src, ...rest] = process.argv.slice(2);
  const fi = rest.indexOf('--fmt'); const fmt = FMT[rest[fi + 1]]; const out = rest.filter((x, i) => i !== fi && i !== fi + 1)[0];
  if (!src || !fmt || !out) { console.log('使い方: node sns_preview.cjs 原稿.html|画像.png --fmt ig_feed|ig_story|reel|x out.png'); process.exit(1); }
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: fmt.w, height: fmt.h }, deviceScaleFactor: 1 });
  let png, texts = [];
  if (/\.html?$/.test(src)) {
    await p.goto('file://' + path.resolve(src)); await p.waitForTimeout(1500);
    png = await p.screenshot();
    texts = await p.evaluate(() => {
      const r = [], seen = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const t = w.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
        const rg = document.createRange(); rg.selectNodeContents(t); const bb = rg.getBoundingClientRect(); if (!bb.width) continue;
        // 行の箱には上下（縦組は左右）に半行間が含まれる。字面に近い箱にするため半行間を除く
        const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), lh = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight);
        const half = Math.max(0, (lh - fs) / 2), vert = cs.writingMode.startsWith('vertical');
        r.push({ text: t.textContent.trim().slice(0, 14), px: fs, x0: bb.left + (vert ? half : 0), y0: bb.top + (vert ? 0 : half), x1: bb.right - (vert ? half : 0), y1: bb.bottom - (vert ? 0 : half) });
      }
      return r;
    });
  } else {
    png = fs.readFileSync(src);
    const { createRequire } = require('module');
  }
  const issues = [];
  // 文字の点検
  for (const t of texts) {
    const feedScale = fmt.views[0][1] / fmt.w;
    if (t.px * feedScale < MIN.feed) issues.push(`小さい：「${t.text}」${t.px}px → ${fmt.views[0][0]}で${(t.px * feedScale).toFixed(1)}px（${MIN.feed}px未満）`);
    const u = fmt.unsafe;
    if (u && (t.y0 < u.top || t.y1 > fmt.h - u.bottom || t.x0 < u.left || t.x1 > fmt.w - u.right)) issues.push(`隠れる：「${t.text}」がUIの範囲に入る（上${u.top}・下${u.bottom}・左${u.left}・右${u.right}px）`);
    for (const v of fmt.views) if (v[2] === '3:4') {
      const cw = fmt.h * 3 / 4, x0 = (fmt.w - cw) / 2, ch = fmt.w * 4 / 3, y0 = (fmt.h - ch) / 2;
      const [cx0, cx1, cy0, cy1] = cw < fmt.w ? [x0, x0 + cw, 0, fmt.h] : [0, fmt.w, y0, y0 + ch];
      if (t.x0 < cx0 || t.x1 > cx1 || t.y0 < cy0 || t.y1 > cy1) issues.push(`一覧で切れる：「${t.text}」が3:4の外`);
    }
  }
  // 文字どうしの重なり（折り返した題字が下の行にかぶる等）
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], c = texts[j];
    const ox = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), oy = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0);
    if (ox > 2 && oy > 2) issues.push(`重なる：「${a.text}」と「${c.text}」（${Math.round(ox)}×${Math.round(oy)}px）。題字の折り返しか、隣の要素（縦組の脇の文字など）が近すぎる。line-height:1 だと字の箱が行からはみ出す`);
  }
  // 一覧で読める文字があるか（最大の文字が一覧で何pxになるか）
  if (texts.length) {
    const big = texts.reduce((a, c) => c.px > a.px ? c : a);
    const g = fmt.views.find(v => v[2] === '3:4');
    if (g) { const s = g[1] / (fmt.h * 3 / 4 < fmt.w ? fmt.h * 3 / 4 : fmt.w); const v = big.px * s; if (v < MIN.grid) issues.push(`一覧で題字が読めない：最大の文字「${big.text}」が${v.toFixed(1)}px（${MIN.grid}px未満）`); else console.log(`一覧での最大の文字「${big.text}」 ${v.toFixed(1)}px`); }
  }
  // 一覧の画像をつくる
  await p.setViewportSize({ width: 1800, height: 1200 });
  const data = 'data:image/png;base64,' + png.toString('base64');
  const url = await p.evaluate(async ({ data, fmt }) => {
    const img = new Image(); img.src = data; await img.decode();
    const H = 760, big = H / fmt.h; const pad = 24;
    const widths = [fmt.w * big, ...fmt.views.map(v => v[1])];
    const cv = document.createElement('canvas'); cv.width = widths.reduce((a, b) => a + b + pad, pad); cv.height = H + 60;
    const g = cv.getContext('2d'); g.fillStyle = '#eee'; g.fillRect(0, 0, cv.width, cv.height);
    g.font = '15px sans-serif'; g.fillStyle = '#000';
    // 原寸の縮小＋隠れる範囲
    let x = pad; g.drawImage(img, x, 40, fmt.w * big, H); g.fillText(`原寸 ${fmt.w}×${fmt.h}（赤＝UIで隠れる／青線＝一覧の3:4）`, x, 24);
    if (fmt.unsafe) {
      const u = fmt.unsafe; g.fillStyle = 'rgba(255,0,0,.35)';
      g.fillRect(x, 40, fmt.w * big, u.top * big); g.fillRect(x, 40 + H - u.bottom * big, fmt.w * big, u.bottom * big);
      g.fillRect(x, 40, u.left * big, H); g.fillRect(x + (fmt.w - u.right) * big, 40, u.right * big, H);
    }
    if (fmt.views.some(v => v[2])) { const cw = fmt.h * 3 / 4; g.strokeStyle = '#06f'; g.lineWidth = 2; if (cw < fmt.w) g.strokeRect(x + (fmt.w - cw) / 2 * big, 40, cw * big, H); else { const ch = fmt.w * 4 / 3; g.strokeRect(x, 40 + (fmt.h - ch) / 2 * big, fmt.w * big, ch * big); } }
    x += fmt.w * big + pad;
    for (const [label, w, crop] of fmt.views) {
      g.fillStyle = '#000'; g.fillText(`${label} 幅${w}px`, x, 24);
      if (crop) { const cw = Math.min(fmt.w, fmt.h * 3 / 4), ch = cw * 4 / 3; g.drawImage(img, (fmt.w - cw) / 2, (fmt.h - ch) / 2, cw, ch, x, 40, w, w * 4 / 3); }
      else g.drawImage(img, x, 40, w, w * fmt.h / fmt.w);
      x += w + pad;
    }
    return cv.toDataURL('image/png');
  }, { data, fmt });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
  console.log(issues.length ? issues.map(s => '  ' + s).join('\n') : '  問題なし'); console.log('→', out);
})();
