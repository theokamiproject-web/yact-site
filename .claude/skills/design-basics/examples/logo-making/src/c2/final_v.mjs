import { svg, save, place, font } from '../h.mjs';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../node_modules/clipper-lib'); const S = 100;
const bez = (p0, c1, c2, p1, n = 24) => Array.from({ length: n }, (_, k) => { const t = (k + 1) / n, u = 1 - t; return [0, 1].map(i => u * u * u * p0[i] + 3 * u * u * t * c1[i] + 3 * u * t * t * c2[i] + t * t * t * p1[i]); });
const flamePoly = s => [[0, -s], ...bez([0, -s], [s * .34, -s * .35], [s * .36, s * .4], [0, s * .42]), ...bez([0, s * .42], [-s * .36, s * .4], [-s * .34, -s * .35], [0, -s])];
const tf = (pts, a, R) => { const r = a * Math.PI / 180; return pts.map(([x, y]) => { y -= R; return { X: Math.round((30 + x * Math.cos(r) - y * Math.sin(r)) * S), Y: Math.round((30 + x * Math.sin(r) + y * Math.cos(r)) * S) }; }); };
function mark(R, s, vw, center = 0) {
  const subj = [], clip = [];
  for (const a of [0, 60, 120, 180, 240, 300]) {
    subj.push(tf(flamePoly(s), a, R));
    if (vw) { const v = tf([[-s * .32, -s * .02], [0, -s * .34], [s * .32, -s * .02]], a, R); const co = new C.ClipperOffset(2, 25); co.AddPath(v, C.JoinType.jtMiter, C.EndType.etOpenButt); const o = []; co.Execute(o, vw / 2 * S); clip.push(...o); }
  }
  if (center) subj.push(Array.from({ length: 48 }, (_, k) => ({ X: Math.round((30 + center * Math.cos(k / 48 * 2 * Math.PI)) * S), Y: Math.round((30 + center * Math.sin(k / 48 * 2 * Math.PI)) * S) })));
  const c = new C.Clipper(); c.AddPaths(subj, C.PolyType.ptSubject, true); c.AddPaths(clip, C.PolyType.ptClip, true); const r = []; c.Execute(C.ClipType.ctDifference, r, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
  const d = r.map(p => 'M' + p.map(q => `${(q.X / S).toFixed(2)} ${(q.Y / S).toFixed(2)}`).join('L') + 'Z').join('');
  return { d, box: { x: 0, y: 0, w: 60, h: 60 } };
}
const m = mark(16, 13, 1.6), ms = mark(15, 15, 0, 5);
save('mark.svg', svg(60, 60, `<path fill-rule="evenodd" d="${m.d}"/>`, 2));
save('mark_small.svg', svg(60, 60, `<path d="${ms.d}"/>`, 2));
const t = font({ text: '雪あかり', family: 'shippori-mincho-b1', weight: 800, dir: 'v', kana: 0.84, gap: 0.08 });
const tw = 26, thh = t.box.h * tw / t.box.w, M = tw * 1.4;
save('final.svg', svg(M, M + 8 + thh, `<g transform="scale(${M / 60})"><path fill-rule="evenodd" d="${m.d}"/></g>` + place(t, (M - tw) / 2, M + 8, thh), 4));
