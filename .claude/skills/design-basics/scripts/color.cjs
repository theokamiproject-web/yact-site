#!/usr/bin/env node
// 配色の計算と点検。根拠は references/color.md
//   node color.cjs pair  #1d1d1b #f4efe6            … 2色のコントラスト比と判定
//   node color.cjs matrix "#1d1d1b,#f4efe6,#b4442c"   … 全組の比・色覚3型と白黒での見分けやすさ
//   node color.cjs make  #b4442c（または L,C,H 例 0.58,0.09,225） --scheme analog [--accent 0.72,0.15,140] [--paper-hue 70] … 基調色から5色（墨・紙・主・副・淡）を作り、点検まで
//        --accent L,C,H で副を、--paper-hue H で紙の色相を上書き（上書き後の表で文字の組を見直す）
//        scheme: mono（同じ色相）/ analog（±30°）/ comp（反対）/ split（反対±30°）
//   node color.cjs page  page.html [--w 390 --h 844]    … HTMLの全文字の比を測り、基準未満と色数を出す
//   node color.cjs sim   page.html|image.png out.png [--w 1080 --h 1350] … 通常・P型・D型・T型・白黒の5面を1枚に（HTMLは --w/--h の原寸で撮る。既定 390×844 の全体）
'use strict';
const path = require('path');

