import { font, place, wOf, svg, save, INK } from '../h.mjs';
// 炎（先端を右へ少し流す）を中心から外向きに6つ。先端が外＝雪の結晶の腕、丸い根元が内＝灯り
// 左右対称のろうそくの炎（細長いしずく）。非対称の炎を回転させて並べると風車・手裏剣に見えたため
const flame = (s) => `M0 ${-s} C ${s * .34} ${-s * .35}, ${s * .36} ${s * .4}, 0 ${s * .42} C ${-s * .36} ${s * .4}, ${-s * .34} ${-s * .35}, 0 ${-s} Z`;
const mark = (cx, cy, R, s, extra = '') => [0, 60, 120, 180, 240, 300].map(a => `<path transform="translate(${cx} ${cy}) rotate(${a}) translate(0 ${-R})" d="${flame(s)}" ${extra}/>`).join('');
save('mark.svg', svg(60, 60, mark(30, 30, 16, 13), 2));
// 16px用：炎を太らせ、根元を中心の円でつなぐ（離れた6粒は小さいと点の輪＝花に見える）
save('mark_small.svg', svg(60, 60, mark(30, 30, 15, 15) + `<circle cx="30" cy="30" r="5"/>`, 2));
// 縦組ロックアップ：マークの直径＝題字1字分、題字はかな84%・見た目の字間0.08em
const t = font({ text: '雪あかり', family: 'shippori-mincho-b1', weight: 800, dir: 'v', kana: 0.84, gap: 0.08 });
const tw = 26, thh = t.box.h * tw / t.box.w, M = tw * 1.15;
save('final.svg', svg(M, M + 8 + thh, `<g transform="scale(${M / 60})">${mark(30, 30, 16, 13)}</g>` + place(t, (M - tw) / 2, M + 8, thh), 4));
