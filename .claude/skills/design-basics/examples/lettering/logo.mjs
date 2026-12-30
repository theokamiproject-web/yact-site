import { layoutTitle, gaps } from '../../scripts/title_optical.mjs';
import fs from 'node:fs';
const nm = process.env.NM; // 例: NM=/path/to/node_modules node logo.mjs
const mk = (mode, family, weight, gap) => layoutTitle({ nm, text: 'ともしび', family, weight, dir: 'h', kana: 1, gap, mode });
// マーク：円（灯りの輪）の中に、しずく形の炎。線幅 sw ＝ 文字の縦画の太さに合わせる
const mark = (cx, cy, R, sw) => { const k = R; // 炎：先端を右へ流し、左に切れ込みを1つ（左右対称にすると水滴に見える）
  const P = (x, y) => `${(cx + x * k).toFixed(1)} ${(cy + y * k).toFixed(1)}`;
  return `<circle cx="${cx}" cy="${cy}" r="${R - sw / 2}" fill="none" stroke="#1d1d1b" stroke-width="${sw}"/>` +
  `<path d="M${P(0.12, -0.56)} C ${P(0.05, -0.3)} ${P(0.38, -0.2)} ${P(0.34, 0.12)} C ${P(0.32, 0.36)} ${P(0.14, 0.46)} ${P(-0.02, 0.46)} C ${P(-0.24, 0.46)} ${P(-0.36, 0.3)} ${P(-0.32, 0.08)} C ${P(-0.3, -0.06)} ${P(-0.2, -0.14)} ${P(-0.16, -0.24)} C ${P(-0.1, -0.12)} ${P(-0.06, -0.06)} ${P(0, -0.04)} C ${P(-0.02, -0.24)} ${P(0.08, -0.4)} ${P(0.12, -0.56)} Z" fill="#1d1d1b"/>`; };
function lockup(file, t, sw, fg = '#1d1d1b', bg = 'none') {
  const b = t.box; const R = b.h * 0.75; const u = sw; // 単位 u＝線幅。マークと文字の間 3u、周囲のアキ 2u
  const cx = b.x - 3 * u - R, cy = b.y + b.h / 2;
  const x0 = cx - R - 2 * u, y0 = cy - R - 2 * u, W = (b.x + b.w + 2 * u) - x0, H = 2 * R + 4 * u;
  let s = mark(+cx.toFixed(1), +cy.toFixed(1), R, sw) + `<path d="${t.d}" fill="#1d1d1b"/>`;
  if (fg !== '#1d1d1b') s = s.replaceAll('#1d1d1b', fg);
  s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}">` + (bg !== 'none' ? `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="${bg}"/>` : '') + s + '</svg>';
  fs.writeFileSync(file, s);
}
const a = mk('advance', 'zen-maru-gothic', 700, 0), o = mk('optical', 'zen-maru-gothic', 700, 0.12);
console.log('ベタ  字面アキ', gaps(a.glyphs, 'h').join(', ')); console.log('視覚 字面アキ', gaps(o.glyphs, 'h').join(', '));
lockup('logo_beta.svg', a, 9); lockup('logo.svg', o, 9); lockup('logo_rev.svg', o, 9, '#f4f1ea', '#1d1d1b');
