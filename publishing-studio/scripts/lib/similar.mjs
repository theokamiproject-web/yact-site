// Look-alike photos on the same spread (HEURISTIC).
// Origin: a user correction — "the same scene / a similar composition must not sit in neighbouring frames or on one spread".
// Signature = framing class (portrait / landscape / square) + a 4x4 grid of mean colours (where the colour masses sit).
// Fine detail is ignored on purpose: two cuts of one scene differ in detail but keep the same masses of light and colour.
// Calibrated on synthetic scenes only; it can be wrong both ways, so it only ever raises a WARNING for a human to judge.
import sharp from 'sharp';

export const SIMILAR_BELOW = 0.05; // mean colour distance of the 4x4 grids (0 = identical, 1 = black vs white everywhere)

const framing = (w, h) => (w / h > 1.15 ? 'landscape' : w / h < 0.87 ? 'portrait' : 'square');

export async function imageSignature(file) {
  const md = await sharp(file).metadata();
  const grid = await sharp(file).removeAlpha().resize(4, 4, { fit: 'fill' }).raw().toBuffer();
  return { framing: framing(md.width, md.height), grid: [...grid] };
}

export function isSimilar(a, b) {
  let d = 0;
  for (let k = 0; k < 16; k++) d += Math.hypot(a.grid[k * 3] - b.grid[k * 3], a.grid[k * 3 + 1] - b.grid[k * 3 + 1], a.grid[k * 3 + 2] - b.grid[k * 3 + 2]) / 441.7;
  d = +(d / 16).toFixed(3);
  return { d, similar: a.framing === b.framing && d < SIMILAR_BELOW };
}

/** pages: [{ n, images: [{ file }] }]; a spread is an even page + the following odd page. `allowed(n)` skips declared intent. */
export function similarOnSpreads(pages, sigs, { allowed = () => false } = {}) {
  const spreads = new Map();
  for (const p of pages) {
    if (allowed(p.n)) continue;
    const key = p.n - (p.n % 2);
    for (const im of p.images ?? []) if (sigs[im.file]) (spreads.get(key) ?? spreads.set(key, []).get(key)).push({ n: p.n, file: im.file });
  }
  const out = [];
  for (const items of spreads.values()) {
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const [x, y] = [items[i], items[j]];
      if (x.file === y.file) continue; // one image across both halves of a spread
      const r = isSimilar(sigs[x.file], sigs[y.file]);
      if (r.similar) out.push({ pages: [...new Set([x.n, y.n])].sort((p, q) => p - q), a: x.file, b: y.file, d: r.d });
    }
  }
  return out;
}
