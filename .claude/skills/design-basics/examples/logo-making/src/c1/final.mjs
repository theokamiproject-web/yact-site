import { skel, place, wOf, svg, save } from '../h.mjs';
import fs from 'node:fs';
const J = JSON.parse(fs.readFileSync('kodama.json', 'utf8'));
const ko = { em: 100, glyphs: [J.glyphs[0]] };
const W = 'w=11,cap=round,join=round';
const t = skel(J, W + ',gap=0.12'), k = skel(ko, W);
// マーク：「こ」が3回、0.68倍ずつ小さくなって右へ遠ざかる（声が返ってくる）。下端をそろえる
const H = 60, sc = [1, 0.62, 0.38];
let x = 0, mark = ''; const gapM = 4;
for (const s of sc) { const h = H * s; mark += place(k, x, H - h, h); x += wOf(k, h) + gapM * s; }
const mW = x - gapM * sc[2];
save('mark.svg', svg(mW, H, mark, 6));
// 2段のマーク（16px用）：3つ目は16pxで2px未満になり点に潰れるので外す
let x2 = 0, mark2 = ''; for (const s of [1, 0.55]) { const h = H * s; mark2 += place(skel(ko, 'w=14'), x2, H - h, h); x2 += wOf(k, h) + 5 * s; }
save('mark_small.svg', svg(x2 - 5 * .55, H, mark2, 6));
// 縦積みロックアップ（横に並べると「ここ」「こだま」が続けて「ここここだま」と読めたため）
const th = 30, u = th * 0.11, mh = th * 1.6, mScale = mh / H, mw = mW * mScale, tw = wOf(t, th), Wd = Math.max(mw, tw);
let lock = `<g transform="translate(${(Wd - mw) / 2} 0) scale(${mScale})">${mark}</g>` + place(t, (Wd - tw) / 2, mh + 4 * u, th);
save('final.svg', svg(Wd, mh + 4 * u + th, lock, 2 * u));
