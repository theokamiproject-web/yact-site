import { place, wOf, svg, save } from '../h.mjs';
import fs from 'node:fs';
const t = JSON.parse(fs.readFileSync('text.json', 'utf8'));
const m = fs.readFileSync('mark_hand.svg', 'utf8'); const vb = m.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number); const inner = m.replace(/^[\s\S]*?<g /, '<g ').replace(/<\/svg>\s*$/, '');
const mh = 60, k = mh / vb[3], mw = vb[2] * k, th = 18, u = 2.2;
const body = `<g transform="scale(${k}) translate(${-vb[0]} ${-vb[1]})">${inner}</g>` + place(t, mw + 5 * u, mh - th - 2, th);
save('final.svg', svg(mw + 5 * u + wOf(t, th), mh, body, 2 * u));