// ---------- 基本の計算 ----------
const hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, c => c + c); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const rgb2hex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const gam = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
// WCAG 2.x 相対輝度とコントラスト比
const lum = rgb => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const judge = r => r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? '大文字のみ' : '不可';
// Oklab（Ottosson 2020）
function oklab(rgb) {
  const [r, g, b] = rgb.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
          1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
          0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
function oklab2lin([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
         -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
         -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
const oklch = rgb => { const [L, a, b] = oklab(rgb); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; };
// OKLCH → sRGB。色域外は彩度だけを下げて収める（明度と色相は保つ）
function fromLch(L, C, H) {
  const t = H * Math.PI / 180;
  for (let c = C; c >= 0; c -= 0.002) {
    const v = oklab2lin([L, c * Math.cos(t), c * Math.sin(t)]);
    if (v.every(x => x >= -1e-4 && x <= 1 + 1e-4)) return v.map(x => gam(Math.min(1, Math.max(0, x))));
  }
  return oklab2lin([L, 0, 0]).map(x => gam(Math.min(1, Math.max(0, x))));
}
const dE = (p, q) => { const a = oklab(p), b = oklab(q); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
// 色覚の模擬（Machado, Oliveira, Fernandes 2009、重さ1.0の行列、線形RGBに掛ける）
const CVD = {
  P: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  D: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  T: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};
const sim = (rgb, k) => { const v = rgb.map(lin); return CVD[k].map(r => gam(Math.min(1, Math.max(0, r[0] * v[0] + r[1] * v[1] + r[2] * v[2])))); };
const gray = rgb => { const y = gam(lum(rgb)); return [y, y, y]; };

// 見分けやすさ：Oklab距離。0.05未満=見分けにくい、0.10未満=要注意（作業上の目安。規格ではない）
const sep = d => d < 0.05 ? '× 見分けにくい' : d < 0.10 ? '△ 要注意' : '○';

function matrix(list, names) {
  const cols = list.map(hex2rgb);
  const nm = i => names ? `${names[i]}(${list[i]})` : list[i];
  const rows = [];
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
    const a = cols[i], b = cols[j];
    const worst = Math.min(...['P', 'D', 'T'].map(k => dE(sim(a, k), sim(b, k))));
    rows.push({ pair: `${nm(i)} × ${nm(j)}`, ratio: ratio(a, b), judge: judge(ratio(a, b)),
      dE: dE(a, b), cvd: worst, gray: dE(gray(a), gray(b)) });
  }
  console.log('組 | 比 | 文字に使えるか | 色差(通常) | 色差(色覚3型の最小) | 色差(白黒)');
  for (const r of rows) console.log(`${r.pair} | ${r.ratio.toFixed(2)} | ${r.judge} | ${r.dE.toFixed(3)} | ${r.cvd.toFixed(3)} ${sep(r.cvd)} | ${r.gray.toFixed(3)} ${sep(r.gray)}`);
  return rows;
}

function make(seed, scheme = 'analog', o = {}) {
  if (/^[\d.]+,[\d.]+,[\d.]+$/.test(seed)) seed = rgb2hex(fromLch(...seed.split(',').map(Number))); // 表の L,C,H をそのまま受け取る（例 0.58,0.09,225）
  const [Ls, Cs, Hs] = oklch(hex2rgb(seed));
  const off = { mono: 0, analog: 30, comp: 180, split: 150 }[scheme];
  if (off === undefined) throw new Error('scheme は mono/analog/comp/split');
  const pal = {
    '墨': fromLch(0.24, Math.min(0.02, Cs * 0.15), Hs),     // 本文の文字。真っ黒にせず基調色を少し含める
    '紙': fromLch(0.965, Math.min(0.012, Cs * 0.08), Hs),   // 地。真っ白にせず基調色を少し含める
    '主': hex2rgb(seed),                                       // 見出し・題字・帯
    '副': fromLch(Ls < 0.55 ? Ls + 0.2 : Ls - 0.2, Cs * (scheme === 'mono' ? 0.45 : 0.7), (Hs + off) % 360), // 小さな面積だけ。主と明るさを0.2離し、白黒でも分かれるように
    '淡': fromLch(0.88, Cs * 0.25, Hs),                       // 区切りの面・罫
  };
  if (o.paperHue !== undefined) pal['紙'] = fromLch(0.965, 0.012, +o.paperHue);   // 懐かしい・温かい → 60〜80（生成り）
  if (o.accent) { const [L, C, H] = o.accent.split(',').map(Number); pal['副'] = fromLch(L, C, H); }
  // 主が紙の上で4.5に届かないとき、同じ色相・彩度で明度だけ下げた「主字」（小さい文字用）を足す
  if (ratio(pal['主'], pal['紙']) < 4.5) {
    let L = Ls; while (L > 0.2 && ratio(fromLch(L, Cs, Hs), pal['紙']) < 4.5) L -= 0.01;
    pal['主字'] = fromLch(L, Cs, Hs);
    console.log(`※ 主は紙の上で${ratio(pal['主'], pal['紙']).toFixed(2)}。小さい文字には主字（L=${L.toFixed(2)}）を使い、主は面・太い題字だけに`);
  }
  const names = Object.keys(pal), hexes = names.map(n => rgb2hex(pal[n]));
  console.log(`基調 ${seed}（OKLCH L=${oklch(hex2rgb(seed))[0].toFixed(2)} C=${Cs.toFixed(3)} H=${Hs.toFixed(0)}°）scheme=${scheme}`);
  names.forEach((n, i) => { const [L, C, H] = oklch(pal[n]); console.log(`  ${n} ${hexes[i]}  L=${L.toFixed(2)} C=${C.toFixed(3)} H=${H.toFixed(0)}°`); });
  console.log('面積の目安：紙 60〜75% / 主 10〜25% / 墨 本文 / 副 5%以下 / 淡 区切り');
  matrix(hexes, names);
  return Object.fromEntries(names.map((n, i) => [n, hexes[i]]));
}

// ---------- ブラウザを使う点検 ----------
async function page(file, w = 390, h = 844) {
  const w0 = w;
  const { chromium } = require('playwright');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  // ページによっては window ではなく body などの箱がスクロールする。実際にスクロールする箱を探して使う
  await p.addInitScript(() => {
    window.__sc = () => { const se = document.scrollingElement; if (se.scrollHeight > innerHeight + 1 && getComputedStyle(document.documentElement).overflowY !== 'hidden' && getComputedStyle(document.body).overflowY !== 'auto' && getComputedStyle(document.body).overflowY !== 'scroll') return se;
      let best = null; document.querySelectorAll('*').forEach(e => { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 50 && (!best || e.scrollHeight > best.scrollHeight)) best = e; }); return best || se; };
    // scroll-behavior:smooth のページでは移動が遅れて位置がずれるので、瞬時に動かす
    window.__to = y => { document.documentElement.style.scrollBehavior = 'auto'; const s = __sc(); s.style.scrollBehavior = 'auto'; s.scrollTop = y; return s.scrollTop; };
    window.__H = () => __sc().scrollHeight;
  });
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(300);
  // スクロールで現れる要素（フェードイン・せり上がり）を出し切ってから、位置と色を測る
  await p.evaluate(async () => { for (let y = 0; y < __H(); y += 400) { __to(y); await new Promise(r => setTimeout(r, 60)); } __to(0); });
  await p.waitForTimeout(1200);
  await p.mouse.move(0, 0);
  const res = await p.evaluate(() => {
    const parse = s => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : null; };
    const bgOf = el => {
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') return { img: true, sel: e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : '') };
        const c = parse(cs.backgroundColor); if (c && (c[3] === undefined || c[3] > 0.5)) return { c: c.slice(0, 3) };
      }
      return { c: [255, 255, 255] };
    };
    const out = [], used = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    while (walker.nextNode()) {
      const t = walker.currentNode; if (!t.textContent.trim()) continue;
      const el = t.parentElement; if (seen.has(el)) continue; seen.add(el);
      const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      if (cs.visibility === 'hidden' || cs.display === 'none' || r.width === 0 || +cs.opacity === 0) continue;
      const rg = document.createRange(); rg.selectNodeContents(t); const bb = rg.getBoundingClientRect();
      const fg = parse(cs.color); const bg = bgOf(el);
      used.add(cs.color); if (bg.c) used.add('rgb(' + bg.c.join(', ') + ')');
      let fixed = false; for (let e = el; e; e = e.parentElement) { const ps = getComputedStyle(e).position; if (ps === 'fixed' || ps === 'sticky') { fixed = true; e.setAttribute('data-cc-fixed', ''); break; } }
      out.push({ text: t.textContent.trim().slice(0, 16), fg: fg.slice(0, 3), bg, px: parseFloat(cs.fontSize), bold: +cs.fontWeight >= 700, fixed,
        box: [bb.left, bb.top + __sc().scrollTop, bb.width, bb.height] });
    }
    return { out, used: [...used] };
  });
  // 全文字を、文字を透明にして撮った画面の画素で判定する（画像・模様・重なった別の要素の上でも正しく測れる）
  const onImgItems = res.out;
  if (onImgItems.length) {
    await p.addStyleTag({ content: '*{animation-play-state:paused!important}*{color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important;caret-color:transparent!important}' });
    await p.waitForTimeout(100);
    // 全ページの一括撮影は vh 単位の要素が伸びて位置がずれるので、画面1枚ずつスクロールして撮る
    const H = +h, stats = new Array(onImgItems.length);
    const hideFixed = await p.addStyleTag({ content: '[data-cc-fixed]{visibility:hidden!important}' });
    const total = await p.evaluate(() => __H());
    for (let y = 0; y < total; y += Math.floor(H / 2)) {
      const sy = await p.evaluate(y => __to(y), y); await p.waitForTimeout(80);
      const idx = onImgItems.map((r, i) => i).filter(i => !onImgItems[i].fixed).filter(i => stats[i] === undefined && onImgItems[i].box[1] >= sy + H * 0.15 && onImgItems[i].box[1] + onImgItems[i].box[3] <= sy + H * 0.85 || (stats[i] === undefined && sy + H >= total && onImgItems[i].box[1] >= sy));
      if (!idx.length) continue;
      const png = await p.screenshot();
      const res2 = await p.evaluate(async ({ data, boxes, sy }) => {
        const img = new Image(); img.src = data; await img.decode();
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
        const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        return boxes.map(([x, y, w, hh]) => {
          y -= sy; x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); w = Math.max(1, Math.min(img.width - x, Math.ceil(w))); hh = Math.max(1, Math.min(img.height - y, Math.ceil(hh)));
          const d = g.getImageData(x, y, w, hh).data; const L = [];
          for (let i = 0; i < d.length; i += 4) L.push(0.2126 * lin(d[i] / 255) + 0.7152 * lin(d[i + 1] / 255) + 0.0722 * lin(d[i + 2] / 255));
          L.sort((a, b) => a - b); return [L[Math.floor(L.length * 0.05)], L[Math.floor(L.length * 0.95)]];
        });
      }, { data: 'data:image/png;base64,' + png.toString('base64'), boxes: idx.map(i => onImgItems[i].box), sy });
      idx.forEach((i, k) => { stats[i] = res2[k]; });
    }
    // 取りこぼし（ページ末尾など）：1件ずつ画面中央へスクロールして撮る
    for (const i of onImgItems.map((r, i) => i).filter(i => !onImgItems[i].fixed && stats[i] === undefined)) {
      const [x, y, w, hh] = onImgItems[i].box;
      const sy = await p.evaluate(t => __to(t), Math.max(0, y - H / 2)); await p.waitForTimeout(60);
      const cx = Math.max(0, x), cy = y - sy;
      if (cx + 1 > +w0 || cy < 0 || cy + 1 > H || w < 1 || hh < 1) { stats[i] = null; continue; }  // 画面の外（隠しメニュー等）は測らない
      const png = await p.screenshot({ clip: { x: cx, y: cy, width: Math.min(w, +w0 - cx), height: Math.min(hh, H - cy) } });
      stats[i] = await p.evaluate(async data => { const img = new Image(); img.src = data; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
        const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; const d = g.getImageData(0, 0, img.width, img.height).data; const L = [];
        for (let k = 0; k < d.length; k += 4) L.push(0.2126 * lin(d[k] / 255) + 0.7152 * lin(d[k + 1] / 255) + 0.0722 * lin(d[k + 2] / 255)); L.sort((a, b) => a - b); return [L[Math.floor(L.length * 0.05)], L[Math.floor(L.length * 0.95)]]; }, 'data:image/png;base64,' + png.toString('base64'));
    }
    // 固定要素の文字：表示に戻し、先頭で撮る（位置は画面基準のまま）
    await hideFixed.evaluate(n => n.remove()); await p.evaluate(() => __to(0)); await p.waitForTimeout(80);
    const fx = onImgItems.map((r, i) => i).filter(i => onImgItems[i].fixed);
    if (fx.length) {
      const png = await p.screenshot();
      const res3 = await p.evaluate(async ({ data, boxes }) => {
        const img = new Image(); img.src = data; await img.decode();
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
        const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        return boxes.map(([x, y, w, hh]) => { x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); if (y >= img.height) return null; w = Math.max(1, Math.min(img.width - x, Math.ceil(w))); hh = Math.max(1, Math.min(img.height - y, Math.ceil(hh)));
          const d = g.getImageData(x, y, w, hh).data; const L = []; for (let i = 0; i < d.length; i += 4) L.push(0.2126 * lin(d[i] / 255) + 0.7152 * lin(d[i + 1] / 255) + 0.0722 * lin(d[i + 2] / 255));
          L.sort((a, b) => a - b); return [L[Math.floor(L.length * 0.05)], L[Math.floor(L.length * 0.95)]]; });
      }, { data: 'data:image/png;base64,' + png.toString('base64'), boxes: fx.map(i => onImgItems[i].box) });
      fx.forEach((i, k) => { if (res3[k]) stats[i] = res3[k]; });
    }
    for (let i = 0; i < stats.length; i++) if (stats[i] === undefined) stats[i] = null;
    onImgItems.forEach((r, i) => { if (stats[i]) { r.bg.lo = stats[i][0]; r.bg.hi = stats[i][1]; } else r.skip = true; });
  }
  await b.close();
  const toHex = c => rgb2hex(c.map(v => v / 255));
  let fail = 0, onImg = 0, skipped = 0; const look = [];
  console.log(`文字の要素 ${res.out.length} 件 / 使っている色 ${res.used.length} 色（文字色と地色の合計）`);
  for (const r of res.out) {
    const big = r.px >= 24 || (r.bold && r.px >= 18.66), need = big ? 3 : 4.5;
    if (r.bg.img) onImg++;
    if (r.skip) { skipped++; continue; }
    {
      const Lf = lum(r.fg.map(v => v / 255));
      const k = Math.min((Math.max(Lf, r.bg.lo) + 0.05) / (Math.min(Lf, r.bg.lo) + 0.05), (Math.max(Lf, r.bg.hi) + 0.05) / (Math.min(Lf, r.bg.hi) + 0.05));
      // CSSでは無地の地なのに画素がばらつく → 重なり・動き・枠線の可能性。CSSの比が足りていれば「要目視」に回す
      if (k < need && !r.bg.img && r.bg.c && ratio(r.fg.map(v => v / 255), r.bg.c.map(v => v / 255)) >= need && r.bg.hi - r.bg.lo > 0.1) { look.push(`  要目視「${r.text}」：CSSの地 ${toHex(r.bg.c)} では${ratio(r.fg.map(v => v / 255), r.bg.c.map(v => v / 255)).toFixed(2)}だが、画面では地の明るさが${r.bg.lo.toFixed(2)}〜${r.bg.hi.toFixed(2)}`); continue; }
      if (k < need) { fail++; console.log(`  基準未満 ${k.toFixed(2)}（必要 ${need}）「${r.text}」 ${toHex(r.fg)} / ` + (r.bg.c && r.bg.hi - r.bg.lo < 0.02 ? toHex(r.bg.c) : `地の明るさ ${r.bg.lo.toFixed(2)}〜${r.bg.hi.toFixed(2)}（画像・模様・重なり）→ photo.py text で幕の濃さを`) + ` ${r.px}px${r.bold ? ' 太字' : ''}`); }
    }
  }
  if (look.length) console.log(look.join('\n'));
  console.log(`基準未満 ${fail} 件・要目視 ${look.length} 件・画面外で測れない ${skipped} 件（画面の画素で判定。CSSで背景画像を持つ要素の上：${onImg} 件）`);
}

