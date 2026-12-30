// 練習用の共通部品
import { build } from '../../../scripts/skeleton.mjs';
import { layoutTitle } from '../../../scripts/title_optical.mjs';
import fs from 'node:fs';
export const NM = process.env.NM; // 例: NM=/path/to/node_modules（npm i opentype.js@1.3.4 clipper-lib @fontsource/shippori-mincho-b1 @fontsource/zen-maru-gothic）
export const INK = '#1d1d1b';
export const skel = (json, style) => build(typeof json === 'string' ? JSON.parse(fs.readFileSync(json, 'utf8')) : json, style, NM);
export const font = (o) => layoutTitle({ nm: NM, ...o });
// 部品 {d, box} を位置・倍率指定で置く
export const place = (r, x, y, h, extra = '') => { const k = h / r.box.h; return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)}) translate(${(-r.box.x).toFixed(2)} ${(-r.box.y).toFixed(2)})" ${extra}><path fill-rule="evenodd" d="${r.d}"/></g>`; };
export const wOf = (r, h) => r.box.w * h / r.box.h;
export const svg = (w, h, body, m = 8) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-m} ${-m} ${w + 2 * m} ${h + 2 * m}" fill="${INK}">${body}</svg>`;
export const save = (f, s) => fs.writeFileSync(f, s);
