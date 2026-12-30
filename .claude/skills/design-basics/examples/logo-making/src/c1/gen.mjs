import { skel, place, wOf, svg, save, INK } from '../h.mjs';
const J = 'kodama.json';
const T = s => skel(J, s + ',gap=0.1');
const ko = { em: 100, glyphs: [JSON.parse(await (await import('node:fs')).promises.readFile(J, 'utf8')).glyphs[0]] };
const K = s => skel(ko, s);
const st = (d, w = 3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`;
const arcs = (cx, cy, rs, a0 = -45, a1 = 45, w = 3) => rs.map(r => { const p = a => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return st(`M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`, w); }).join('');
const R = [];
const t10 = T('w=10'), H = 40;
// F1 文字だけ（書き味違い）
for (const s of ['w=10', 'w=13,cap=square,join=miter', 'w=14,hollow=2.6', 'brush=30:0.18,w=16', 'brush=0:0.25,w=14']) { const t = T(s); R.push(svg(wOf(t, H), H, place(t, 0, 0, H))); }
// F2 反復（余韻）
R.push(svg(wOf(t10, H) * 1.9, H, place(t10, 0, 0, H) + place(t10, wOf(t10, H) + 6, H * 0.35, H * 0.6) + place(t10, wOf(t10, H) * 1.6 + 10, H * 0.62, H * 0.36)));
R.push(svg(wOf(t10, H), H * 2.2, place(t10, 0, 0, H) + place(T('w=14,hollow=2.6'), 0, H * 1.15, H * 0.75)));
R.push(svg(wOf(t10, H) + 12, H + 12, place(T('w=14,hollow=2.6'), 12, 12, H) + place(T('w=14,hollow=2.6'), 6, 6, H) + place(t10, 0, 0, H)));
{ const k = K('w=10'); R.push(svg(wOf(k, H) * 2.4, H, place(k, 0, 0, H) + place(k, wOf(k, H) + 4, H * .2, H * .7) + place(k, wOf(k, H) * 1.8 + 6, H * .4, H * .45))); }
R.push(svg(wOf(t10, H), H * 1.6, place(t10, 0, 0, H) + [1, 2, 3].map(i => st(`M0 ${H + 4 + i * 5}H${wOf(t10, H) * (1 - i * 0.25)}`, 2.2 - i * .5)).join('')));
// F3 波紋マーク
R.push(svg(60, 60, `<circle cx="14" cy="30" r="6"/>` + arcs(14, 30, [16, 26, 36])));
R.push(svg(60, 60, `<circle cx="30" cy="30" r="5"/>` + [12, 20, 28].map(r => `<circle cx="30" cy="30" r="${r}" fill="none" stroke="${INK}" stroke-width="3"/>`).join('')));
R.push(svg(80, 50, `<circle cx="40" cy="25" r="5"/>` + arcs(40, 25, [13, 21, 29]) + arcs(40, 25, [13, 21, 29], 135, 225)));
{ const k = K('w=12'); R.push(svg(70, 70, place(k, 22, 24, 22) + `<circle cx="35" cy="35" r="26" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="35" cy="35" r="33" fill="none" stroke="${INK}" stroke-width="1.6"/>`)); }
R.push(svg(60, 60, st('M30 30 m0 -3 a3 3 0 1 1 -3 3 a9 9 0 0 1 9 -9 a14 14 0 0 1 14 14 a20 20 0 0 1 -20 20 a26 26 0 0 1 -26 -26', 3)));
// F4 山と谷
R.push(svg(90, 50, st('M0 50L22 10L40 40L58 14L80 50', 3.5) + arcs(40, 22, [8, 14], -60, 60, 2.4)));
R.push(svg(wOf(t10, 30), 70, st(`M0 30L${wOf(t10, 30) * .3} 4L${wOf(t10, 30) * .5} 22L${wOf(t10, 30) * .7} 6L${wOf(t10, 30)} 30`, 3) + place(t10, 0, 40, 30)));
R.push(svg(60, 50, `<path d="M0 50L30 0L60 50Z"/><path d="M14 50L30 22L46 50Z" fill="#fff"/>`));
R.push(svg(80, 50, st('M0 50L26 8L52 50', 3.5) + st('M30 20Q46 10 62 22Q72 30 80 26', 2.5) + st('M36 30Q50 24 64 34', 1.6)));
R.push(svg(80, 40, st('M0 0Q40 70 80 0', 4) + `<circle cx="40" cy="12" r="5"/>`));
// F5 線の残響
{ const p = s => skel(ko, s); const a = p('w=10'), b = p('w=2.5'); R.push(svg(70, 50, place(a, 0, 0, 44) + place(b, 10, 2, 44) + place(b, 18, 4, 44))); }
{ const k = K('w=10'), kk = K('w=14,hollow=2.4'); R.push(svg(70, 70, place(kk, 0, 0, 70) + place(k, 20, 20, 30))); }
{ const g = JSON.parse((await import('node:fs')).readFileSync(J, 'utf8')).glyphs; let x = 0, body = ''; for (const gl of g) { const a = skel({ em: 100, glyphs: [gl] }, 'w=11'), b = skel({ em: 100, glyphs: [gl] }, 'w=14,hollow=1.8'); body += place(b, x + 6, 4, 40) + place(a, x, 0, 40); x += wOf(a, 40) + 12; } R.push(svg(x, 46, body)); }
R.push(svg(60, 40, [0, 1, 2].map(i => st(`M${i * 6} ${8 + i * 12}H${60 - i * 6}`, 5 - i * 1.4)).join('')));
R.push(svg(60, 46, st('M6 8H46Q50 8 48 12L40 20', 5) + st('M4 34Q4 42 16 42H56', 5) + st('M10 14H40', 1.4) + st('M10 38H50', 1.4)));
// F6 囲み
R.push(svg(80, 80, `<circle cx="40" cy="40" r="38" fill="none" stroke="${INK}" stroke-width="3"/>` + place(t10, 40 - wOf(t10, 18) / 2, 31, 18)));
{ const k = K('w=13'); R.push(svg(70, 70, `<circle cx="35" cy="35" r="34"/>` + place(k, 35 - wOf(k, 30) / 2, 20, 30, 'fill="#fff"'))); }
{ const g = JSON.parse((await import('node:fs')).readFileSync(J, 'utf8')).glyphs; let y = 0, body = ''; for (const gl of g) { const a = skel({ em: 100, glyphs: [gl] }, 'w=11'); body += place(a, 20 - wOf(a, 30) / 2, y, 30); y += 36; } R.push(svg(40, y, body)); }
R.push(svg(90, 60, `<path d="M8 4H82Q88 4 88 10V40Q88 46 82 46H34L20 58L22 46H8Q2 46 2 40V10Q2 4 8 4Z" fill="none" stroke="${INK}" stroke-width="3"/>` + place(t10, 45 - wOf(t10, 22) / 2, 14, 22)));
{ const k = K('w=13'); R.push(svg(60, 60, `<rect x="0" y="0" width="60" height="60" rx="6"/>` + place(k, 30 - wOf(k, 34) / 2, 13, 34, 'fill="#fff"'))); }
R.forEach((s, i) => save(`r/${String(i + 1).padStart(2, '0')}.svg`, s));
console.log(R.length);
