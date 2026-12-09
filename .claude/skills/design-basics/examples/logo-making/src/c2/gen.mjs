import { font, place, wOf, svg, save, INK } from '../h.mjs';
const st = (d, w = 3, j = 'round') => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="${j}" stroke-linejoin="${j}"/>`;
const P = (cx, cy, r, a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
const crystal = (cx, cy, r, w = 3, branch = 0.35) => [0, 60, 120, 180, 240, 300].map(a => { const [x, y] = P(cx, cy, r, a - 90); const [bx, by] = P(cx, cy, r * 0.6, a - 90); const [l1x, l1y] = P(bx, by, r * branch, a - 90 - 45), [l2x, l2y] = P(bx, by, r * branch, a - 90 + 45); return st(`M${cx} ${cy}L${x} ${y}M${bx} ${by}L${l1x} ${l1y}M${bx} ${by}L${l2x} ${l2y}`, w); }).join('');
const hex = (cx, cy, r) => 'M' + [0, 1, 2, 3, 4, 5].map(k => P(cx, cy, r, k * 60 - 90).join(' ')).join('L') + 'Z';
const flame = (cx, cy, s) => `<path d="M${cx} ${cy - s} C ${cx + s * .55} ${cy - s * .2}, ${cx + s * .45} ${cy + s * .6}, ${cx} ${cy + s * .6} C ${cx - s * .45} ${cy + s * .6}, ${cx - s * .55} ${cy - s * .1}, ${cx - s * .12} ${cy - s * .35} C ${cx - s * .05} ${cy - s * .1}, ${cx + s * .05} ${cy - s * .5}, ${cx} ${cy - s} Z"/>`;
const tv = (o = {}) => font({ text: '雪あかり', family: 'shippori-mincho-b1', weight: 800, dir: 'v', kana: 0.84, gap: 0.08, ...o });
const th = (o = {}) => font({ text: '雪あかり', family: 'shippori-mincho-b1', weight: 800, dir: 'h', kana: 0.84, gap: 0.06, ...o });
const R = [];
// F1 結晶
R.push(svg(60, 60, crystal(30, 30, 28)));
R.push(svg(60, 60, crystal(30, 30, 28, 5, 0.25)));
R.push(svg(60, 60, `<path d="${hex(30, 30, 28)}" fill="none" stroke="${INK}" stroke-width="3"/>` + crystal(30, 30, 18, 2.4)));
R.push(svg(60, 60, [0, 60, 120].map(a => `<rect x="27" y="2" width="6" height="56" transform="rotate(${a} 30 30)"/>`).join('')));
R.push(svg(60, 60, [0, 1, 2, 3, 4, 5].map(k => { const [x, y] = P(30, 30, 18, k * 60 - 90); return `<circle cx="${x}" cy="${y}" r="7"/>`; }).join('') + `<circle cx="30" cy="30" r="7"/>`));
// F2 かまくら
R.push(svg(70, 44, `<path d="M0 44A35 35 0 0 1 70 44Z"/><path d="M26 44V32A9 9 0 0 1 44 32V44Z" fill="#fff"/>` + flame(35, 36, 6).replace('<path', '<path fill="' + INK + '"')));
R.push(svg(70, 44, st('M2 44A33 33 0 0 1 68 44', 3.5) + `<path d="M26 44V32A9 9 0 0 1 44 32V44Z"/>`));
R.push(svg(70, 44, `<path d="M0 44A35 35 0 0 1 70 44Z"/>` + flame(35, 30, 9).replace('<path', '<path fill="#fff"')));
R.push(svg(90, 44, `<path d="M0 44A24 24 0 0 1 48 44Z"/><path d="M40 44A25 25 0 0 1 90 44Z" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="24" cy="34" r="4" fill="#fff"/>`));
R.push(svg(70, 60, st('M2 58A33 33 0 0 1 68 58', 3) + st('M12 58A23 23 0 0 1 58 58', 2) + st('M22 58A13 13 0 0 1 48 58', 1.4) + `<circle cx="35" cy="54" r="3"/>`));
// F3 灯籠・窓
R.push(svg(50, 60, `<rect x="0" y="10" width="50" height="50" rx="2"/><rect x="12" y="22" width="26" height="26" fill="#fff"/>` + flame(25, 38, 8).replace('<path', `<path fill="${INK}"`) + `<path d="M0 10L25 0L50 10Z"/>`));
R.push(svg(60, 60, [0, 1, 2].map(i => [0, 1, 2].map(j => `<rect x="${i * 20 + 1}" y="${j * 20 + 1}" width="18" height="18" ${i == 1 && j == 1 ? '' : 'fill="none" stroke="' + INK + '" stroke-width="2"'}/>`).join('')).join('')));
R.push(svg(60, 60, `<rect x="1" y="1" width="58" height="58" fill="none" stroke="${INK}" stroke-width="3"/>` + st('M30 1V59M1 30H59', 2) + `<circle cx="44" cy="44" r="7"/>`));
R.push(svg(40, 70, st('M6 12H34L30 62H10Z', 3) + st('M2 12L20 2L38 12', 3) + flame(20, 40, 9).replace('<path', `<path fill="${INK}"`)));
R.push(svg(60, 60, `<circle cx="30" cy="30" r="29"/><rect x="18" y="18" width="24" height="24" fill="#fff"/>` + flame(30, 32, 7)));
// F4 文字
{ const t = tv(); R.push(svg(wOf(t, 90), 90, place(t, 0, 0, 90))); }
{ const t = th(); R.push(svg(wOf(t, 26), 26, place(t, 0, 0, 26))); }
{ const a = font({ text: '雪', family: 'shippori-mincho-b1', weight: 800, dir: 'h' }), b = font({ text: 'あかり', family: 'shippori-mincho-b1', weight: 800, dir: 'v', kana: 1, gap: 0.05 }); R.push(svg(wOf(a, 60) + wOf(b, 60) + 4, 60, place(a, 0, 0, 60) + place(b, wOf(a, 60) + 4, 0, 60))); }
{ const t = tv(); R.push(svg(wOf(t, 90), 90, place(t, 0, 0, 90, `fill="none" stroke="${INK}" stroke-width="${2.4 * t.box.h / 90}"`))); }
{ const t = th({ family: 'zen-maru-gothic', weight: 700 }); R.push(svg(wOf(t, 26), 26, place(t, 0, 0, 26))); }
// F5 結晶＋炎
R.push(svg(60, 60, crystal(30, 30, 28, 3) + `<circle cx="30" cy="30" r="9" fill="#fff"/>` + flame(30, 31, 8)));
R.push(svg(60, 60, `<path d="${hex(30, 30, 29)}"/>` + flame(30, 32, 14).replace('<path', '<path fill="#fff"')));
R.push(svg(60, 60, [0, 60, 120, 180, 240, 300].map(a => flame(30, 13, 9).replace('<path', `<path transform="rotate(${a} 30 30)"`)).join('')));
R.push(svg(60, 60, crystal(30, 30, 28, 3).replace(/stroke="#1d1d1b"/g, 'stroke="#1d1d1b" stroke-dasharray="1 0"') + flame(30, 6, 5)));
R.push(svg(70, 60, crystal(22, 30, 20, 2.6) + flame(56, 34, 13)));
// F6 降る・点
R.push(svg(60, 60, Array.from({ length: 25 }, (_, i) => `<circle cx="${(i % 5) * 13 + 4}" cy="${((i / 5) | 0) * 13 + 4}" r="${i == 12 ? 6 : 2.4}"/>`).join('')));
R.push(svg(60, 60, Array.from({ length: 12 }, (_, i) => { const [x, y] = P(30, 30, 26, i * 30); return `<circle cx="${x}" cy="${y}" r="3"/>`; }).join('') + flame(30, 32, 11)));
R.push(svg(40, 70, Array.from({ length: 6 }, (_, i) => `<circle cx="${20 + (i % 2 ? 8 : -8)}" cy="${i * 10 + 4}" r="${2 + i * 0.6}"/>`).join('') + flame(20, 64, 6)));
{ const t = th(); R.push(svg(wOf(t, 22), 50, Array.from({ length: 8 }, (_, i) => `<circle cx="${i * wOf(t, 22) / 7}" cy="${6 + (i % 3) * 5}" r="2"/>`).join('') + place(t, 0, 26, 22))); }
R.push(svg(60, 60, `<circle cx="30" cy="30" r="28" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="2 5"/><circle cx="30" cy="30" r="12"/>`));
R.forEach((s, i) => save(`r/${String(i + 1).padStart(2, '0')}.svg`, s));
