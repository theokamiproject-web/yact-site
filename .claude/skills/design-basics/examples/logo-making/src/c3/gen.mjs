import { skel, font, place, wOf, svg, save, INK } from '../h.mjs';
const st = (d, w = 3) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// 「人」の骨格（屋根の形をしている）
const HITO = { em: 100, glyphs: [{ ch: '人', strokes: [[[50, 8], [48, 40, 36, 70, 10, 92]], [[46, 38], [58, 66, 74, 84, 92, 92]]] }] };
const hito = s => skel(HITO, s);
const jit = (d, a = 1.2, seed = 1) => { let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280 - .5; return d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (m, x, y) => `${(+x + rnd() * a).toFixed(1)} ${(+y + rnd() * a).toFixed(1)}`); };
const R = [];
// F1 屋根線＋人（点）
for (const n of [2, 3, 4]) R.push(svg(70, 50, st('M4 24L35 4L66 24', 5) + Array.from({ length: n }, (_, i) => `<circle cx="${35 + (i - (n - 1) / 2) * 13}" cy="40" r="${i == 0 || i == n - 1 ? 5 : 4}"/>`).join('')));
R.push(svg(70, 50, st('M4 24L35 4L66 24', 5) + `<circle cx="35" cy="36" r="10"/>`));
R.push(svg(70, 50, st('M4 30L35 4L66 30', 3) + st('M20 48V34M35 48V30M50 48V34', 4)));
// F2 「人」が屋根
{ const h = hito('w=10'); R.push(svg(60, 60, place(h, 0, 0, 60))); }
{ const h = hito('w=9'), s = hito('w=12'); R.push(svg(70, 60, place(h, 0, 0, 40) + [0, 1, 2].map(i => place(s, 12 + i * 16, 42, 16)).join(''))); }
{ const h = hito('w=8'); R.push(svg(60, 60, [0, 1, 2].map(i => place(h, i * 6, i * 10, 60 - i * 20)).join(''))); }
{ const h = hito('w=10'); R.push(svg(60, 60, `<circle cx="30" cy="30" r="29" fill="none" stroke="${INK}" stroke-width="3"/>` + place(h, 15, 12, 34))); }
{ const h = hito('brush=30:0.2,w=14'); R.push(svg(60, 60, place(h, 0, 0, 60))); }
// F3 家のシルエットに抜き
R.push(svg(60, 60, `<path d="M0 26L30 2L60 26V60H0Z"/>` + [18, 30, 42].map(x => `<circle cx="${x}" cy="42" r="5" fill="#fff"/>`).join('')));
R.push(svg(60, 60, `<path d="M0 26L30 2L60 26V60H0Z"/><path d="M22 60V40A8 8 0 0 1 38 40V60Z" fill="#fff"/>`));
R.push(svg(60, 60, `<path d="M0 26L30 2L60 26V60H0Z"/>` + place(hito('w=12'), 16, 30, 26, 'fill="#fff"')));
R.push(svg(60, 60, `<path d="M0 26L30 2L60 26V60H0Z" fill="none" stroke="${INK}" stroke-width="3"/><rect x="24" y="34" width="12" height="12"/>`));
R.push(svg(60, 60, `<path d="M0 30L30 4L60 30Z"/>` + [12, 24, 36, 48].map(x => `<rect x="${x - 3}" y="36" width="6" height="22" rx="3"/>`).join('')));
// F4 傘・アーチ
R.push(svg(70, 50, `<path d="M2 26A33 22 0 0 1 68 26Z"/>` + st('M35 26V44Q35 48 31 48', 3)));
R.push(svg(70, 50, `<path d="M2 26A33 22 0 0 1 68 26Z"/>` + [22, 35, 48].map(x => `<circle cx="${x}" cy="38" r="5"/>`).join('')));
R.push(svg(70, 50, st('M4 48V22A31 22 0 0 1 66 22V48', 4) + `<circle cx="35" cy="36" r="6"/>`));
R.push(svg(70, 40, st('M4 36Q35 -10 66 36', 5)));
R.push(svg(70, 50, `<path d="M0 22L35 0L70 22L62 22L35 6L8 22Z"/>` + `<circle cx="35" cy="34" r="12" fill="none" stroke="${INK}" stroke-width="3"/>`));
// F5 文字
{ const t = font({ text: 'ひとつ屋根', family: 'zen-maru-gothic', weight: 700, dir: 'h', kana: 0.9, gap: 0.06 }); R.push(svg(wOf(t, 22), 22, place(t, 0, 0, 22))); }
{ const t = font({ text: 'ひとつ屋根', family: 'shippori-mincho-b1', weight: 800, dir: 'v', kana: 0.84, gap: 0.08 }); R.push(svg(wOf(t, 90), 90, place(t, 0, 0, 90))); }
{ const t = font({ text: 'ひとつ屋根', family: 'zen-maru-gothic', weight: 700, dir: 'h', kana: 0.9, gap: 0.06 }); const w = wOf(t, 18); R.push(svg(w, 44, st(`M2 18L${w / 2} 2L${w - 2} 18`, 3) + place(t, 0, 24, 18))); }
{ const t = font({ text: '屋根', family: 'shippori-mincho-b1', weight: 800, dir: 'h' }); R.push(svg(wOf(t, 36), 50, place(t, 0, 14, 36) + `<text x="0" y="10" font-size="11" font-family="sans-serif">ひとつ</text>`)); }
{ const t = font({ text: 'ひとつ屋根', family: 'zen-maru-gothic', weight: 700, dir: 'h', kana: 0.9, gap: 0.06 }); const w = wOf(t, 16); R.push(svg(w + 40, 40, place(hito('w=10'), 0, 2, 36) + place(t, 40, 12, 16))); }
// F6 手描き風の線
for (let i = 0; i < 5; i++) { const ds = ['M4 30L35 4L66 30', 'M6 40Q35 -6 64 40', 'M4 30L35 4L66 30M22 30V50M48 30V50', 'M8 46L35 6L62 46M26 46L35 30L44 46', 'M4 26L35 4L66 26M14 20V48H56V20']; R.push(svg(70, 52, st(jit(ds[i], 3, i + 3), 4))); }
R.forEach((s, i) => save(`r/${String(i + 1).padStart(2, '0')}.svg`, s));
