#!/usr/bin/env node
// 動く図形を「拡大した静止画4コマ」と「実時間のGIF用コマ」に書き出す。目で確認するための道具。
// 使い方: node motion_frames.cjs page.html --sel ".mermaid" [--times 0,0.4,0.8,3.2] [--scale 6] [--hide ".title,.voice"]
//         [--seek "window.__draw"] [--gif 8.6:24.6:0.08 --gifsel ".sealine" --pad 120] [--out frames]
//   --seek  JavaScriptで描く動きの場合、時刻(秒)を受け取って描く関数名。CSSの動きは document.getAnimations で止めて送る
//   --hide  形を見るために一時的に隠す要素（文字など）
//   出力: OUT/zoom_k.png（拡大4コマ）、OUT/gif/fNNN.png（GIF用。python で gif にまとめる）
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const a = process.argv.slice(2), file = a[0]; const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const SEL = opt('--sel', null), TIMES = opt('--times', '0,0.4,0.8,3.2').split(',').map(Number), SC = +opt('--scale', 6), HIDE = opt('--hide', ''), SEEK = opt('--seek', null), GIF = opt('--gif', null), GSEL = opt('--gifsel', SEL), PAD = +opt('--pad', 40), OUT = opt('--out', 'frames');
if (!file || !SEL) { console.error('使い方: node motion_frames.cjs page.html --sel ".target" [...]'); process.exit(2); }
fs.mkdirSync(OUT + '/gif', { recursive: true }); const url = 'file://' + path.resolve(file);
const freeze = async (p, sec, cssMs) => p.evaluate(([sec, cssMs, SEEK]) => { document.getAnimations().forEach((x) => { x.pause(); x.currentTime = cssMs; }); if (SEEK) { const f = SEEK.split('.').reduce((o, k) => o && o[k], window); if (typeof f === 'function') f(sec); } }, [sec, cssMs, SEEK]);
(async () => { const b = await chromium.launch();
  const q = await b.newPage({ viewport: { width: 375, height: 667 }, deviceScaleFactor: SC }); await q.goto(url); await q.evaluate(() => document.fonts && document.fonts.ready);
  await q.addStyleTag({ content: `${SEL}{opacity:1!important}` + (HIDE ? `${HIDE}{visibility:hidden!important}` : '') });
  const cssAt = +opt('--css-at', 15000);
  for (let k = 0; k < TIMES.length; k++) { await freeze(q, TIMES[k], cssAt); const r = await q.evaluate((s) => { const e = document.querySelector(s).getBoundingClientRect(); return { x: e.x, y: e.y, w: e.width, h: e.height }; }, SEL);
    await q.screenshot({ path: `${OUT}/zoom_${k}.png`, clip: { x: Math.max(0, r.x - 10), y: Math.max(0, r.y - 16), width: Math.min(375, r.w + 30), height: r.h + 32 } }); }
  if (GIF) { const [t0, t1, dt] = GIF.split(':').map(Number); const p = await b.newPage({ viewport: { width: 375, height: 667 } }); await p.goto(url); await p.evaluate(() => document.fonts && document.fonts.ready);
    const y = await p.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top), GSEL); let i = 0;
    for (let t = t0; t <= t1 + 1e-9; t += dt) { await freeze(p, t - t0, t * 1000); await p.screenshot({ path: `${OUT}/gif/f${String(i++).padStart(3, '0')}.png`, clip: { x: 0, y: Math.max(0, y - PAD), width: 375, height: PAD + 50 } }); }
    console.log('GIF用コマ', i, '枚 →', `${OUT}/gif/`); }
  console.log('拡大コマ', TIMES.length, '枚 →', `${OUT}/zoom_*.png`); await b.close(); })();