async function simImage(src, out, W, H) {
  const { chromium } = require('playwright');
  const fs = require('fs');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +W || 390, height: +H || 844 }, deviceScaleFactor: 1 });
  let png;
  if (/\.html?$/.test(src)) { await p.goto('file://' + path.resolve(src)); await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}' }); await p.waitForTimeout(300); png = await p.screenshot({ fullPage: !W }); }
  else png = fs.readFileSync(src);
  const data = 'data:image/png;base64,' + png.toString('base64');
  await p.setViewportSize({ width: 2000, height: 1000 });
  const url = await p.evaluate(async ({ data, M }) => {
    const img = new Image(); img.src = data; await img.decode();
    const s = Math.min(1, 1600 / 5 / img.width * 1.0, 900 / img.height);
    const w = Math.round(img.width * s), h = Math.round(img.height * s);
    const cv = document.createElement('canvas'); cv.width = w * 5 + 40; cv.height = h + 30;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    const gam = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
    const labels = ['通常', 'P型（1型）', 'D型（2型）', 'T型（3型）', '白黒'];
    for (let k = 0; k < 5; k++) {
      const x0 = k * (w + 10);
      g.drawImage(img, x0, 30, w, h);
      if (k) {
        const id = g.getImageData(x0, 30, w, h), d = id.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = [lin(d[i] / 255), lin(d[i + 1] / 255), lin(d[i + 2] / 255)];
          let o;
          if (k === 4) { const y = gam(0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]); o = [y, y, y]; }
          else o = M[k - 1].map(r => gam(Math.min(1, Math.max(0, r[0] * v[0] + r[1] * v[1] + r[2] * v[2]))));
          d[i] = o[0] * 255; d[i + 1] = o[1] * 255; d[i + 2] = o[2] * 255;
        }
        g.putImageData(id, x0, 30);
      }
      g.fillStyle = '#000'; g.font = '16px sans-serif'; g.fillText(labels[k], x0 + 4, 20);
    }
    return cv.toDataURL('image/png');
  }, { data, M: [CVD.P, CVD.D, CVD.T] });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
  await b.close(); console.log('→', out);
}

module.exports = { hex2rgb, rgb2hex, lum, ratio, judge, oklab, oklch, fromLch, dE, sim, gray, matrix, make };

if (require.main === module) {
  const [cmd, ...a] = process.argv.slice(2);
  const opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; };
  (async () => {
    if (cmd === 'pair') { const r = ratio(hex2rgb(a[0]), hex2rgb(a[1])); console.log(`${a[0]} / ${a[1]} = ${r.toFixed(2)} : 1 → ${judge(r)}（本文4.5以上、24px・太字18.66px以上は3以上）`); }
    else if (cmd === 'matrix') matrix(a[0].split(','));
    else if (cmd === 'make') make(a[0], opt('scheme'), { accent: opt('accent'), paperHue: opt('paper-hue') });
    else if (cmd === 'page') await page(a[0], opt('w'), opt('h'));
    else if (cmd === 'sim') await simImage(a[0], a[1], opt('w'), opt('h'));
    else console.log('使い方は先頭のコメントを参照');
  })();
}
