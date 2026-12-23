// 骨格の違う縮小図（灰色）を並べ、案どうしの違いを数える。使い方: node frames.cjs 内容.json 出力.png [--pick A,C,E]
// 内容.json: {"title","catch","date","place","photo"(省略可),"size":[148,210](省略=A4)}。箱はいつもA4のmmで書く（A5・B5は同じ比なので、題名のptだけ換算する）。選び方と手順は references/frames.md
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [, , inp, out, ...r] = process.argv; const k = r.indexOf('--pick'); const c = JSON.parse(fs.readFileSync(inp, 'utf8'));
// 箱は [左,上,幅,高さ]（A4のmm）。hero=主役、t=題名（v=縦組み）、s=惹句、i=日時と会場、n=そのほかの情報、at=比べる5項目
const F = {
  A: { n: '柱', hero: [[0, 0, 140, 145]], dark: [140, 0, 70, 145], t: [150, 14, 50, 120, 1], light: 1, s: [12, 150, 120, 10], i: [12, 170, 88, 60], x: [[110, 170, 88, 60], [12, 245, 186, 36]], at: ['上・大', '上', '縦', '2段', '下'] },
  B: { n: '全面', hero: [[0, 0, 210, 297]], t: [12, 190, 186, 42], light: 1, s: [12, 176, 186, 10], i: [12, 240, 186, 18], x: [[12, 264, 186, 20]], at: ['全面', '下', '横', '帯', '上'] },
  C: { n: '余白', hero: [[118, 180, 92, 117]], t: [14, 22, 150, 40], s: [14, 70, 90, 10], i: [14, 214, 90, 24], x: [[14, 246, 90, 36]], at: ['下の隅・小', '上', '横', '1列', '中央'] },
  D: { n: '対角', hero: [[70, 110, 140, 187]], t: [16, 14, 46, 170, 1], s: [96, 22, 100, 10], i: [96, 44, 100, 30], x: [[12, 216, 50, 68]], at: ['下・大', '上', '縦', '2か所に分ける', '上'] },
  E: { n: '題字', hero: [[0, 196, 210, 18]], t: [10, 14, 190, 176], s: [12, 222, 186, 10], i: [12, 240, 88, 42], x: [[110, 240, 88, 42]], at: ['なし（細い帯）', '全面', '横', '2段', 'なし'] },
  F: { n: '横帯', hero: [[0, 92, 210, 88]], t: [12, 24, 186, 44], s: [12, 74, 186, 10], i: [12, 194, 60, 88], x: [[77, 194, 56, 88], [142, 194, 56, 88]], at: ['中央の帯', '上', '横', '3列', '上'] },
  G: { n: 'コマ', hero: [[0, 0, 105, 76], [105, 76, 105, 76], [0, 152, 105, 76]], dark: [105, 0, 105, 76], t: [111, 12, 94, 40], light: 1, s: [111, 58, 94, 10], i: [6, 86, 92, 56], x: [[112, 160, 92, 60], [12, 238, 186, 46]], at: ['コマに分ける', '上', '横', 'コマの中', 'なし'] },
};
// 自分の骨格は 内容.json の frames に書く（A〜G と同じ形。例 "frames":{"H":{"n":"楔","hero":[[14,60,80,70]],"t":[70,80,130,200],"s":[..],"i":[..],"x":[[..]],"at":[5項目]}}）
Object.assign(F, c.frames || {});
const pick = (k >= 0 ? r[k + 1].split(',') : Object.keys(F)); const bad = pick.filter(p => !F[p]); if (bad.length) { console.error('骨格は A〜G と、内容.json の frames: ' + bad); process.exit(1); }
const S = 1.9, px = v => (v * S).toFixed(1) + 'px', box = (b, st, h = '') => `<div style="position:absolute;left:${px(b[0])};top:${px(b[1])};width:${px(b[2])};height:${px(b[3])};${st}">${h}</div>`;
const esc = s => String(s || '').replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
const img = c.photo ? 'data:image/' + (/png$/i.test(c.photo) ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(path.resolve(path.dirname(inp), c.photo)).toString('base64') : null;
const lines = b => box(b, `background:repeating-linear-gradient(#aaa 0 ${px(1.6)},transparent ${px(1.6)} ${px(6)})`);
// 題名の字の大きさ：箱に入る行数（1〜4）のうち、いちばん大きくなるもの
const fit = (n, w, h) => Math.max(...[1, 2, 3, 4].map(l => Math.min(w / Math.ceil(n / l) * .97, h / l / 1.12)));
const one = p => { const f = F[p], n = [...c.title].length, z = f.t[4] ? fit(n, f.t[3], f.t[2]) : fit(n, f.t[2], f.t[3]);
  return `<figure><div class="pg">${f.hero.map(b => box(b, img ? `background:url(${img}) center/cover;filter:grayscale(1)` : 'background:#8a8a8a')).join('')}${f.dark ? box(f.dark, 'background:#222') : ''}
  ${p === 'B' ? box([0, 150, 210, 147], 'background:linear-gradient(transparent,rgba(0,0,0,.8) 30%)') : ''}${box(f.t, `font:900 ${px(z)}/1.12 'Noto Sans CJK JP','Noto Sans JP',sans-serif;word-break:break-all;color:${f.light ? '#fff' : '#111'};${f.t[4] ? 'writing-mode:vertical-rl' : ''}`, esc(c.title))}
  ${box(f.s, `font:500 ${px(6)}/1.2 'Noto Sans CJK JP',sans-serif;white-space:nowrap;overflow:hidden;color:${(f.light && p !== 'A') ? '#fff' : '#333'}`, esc(c.catch))}${box(f.i, `font:700 ${px(6.4)}/1.35 'Noto Sans CJK JP',sans-serif;color:${p === 'B' ? '#fff' : '#111'}`, esc(c.date) + '<br>' + esc(c.place))}${f.x.map(lines).join('')}</div><figcaption>${p} ${f.n}（題名 約${Math.round(z / 0.3528 * (c.size ? c.size[0] / 210 : 1))}pt）</figcaption></figure>`; };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 60 + pick.length * 429, height: 660 } });
  await pg.setContent(`<meta charset=utf-8><style>*{margin:0;box-sizing:border-box}body{background:#ddd;padding:20px;display:flex;gap:30px;font:16px sans-serif}.pg{position:relative;width:${px(210)};height:${px(297)};background:#f4f4f4;overflow:hidden}figcaption{padding-top:10px}</style>${pick.map(one).join('')}`);
  await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: out }); await b.close();
  const N = ['主役', '題名の位置', '題名の向き', '情報の形', '余白'];
  pick.forEach(p => console.log(`${p} ${F[p].n}: ` + F[p].at.map((v, i) => `${N[i]}=${v}`).join('／')));
  for (let i = 0; i < pick.length; i++) for (let j = i + 1; j < pick.length; j++) { const d = F[pick[i]].at.filter((v, m) => v !== F[pick[j]].at[m]).length; console.log(`${pick[i]}と${pick[j]}: ${d}/5項目ちがう` + (d < 3 ? ' ← 近い。入れ替える' : '')); }
  if (pick.length === 3 && new Set(pick.map(p => !!F[p].t[4])).size === 1) console.log('注意: 3案とも題名の向きが同じ。A か D と、横組みの案を混ぜると違いが見えやすい');
})();
