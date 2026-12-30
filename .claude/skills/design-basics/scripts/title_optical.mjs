// 題字の「見た目の字間」をそろえて組む（書体のアウトラインを使い、字面＝インクの外接枠どうしのアキを均等にする）
// 依存: opentype.js と @fontsource/<書体>（作業用ディレクトリに npm i。リポジトリには入れない）
// 使い方(CLI): node title_optical.mjs --nm <node_modules> --text 灯台守の娘 --family shippori-mincho-b1 --weight 800 \
//              --em 100 --dir v --kana 0.86 --gap 0.08 --mode optical --out title.svg
//   --mode advance : 書体の送り幅のまま（ベタ組。比較用）
//   --mode optical : 字面のアキを gap(em比) にそろえる。かなは --kana 倍、欧数字は --latin 倍
// import して使う: const { layoutTitle } = await import('./title_optical.mjs'); layoutTitle({...}) → { d, glyphs:[{ch,d,box}], w, h }
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const KANA = /[぀-ヿ]/; const LATIN = /[A-Za-z0-9]/;
export function layoutTitle({ nm, text, family = 'shippori-mincho-b1', weight = 800, em = 100, dir = 'v', kana = 0.86, latin = 0.9, gap = 0.08, mode = 'optical' }) {
  const require = createRequire(path.join(nm, '..', 'package.json')); const opentype = require('opentype.js');
  const dirF = path.join(nm, `@fontsource/${family}/files`);
  const files = fs.readdirSync(dirF).filter(f => f.endsWith(`-${weight}-normal.woff`)).map(f => path.join(dirF, f));
  if (!files.length) throw new Error(`${family} に太さ ${weight} が無い`);
  const fonts = files.map(f => { const b = fs.readFileSync(f); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); });
  const glyphOf = ch => { for (const f of fonts) { const g = f.charToGlyph(ch); if (g && g.index) return [f, g]; } throw new Error('書体に無い文字: ' + ch); };
  const glyphs = []; let pos = 0;
  for (const ch of text) {
    const [f, g] = glyphOf(ch); const s = KANA.test(ch) ? kana : LATIN.test(ch) ? latin : 1; const size = em * s;
    const p0 = g.getPath(0, 0, size); const bb = p0.getBoundingBox(); // y は下向き正（ベースライン0）
    const adv = g.advanceWidth / f.unitsPerEm * size;
    let ox, oy;
    if (dir === 'h') {
      // 横組：縦は仮想ボディの中心（em*0.5 上）に字面の中心ではなく、ボディ中心をそろえる（かなが沈まない）
      const bodyTop = -0.88 * size, bodyMid = bodyTop + size / 2; oy = (-0.88 * em + em / 2) - bodyMid;
      if (mode === 'advance') { ox = pos; pos += adv; } else { ox = pos - bb.x1; pos += (bb.x2 - bb.x1) + gap * em; }
    } else {
      // 縦組：横は字面の中心を列の中心0に、縦は字面の上端を順に積む
      ox = -(bb.x1 + bb.x2) / 2;
      if (mode === 'advance') { oy = pos + 0.88 * size + (em - size) / 2; pos += em; } else { oy = pos - bb.y1; pos += (bb.y2 - bb.y1) + gap * em; }
    }
    const p = g.getPath(ox, oy, size); const box = p.getBoundingBox();
    glyphs.push({ ch, d: p.toPathData(2), box: { x1: box.x1, y1: box.y1, x2: box.x2, y2: box.y2 }, scale: s });
  }
  const X1 = Math.min(...glyphs.map(g => g.box.x1)), X2 = Math.max(...glyphs.map(g => g.box.x2));
  const Y1 = Math.min(...glyphs.map(g => g.box.y1)), Y2 = Math.max(...glyphs.map(g => g.box.y2));
  return { d: glyphs.map(g => g.d).join(''), glyphs, box: { x: X1, y: Y1, w: X2 - X1, h: Y2 - Y1 } };
}
// 字面どうしのアキ（em比）を数える。ばらつき（最大−最小）が 0.05em を超えると不揃いに見えやすい
export function gaps(glyphs, dir = 'v', em = 100) { const r = []; for (let i = 1; i < glyphs.length; i++) { const a = glyphs[i - 1].box, b = glyphs[i].box; r.push(+(((dir === 'v' ? b.y1 - a.y2 : b.x1 - a.x2)) / em).toFixed(3)); } return r; }
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2); const o = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a[i + 1]; };
  const opt = { nm: o('nm'), text: o('text'), family: o('family'), weight: o('weight') ? +o('weight') : undefined, em: o('em') ? +o('em') : 100, dir: o('dir') || 'v', kana: o('kana') ? +o('kana') : undefined, latin: o('latin') ? +o('latin') : undefined, gap: o('gap') ? +o('gap') : undefined, mode: o('mode') || 'optical' };
  Object.keys(opt).forEach(k => opt[k] === undefined && delete opt[k]);
  const t = layoutTitle(opt); const m = 10; const b = t.box;
  fs.writeFileSync(o('out') || 'title.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(b.x - m).toFixed(1)} ${(b.y - m).toFixed(1)} ${(b.w + 2 * m).toFixed(1)} ${(b.h + 2 * m).toFixed(1)}"><path d="${t.d}"/></svg>`);
  console.log('字面のアキ(em):', gaps(t.glyphs, opt.dir, opt.em).join(', '));
}
