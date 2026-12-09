import { svg, save, INK } from '../h.mjs';
const flame = (s) => `M0 ${-s} C ${s * .34} ${-s * .35}, ${s * .36} ${s * .4}, 0 ${s * .42} C ${-s * .36} ${s * .4}, ${-s * .34} ${-s * .35}, 0 ${-s} Z`;
// 各炎に白い「く」の字を1つ彫る＝雪の結晶の枝。花びらに見えるのを避ける
const arm = (a, R, s, w) => `<g transform="translate(30 30) rotate(${a}) translate(0 ${-R})"><path d="${flame(s)}"/><path d="M${-s * .32} ${-s * .02}L0 ${-s * .34}L${s * .32} ${-s * .02}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="miter"/></g>`;
save('mark_v.svg', svg(60, 60, [0, 60, 120, 180, 240, 300].map(a => arm(a, 16, 13, 1.6)).join(''), 2));
