// Two-colour print check: can every rendered pixel be printed with black + ONE spot ink on white paper?
// A pixel c is printable when c ≈ W + k·(K−W) + s·(S−W) with k, s ≥ 0 and k + s ≤ 1 (tints, and black over the spot).
// The residual is the PERCEPTUAL difference (CIE76 ΔE / 100) between the pixel and the nearest colour the two inks can make.
// (Plain RGB distance missed dark third colours — a dark purple sits "close to black" in RGB — and hues near the spot.)
import sharp from 'sharp';

const W = [255, 255, 255];
export const OFF_INK_ABOVE = 0.06;   // ΔE > 6 = a third colour (JPEG noise / anti-aliasing stay well below)
export const OFF_PAGE_SHARE = 0.003; // a page fails when more than 0.3% of its pixels are third colours

export const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(String(h).slice(i, i + 2), 16));
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lin = (u) => { u /= 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; };
const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
function lab(c) {
  const [r, g, b] = c.map((u) => lin(Math.max(0, Math.min(255, u))));
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
const deltaE = (p, q) => { const a = lab(p), b = lab(q); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };

export function inkResidual(c, spot) {
  const S = Array.isArray(spot) ? spot : hexRgb(spot);
  const v = sub(c, W), a = sub([0, 0, 0], W), b = sub(S, W);
  const dist = (k, s) => deltaE(c, [0, 1, 2].map((i) => W[i] + k * a[i] + s * b[i])) / 100;
  const aa = dot(a, a), bb = dot(b, b), ab = dot(a, b), va = dot(v, a), vb = dot(v, b);
  const det = aa * bb - ab * ab;
  if (det > 1e-9) {
    const k = (va * bb - vb * ab) / det, s = (vb * aa - va * ab) / det;
    if (k >= 0 && s >= 0 && k + s <= 1) return dist(k, s);
  }
  // nearest point on the triangle's edges: W–K, W–S, K–S
  const clamp = (t) => Math.max(0, Math.min(1, t));
  const ks = (t) => [t, 1 - t];
  const tKS = clamp(dot(sub(v, b), sub(a, b)) / Math.max(1e-9, dot(sub(a, b), sub(a, b))));
  return Math.min(dist(clamp(va / aa), 0), dist(0, clamp(vb / Math.max(1e-9, bb))), dist(...ks(tKS)));
}

/** Share of a page image's pixels that black + `spot` cannot print. `img`: PNG path or buffer. */
export async function pageInks(img, spot, { width = 300 } = {}) {
  const S = hexRgb(spot);
  const { data, info } = await sharp(img).removeAlpha().resize({ width, kernel: 'nearest' }).raw().toBuffer({ resolveWithObject: true });
  let off = 0;
  const n = info.width * info.height;
  for (let p = 0; p < n; p++) if (inkResidual([data[p * 3], data[p * 3 + 1], data[p * 3 + 2]], S) > OFF_INK_ABOVE) off++;
  return { off: off / n, n };
}
