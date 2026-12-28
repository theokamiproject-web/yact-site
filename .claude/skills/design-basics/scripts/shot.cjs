#!/usr/bin/env node
// 確認画像：原寸のスクリーンショットと、縮小（印刷は幅30mm相当、ウェブはスマホ一覧相当）を横に並べた1枚
//   node shot.cjs page.html out.png [--w 794 --h 1123] [--small 113]
//   --small: 縮小の幅px。A4チラシを30mmに縮めた見え方＝113px（96dpi換算）。主役が1つに見えるか、組が見えるかを見る
'use strict';
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2); const opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const [src, out] = a; const W = +opt('w', 794), H = +opt('h', 1123), S = +opt('small', 113);
if (!src || !out) { console.log('使い方: node shot.cjs page.html out.png [--w 794 --h 1123] [--small 113]'); process.exit(1); }
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(src)); await p.waitForTimeout(1500);
  const png = await p.screenshot({ fullPage: true });
  await p.setViewportSize({ width: 1600, height: 1200 });
  const url = await p.evaluate(async ({ data, S }) => {
    const img = new Image(); img.src = data; await img.decode();
    const big = Math.min(1, 900 / img.height), bw = img.width * big, bh = img.height * big, sh = img.height * S / img.width;
    const cv = document.createElement('canvas'); cv.width = bw + S + 60; cv.height = Math.max(bh, sh) + 40;
    const g = cv.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, cv.width, cv.height);
    g.imageSmoothingQuality = 'high'; g.drawImage(img, 20, 30, bw, bh); g.drawImage(img, bw + 40, 30, S, sh);
    g.fillStyle = '#000'; g.font = '14px sans-serif'; g.fillText(`原寸の${Math.round(big * 100)}%`, 20, 20); g.fillText(`縮小 ${S}px`, bw + 40, 20);
    return cv.toDataURL('image/png');
  }, { data: 'data:image/png;base64,' + png.toString('base64'), S });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('→', out);
})();
