import { skel, font, place, wOf, svg, save, INK } from '../h.mjs';
// 屋根になる「人」：左右の払いを低く広く（屋根の勾配）。小さい「人」は普通の字形
const ROOF = { em: 100, glyphs: [{ ch: '人', strokes: [[[50, 6], [47, 30, 32, 52, 4, 66]], [[45, 26], [58, 46, 76, 58, 96, 66]]] }] };
const SMALL = { em: 100, glyphs: [{ ch: '人', strokes: [[[50, 8], [48, 40, 36, 70, 12, 92]], [[46, 40], [58, 66, 72, 84, 90, 92]]] }] };
const roof = skel(ROOF, 'w=8'), sm = skel(SMALL, 'w=13');
// 下は大小2人（親子）。同じ「人」を3つ並べると簡体字「众」（群衆）に読めたため。脚どうしを離す
const kids = (S, h, dy = [0, 0]) => place(S, h * 0.22, h * 0.50 + dy[0], h * 0.44) + place(S, h * 0.60, h * 0.66 + dy[1], h * 0.28);
const body = h => place(roof, 0, 0, h * 0.62) + kids(sm, h);
const H = 100, W = Math.max(wOf(roof, H * 0.62), H * 0.60 + wOf(sm, H * 0.28));
save('mark_clean.svg', svg(W, H * 0.96, body(H), 3));
// 手描き版のための下絵：中心線をわずかに揺らし、太さも揺らしたPNGを作る（本来は紙に描いてスキャンする工程の代わり）
const jit = (o, a, seed) => { let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280 - .5; return JSON.parse(JSON.stringify(o), (k, v) => typeof v === 'number' && k !== 'em' ? v + rnd() * a : v); };
const roofJ = skel(jit(ROOF, 2.2, 7), 'brush=35:0.55,w=10'), smJ = skel(jit(SMALL, 3, 11), 'brush=35:0.5,w=15');
save('sketch.svg', svg(W, H * 0.96, place(roofJ, 0, 0, H * 0.62) + kids(smJ, H, [0.8, -0.6]), 3));
// 文字は明朝：筆の線のマークと丸ゴシックは質感が合わなかった
const t = font({ text: 'ひとつ屋根', family: 'shippori-mincho-b1', weight: 700, dir: 'h', kana: 0.86, gap: 0.06 });
save('text.json', JSON.stringify(t));
