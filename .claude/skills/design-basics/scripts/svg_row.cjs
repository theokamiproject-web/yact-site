// SVGを横に並べてラベル付きPNGにする（題字・ロゴの比較用）
// SVGファイル群を横に並べてPNGに（ラベル付き）。node render.cjs out.png 高さ a.svg:ラベル b.svg:ラベル ...
const { chromium } = require('playwright'); const fs = require('fs');
const [out, h, ...items] = process.argv.slice(2);
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2400, height: +h + 160 }, deviceScaleFactor: 1 });
  const cells = items.map(s => { const [f, l] = s.split(':'); let t = fs.readFileSync(f, 'utf8'); const vb = t.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number); t = t.replace('<svg ', `<svg width="${(h * vb[2] / vb[3]).toFixed(0)}" height="${h}" `); return `<figure><div class="s">${t}</div><figcaption>${l || ''}</figcaption></figure>`; }).join('');
  await p.setContent(`<style>body{margin:0;display:flex;gap:40px;padding:30px;background:#f4f1ea;width:max-content;align-items:flex-end}figure{margin:0;text-align:center}.s svg{height:${h}px;width:auto;display:block;margin:auto}figcaption{font:14px sans-serif;margin-top:12px;color:#555}</style>${cells}`);
  const el = await p.$('body'); await el.screenshot({ path: out }); await b.close(); })();
