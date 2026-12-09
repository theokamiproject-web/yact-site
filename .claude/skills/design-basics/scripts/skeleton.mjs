// 骨格（中心線）から文字・マークの塗りの輪郭を作る。Knuth の METAFONT と同じ考え方：輪郭ではなく「ペンの動き」を書く
// 依存: clipper-lib（作業用ディレクトリに npm i。リポジトリには入れない）
//
// 骨格ファイル(JSON):
// { "em": 100,                         // 1字の仮想ボディ（座標は 0〜em、yは下向き）
//   "glyphs": [ { "ch": "こ", "adv": 100,          // 送り幅（省略時 em）
//      "strokes": [ [[20,30],[80,30]],             // 点の列＝折れ線
//                   [[20,70],[30,60,70,60,80,70]], // 6個の数＝直前の点からの3次ベジェ（制御点1,制御点2,終点）
//                   {"p": [[50,10],[50,90]], "w": 1.3, "cap": "square"} ] } ] } // 線ごとの太さ倍率・端の上書き
// スタイル（CLIの --style に ; 区切りで複数。1つにつき1行ぶん出力）:
//   w=10        線の太さ（em単位）
//   cap=round|square|butt   線の端（丸／角で突き出す／角で止める）
//   join=round|miter|bevel  角の処理
//   brush=30:0.25           平筆：ペン先の角度(度):厚み比。太さの変化（コントラスト）が角度で決まる（Noordzij の translation）
//   hollow=2.5              中抜き：外側の線から、壁の厚さ2.5を残して内側をくり抜く（二重線に見える）
//   gap=0.08                字面どうしのアキ（em比。光学的にそろえる）／ track=0 なら送り幅どおり
// 使い方: node skeleton.mjs --nm <node_modules> --in skel.json --style "w=8,cap=round;w=14,cap=square,join=miter;brush=30:0.22,w=16" --out out.svg
// import: const { build } = await import('./skeleton.mjs'); build(skel, style, nm) → { d, box }
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const S = 100; // clipper は整数座標なので100倍して扱う
function flatten(pts, step = 1.5) { // 折れ線＋ベジェを細かい折れ線に
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const q = pts[i], [x0, y0] = out[out.length - 1];
    if (q.length === 6) { const [a, b, c, d, x, y] = q; const L = Math.hypot(a - x0, b - y0) + Math.hypot(c - a, d - b) + Math.hypot(x - c, y - d); const n = Math.max(4, Math.ceil(L / step));
      for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y]); } }
    else out.push(q);
  }
  return out;
}
export function parseStyle(s) { const o = { w: 10, cap: 'round', join: 'round', gap: null, brush: null, hollow: null }; for (const kv of s.split(',')) { const [k, v] = kv.split('=').map(t => t.trim()); if (!k) continue; if (k === 'brush') { const [ang, r] = v.split(':').map(Number); o.brush = { ang, r: r || 0.25 }; } else if (k === 'w' || k === 'gap' || k === 'hollow') o[k] = +v; else o[k] = v; } return o; }
export function build(skel, style, nm) {
  const require = createRequire(path.join(nm, '..', 'package.json')); const C = require('clipper-lib');
  const st = typeof style === 'string' ? parseStyle(style) : style; const em = skel.em || 100;
  const JT = { round: C.JoinType.jtRound, miter: C.JoinType.jtMiter, bevel: C.JoinType.jtSquare };
  const ET = { round: C.EndType.etOpenRound, square: C.EndType.etOpenSquare, butt: C.EndType.etOpenButt };
  const glyphPolys = []; // 字ごとの塗り（ずらす前）
  for (const g of skel.glyphs) {
    const all = [];
    for (const s0 of g.strokes) {
      const s = Array.isArray(s0) ? { p: s0 } : s0; const w = st.w * (s.w || 1);
      const line = flatten(s.p).map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) }));
      let sol = [];
      if (st.brush) { // 平筆：ペン先（細長い長方形）を中心線に沿って掃く＝ミンコフスキー和
        const a = st.brush.ang * Math.PI / 180, hw = w / 2 * S, ht = Math.max(1, w * st.brush.r / 2 * S);
        const ca = Math.cos(a), sa = Math.sin(a);
        const nib = [[-hw, -ht], [hw, -ht], [hw, ht], [-hw, ht]].map(([x, y]) => ({ X: Math.round(x * ca - y * sa), Y: Math.round(x * sa + y * ca) }));
        sol = C.Clipper.MinkowskiSum(nib, line, false);
        if (line.length === 1) sol = [nib.map(p => ({ X: p.X + line[0].X, Y: p.Y + line[0].Y }))];
      } else {
        const co = new C.ClipperOffset(2, 0.25 * S); co.AddPath(line, JT[s.join || st.join], ET[s.cap || st.cap]); co.Execute(sol, w / 2 * S);
      }
      all.push(...sol);
    }
    const cl = new C.Clipper(); cl.AddPaths(all, C.PolyType.ptSubject, true); let u = []; cl.Execute(C.ClipType.ctUnion, u, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
    if (st.hollow && !st.brush) { const inner = []; for (const s0 of g.strokes) { const s = Array.isArray(s0) ? { p: s0 } : s0; const w = st.w * (s.w || 1) - 2 * st.hollow; if (w <= 0) continue; const line = flatten(s.p).map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) })); const co = new C.ClipperOffset(2, 0.25 * S); co.AddPath(line, C.JoinType.jtRound, C.EndType.etOpenRound); const r = []; co.Execute(r, w / 2 * S); inner.push(...r); }
      const c2 = new C.Clipper(); c2.AddPaths(u, C.PolyType.ptSubject, true); c2.AddPaths(inner, C.PolyType.ptClip, true); const r2 = []; c2.Execute(C.ClipType.ctDifference, r2, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero); u = r2; }
    glyphPolys.push({ g, polys: u });
  }
  // 並べる：track（送り幅）か、字面のアキをそろえる（gap）
  let x = 0; const placed = [];
  for (const { g, polys } of glyphPolys) {
    const xs = polys.flat().map(p => p.X); const x1 = Math.min(...xs) / S, x2 = Math.max(...xs) / S;
    const dx = st.gap == null ? x : x - x1; placed.push(polys.map(pl => pl.map(p => ({ X: p.X + Math.round(dx * S), Y: p.Y }))));
    x = st.gap == null ? x + (g.adv || em) : x + (x2 - x1) + st.gap * em;
  }
  const P = placed.flat(); const X = P.flat().map(p => p.X / S), Y = P.flat().map(p => p.Y / S);
  const d = P.map(pl => 'M' + pl.map(p => `${(p.X / S).toFixed(2)} ${(p.Y / S).toFixed(2)}`).join('L') + 'Z').join('');
  return { d, box: { x: Math.min(...X), y: Math.min(...Y), w: Math.max(...X) - Math.min(...X), h: Math.max(...Y) - Math.min(...Y) } };
}
export const toSvg = (r, m = 6, fill = '#1d1d1b') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(r.box.x - m).toFixed(1)} ${(r.box.y - m).toFixed(1)} ${(r.box.w + 2 * m).toFixed(1)} ${(r.box.h + 2 * m).toFixed(1)}"><path fill="${fill}" fill-rule="evenodd" d="${r.d}"/></svg>`;
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2); const o = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a[i + 1]; };
  const skel = JSON.parse(fs.readFileSync(o('in'), 'utf8')); const styles = (o('style') || 'w=10').split(';');
  const out = o('out') || 'skeleton.svg';
  styles.forEach((s, i) => { const f = styles.length > 1 ? out.replace(/\.svg$/, `_${i + 1}.svg`) : out; fs.writeFileSync(f, toSvg(build(skel, s, o('nm')))); console.log(f, '←', s); });
}
