import { layoutTitle } from '../../scripts/title_optical.mjs';
import fs from 'node:fs';
const nm = process.env.NM; // 例: NM=/path/to/node_modules node title_c.mjs
const t = layoutTitle({ nm, text: '灯台守の娘', kana: 0.86, gap: 0.08 });
// 「台」の口の内側（カウンター）を探す：サブパスの外接枠のうち、字の下半分にあって最も小さいもの
const g = t.glyphs[1]; const subs = g.d.split(/(?=M)/).filter(Boolean);
const bb = s => { const n = s.match(/-?\d+(\.\d+)?/g).map(Number); const xs = n.filter((_, i) => i % 2 == 0), ys = n.filter((_, i) => i % 2 == 1); return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) }; };
const mid = (g.box.y1 + g.box.y2) / 2;
const holes = subs.map(s => ({ s, b: bb(s) })).filter(o => o.b.y1 > mid).sort((a, b) => (a.b.x2 - a.b.x1) * (a.b.y2 - a.b.y1) - (b.b.x2 - b.b.x1) * (b.b.y2 - b.b.y1));
const h = holes[0].b; const cx = (h.x1 + h.x2) / 2, cy = (h.y1 + h.y2) / 2, r = Math.min(h.x2 - h.x1, h.y2 - h.y1) * 0.32;
console.log('口の内側', h, 'r', r.toFixed(1));
const lamp = `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"/>`;
const m = 10, b = t.box;
const vb = `${(b.x - m).toFixed(1)} ${(b.y - m).toFixed(1)} ${(b.w + 2 * m).toFixed(1)} ${(b.h + 2 * m).toFixed(1)}`;
fs.writeFileSync('t_lamp.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="#1d1d1b"><path d="${t.d}"/>${lamp}</svg>`);
// 崩しすぎ版：置換を3か所（灯の点を炎、台に灯、娘の最終画を延長）→ 比較用
const g0 = t.glyphs[0].box, g4 = t.glyphs[4].box;
const flame = `<path d="M${((g0.x1+g0.x2)/2).toFixed(1)} ${(g0.y1 - 34).toFixed(1)} q12 18 0 28 q-12 -10 0 -28z"/>`;
const tower = `<rect x="${((g4.x1 + g4.x2) / 2 - 3).toFixed(1)}" y="${g4.y2.toFixed(1)}" width="6" height="60"/>`;
const vb2 = `${(b.x - m).toFixed(1)} ${(b.y - m - 36).toFixed(1)} ${(b.w + 2 * m).toFixed(1)} ${(b.h + 2 * m + 96).toFixed(1)}`;
fs.writeFileSync('t_over.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb2}" fill="#1d1d1b"><path d="${t.d}"/>${lamp}${flame}${tower}</svg>`);
