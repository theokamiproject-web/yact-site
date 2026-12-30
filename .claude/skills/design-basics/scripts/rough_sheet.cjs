// ラフ（SVG）を番号つきで一覧にし、似た案どうしを数値化する
// 使い方: node rough_sheet.cjs out.png a.svg b.svg ... [--max-sim 0.85] [--max-idea 0.92] [--cols 6]
// 類似度: 各案を外接枠に合わせて 16×16 に縮め、濃淡の相関（-1〜1）を取る（print-cover-pdf/review_sheet.py の骨格類似度と同じ考え方）
//   0.85以上の組は「同じ骨格の色違い・太さ違い」→ どちらかを捨てる。
//   出力の「実質の案数」は、0.85でつながる組をまとめたグループの数。30案出しても10を下回るなら発想が足りない
// 発想の数: 色を無視して8×8にぼかした粗い相関が0.92以上の組も同じ発想とみなす（屋根＋点2つ／点4つ のような数違いを拾う）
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
      const e = x2c.getImageData(0, 0, 16, 16).data; const v = []; for (let i = 0; i < 256; i++) v.push(255 - e[i * 4]);
      // 粗い尺度：色を無視（どれか1チャンネルでも濃ければインク）→ 外接枠を32pxに → ぼかし → 8×8
      const c3 = document.createElement('canvas'); c3.width = c3.height = 32; const x3 = c3.getContext('2d'); x3.fillStyle = '#fff'; x3.fillRect(0, 0, 32, 32);
      const k3 = 32 / Math.max(w, h); x3.drawImage(c, x1, y1, w, h, (32 - w * k3) / 2, (32 - h * k3) / 2, w * k3, h * k3);
      const g3 = x3.getImageData(0, 0, 32, 32); for (let i = 0; i < 1024; i++) { const m = Math.min(g3.data[i * 4], g3.data[i * 4 + 1], g3.data[i * 4 + 2]); const ink = m < 200 ? 0 : 255; g3.data[i * 4] = g3.data[i * 4 + 1] = g3.data[i * 4 + 2] = ink; } x3.putImageData(g3, 0, 0);
      const c4 = document.createElement('canvas'); c4.width = c4.height = 8; const x4 = c4.getContext('2d'); x4.filter = 'blur(1.5px)'; x4.imageSmoothingQuality = 'high'; x4.drawImage(c3, 0, 0, 8, 8);
      const e4 = x4.getImageData(0, 0, 8, 8).data; const v8 = []; for (let i = 0; i < 64; i++) v8.push(255 - e4[i * 4]);
      res.push({ v, v8 });
    }
    return res;
  }, svgs);
  const n = vecs.length; const sim = [], sim8 = [];
  const maxIdea = +opt('max-idea', 0.92);
  const corr = (a, c) => { const ma = a.reduce((s, v) => s + v, 0) / a.length, mc = c.reduce((s, v) => s + v, 0) / c.length; let u = 0, va = 0, vc = 0; for (let i = 0; i < a.length; i++) { u += (a[i] - ma) * (c[i] - mc); va += (a[i] - ma) ** 2; vc += (c[i] - mc) ** 2; } return u / Math.sqrt(va * vc + 1e-9); };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { sim.push([i, j, corr(vecs[i].v, vecs[j].v)]); sim8.push([i, j, corr(vecs[i].v8, vecs[j].v8)]); }
  // つながりでグループ化
  const par = [...Array(n).keys()]; const f = i => par[i] === i ? i : (par[i] = f(par[i]));
  sim.filter(s => s[2] >= maxSim).forEach(([i, j]) => { par[f(i)] = f(j); });
  const groups = {}; for (let i = 0; i < n; i++) (groups[f(i)] = groups[f(i)] || []).push(i + 1);
  const multi = Object.values(groups).filter(g => g.length > 1);
  // 発想の近さ：粗い尺度（8×8・色無視）でつながる組。点の数・線の数だけ違う案を拾う
  const par2 = [...Array(n).keys()]; const f2 = i => par2[i] === i ? i : (par2[i] = f2(par2[i]));
  sim.filter(s => s[2] >= maxSim).forEach(([i, j]) => { par2[f2(i)] = f2(j); });
  sim8.filter(s => s[2] >= maxIdea).forEach(([i, j]) => { par2[f2(i)] = f2(j); });
  const ideas = {}; for (let i = 0; i < n; i++) (ideas[f2(i)] = ideas[f2(i)] || []).push(i + 1);
  const ideaMulti = Object.values(ideas).filter(g => g.length > 1);
  const cell = 180;
  const html = `<style>body{margin:0;font:13px sans-serif;background:#fff;width:${cols * (cell + 12) + 12}px}.g{display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:12px;padding:12px}.c{border:1px solid #ddd;height:${cell}px;position:relative;display:flex;align-items:center;justify-content:center}.c svg{max-width:85%;max-height:75%}.c b{position:absolute;left:6px;top:4px;font-size:12px}.c i{position:absolute;right:6px;bottom:4px;font-style:normal;font-size:11px;color:#b00}.t{padding:0 12px 12px}</style>
  <div class="g">${svgs.map((s, i) => { const g = Object.values(groups).find(g => g.includes(i + 1)); return `<div class="c"><b>${i + 1}</b>${s.replace(/<\?xml[^>]*>/, '')}${g.length > 1 ? `<i>似ている: ${g.filter(k => k !== i + 1).join(',')}</i>` : (Object.values(ideas).find(q => q.includes(i + 1)).length > 1 ? `<i style="color:#c60">発想が近い: ${Object.values(ideas).find(q => q.includes(i + 1)).filter(k => k !== i + 1).join(',')}</i>` : '')}</div>`; }).join('')}</div>
  <div class="t">${n}案 → 実質の案数 ${Object.keys(groups).length}（類似度 ${maxSim} 以上を同じ案とみなす）／発想の数 ${Object.keys(ideas).length}（粗い類似度 ${maxIdea} 以上も同じ発想とみなす）<br>発想が近い組: ${ideaMulti.map(g => g.join('-')).join(' / ') || 'なし'}</div>`;
  await p.setContent(html); await (await p.$('body')).screenshot({ path: out }); await b.close();
  console.log(`${n}案 → 実質の案数 ${Object.keys(groups).length}`);
  multi.forEach(g => console.log('似ている組:', g.join(', ')));
  console.log(`発想の数 ${Object.keys(ideas).length}（粗い類似度 ${maxIdea} 以上）`); ideaMulti.forEach(g => console.log('発想が近い組:', g.join(', ')));
  console.log('粗い尺度で近い8組:', sim8.slice().sort((a, c) => c[2] - a[2]).slice(0, +(process.env.TOPN || 8)).map(([i, j, v]) => `${i + 1}-${j + 1} ${v.toFixed(2)}`).join(' / '));
  console.log('最も似ている5組:', sim.sort((a, c) => c[2] - a[2]).slice(0, 5).map(([i, j, v]) => `${i + 1}-${j + 1} ${v.toFixed(2)}`).join(' / '));
})();
