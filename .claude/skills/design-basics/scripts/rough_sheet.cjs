// ラフ（SVG）を番号つきで一覧にし、似た案どうしを数値化する
// 使い方: node rough_sheet.cjs out.png a.svg b.svg ... [--max-sim 0.85] [--cols 6]
// 類似度: 各案を外接枠に合わせて 16×16 に縮め、濃淡の相関（-1〜1）を取る（print-cover-pdf/review_sheet.py の骨格類似度と同じ考え方）
//   0.85以上の組は「同じ骨格の色違い・太さ違い」→ どちらかを捨てる。
//   出力の「実質の案数」は、0.85でつながる組をまとめたグループの数。30案出しても10を下回るなら発想が足りない
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const maxSim = +opt('max-sim', 0.85), cols = +opt('cols', 6); const [out, ...files] = args;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
  const svgs = files.map(f => fs.readFileSync(f, 'utf8'));
  const vecs = await p.evaluate(async (svgs) => {
    const res = [];
    for (const s of svgs) {
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await img.decode();
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
      const r = Math.min(128 / img.width, 128 / img.height); x.drawImage(img, (128 - img.width * r) / 2, (128 - img.height * r) / 2, img.width * r, img.height * r);
      const d = x.getImageData(0, 0, 128, 128).data; let x1 = 128, y1 = 128, x2 = 0, y2 = 0;
      for (let i = 0; i < 128 * 128; i++) if (d[i * 4] < 128) { const px = i % 128, py = (i / 128) | 0; x1 = Math.min(x1, px); x2 = Math.max(x2, px); y1 = Math.min(y1, py); y2 = Math.max(y2, py); }
      const c2 = document.createElement('canvas'); c2.width = c2.height = 16; const x2c = c2.getContext('2d'); x2c.fillStyle = '#fff'; x2c.fillRect(0, 0, 16, 16);
      const w = x2 - x1 + 1, h = y2 - y1 + 1, k = 16 / Math.max(w, h); x2c.imageSmoothingQuality = 'high';
      x2c.drawImage(c, x1, y1, w, h, (16 - w * k) / 2, (16 - h * k) / 2, w * k, h * k);
      const e = x2c.getImageData(0, 0, 16, 16).data; const v = []; for (let i = 0; i < 256; i++) v.push(255 - e[i * 4]); res.push(v);
    }
    return res;
  }, svgs);
  const n = vecs.length; const sim = [];
  const corr = (a, c) => { const ma = a.reduce((s, v) => s + v, 0) / a.length, mc = c.reduce((s, v) => s + v, 0) / c.length; let u = 0, va = 0, vc = 0; for (let i = 0; i < a.length; i++) { u += (a[i] - ma) * (c[i] - mc); va += (a[i] - ma) ** 2; vc += (c[i] - mc) ** 2; } return u / Math.sqrt(va * vc + 1e-9); };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) sim.push([i, j, corr(vecs[i], vecs[j])]);
  // つながりでグループ化
  const par = [...Array(n).keys()]; const f = i => par[i] === i ? i : (par[i] = f(par[i]));
  sim.filter(s => s[2] >= maxSim).forEach(([i, j]) => { par[f(i)] = f(j); });
  const groups = {}; for (let i = 0; i < n; i++) (groups[f(i)] = groups[f(i)] || []).push(i + 1);
  const multi = Object.values(groups).filter(g => g.length > 1);
  const cell = 180;
  const html = `<style>body{margin:0;font:13px sans-serif;background:#fff;width:${cols * (cell + 12) + 12}px}.g{display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:12px;padding:12px}.c{border:1px solid #ddd;height:${cell}px;position:relative;display:flex;align-items:center;justify-content:center}.c svg{max-width:85%;max-height:75%}.c b{position:absolute;left:6px;top:4px;font-size:12px}.c i{position:absolute;right:6px;bottom:4px;font-style:normal;font-size:11px;color:#b00}.t{padding:0 12px 12px}</style>
  <div class="g">${svgs.map((s, i) => { const g = Object.values(groups).find(g => g.includes(i + 1)); return `<div class="c"><b>${i + 1}</b>${s.replace(/<\?xml[^>]*>/, '')}${g.length > 1 ? `<i>似ている: ${g.filter(k => k !== i + 1).join(',')}</i>` : ''}</div>`; }).join('')}</div>
  <div class="t">${n}案 → 実質の案数 ${Object.keys(groups).length}（類似度 ${maxSim} 以上を同じ案とみなす）</div>`;
  await p.setContent(html); await (await p.$('body')).screenshot({ path: out }); await b.close();
  console.log(`${n}案 → 実質の案数 ${Object.keys(groups).length}`);
  multi.forEach(g => console.log('似ている組:', g.join(', ')));
  console.log('最も似ている5組:', sim.sort((a, c) => c[2] - a[2]).slice(0, 5).map(([i, j, v]) => `${i + 1}-${j + 1} ${v.toFixed(2)}`).join(' / '));
})();
