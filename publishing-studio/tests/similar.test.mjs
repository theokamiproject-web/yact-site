// Similar photos on the same spread (user correction: "same scene / similar composition must not sit side by side or on one spread").
// Synthetic scenes only: no real photos in the public repo.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { imageSignature, isSimilar, similarOnSpreads } from '../scripts/lib/similar.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-sim-'));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

// a "scene": sky, floor, two figures. `dx` shifts the camera (another cut of the same scene)
const scene = ({ sky, floor, fig, dx = 0, w = 1400, h = 1000, figs = [0.3, 0.55] }) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <rect width="${w}" height="${h * 0.55}" fill="${sky}"/><rect y="${h * 0.55}" width="${w}" height="${h * 0.45}" fill="${floor}"/>
  ${figs.map((x) => `<rect x="${(x + dx) * w}" y="${h * 0.3}" width="${w * 0.12}" height="${h * 0.5}" fill="${fig}"/>`).join('')}</svg>`;
async function make(name, svg, mod = {}) {
  const p = path.join(dir, name);
  await sharp(Buffer.from(svg)).modulate(mod).jpeg().toFile(p);
  return p;
}
const A = { sky: '#c9d6df', floor: '#5b4636', fig: '#1d1c1a' };
const files = {};
test.before(async () => {
  files.a = await make('a.jpg', scene(A));
  files.aCut = await make('a-cut.jpg', scene({ ...A, dx: 0.06 }), { brightness: 1.06 });            // same scene, camera moved, a bit brighter
  files.b = await make('b.jpg', scene({ sky: '#f2c48d', floor: '#2f4f3a', fig: '#f7f3ea', figs: [0.7] }));  // other place, other light
  files.aTall = await make('a-tall.jpg', scene({ ...A, w: 1000, h: 1400 }));                         // same scene but portrait framing
});

test('signature: another cut of the same scene is similar; a different scene is not; portrait vs landscape is not', async () => {
  const s = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([k, p]) => [k, await imageSignature(p)])));
  assert.ok(isSimilar(s.a, s.aCut).similar, `a vs a-cut d=${isSimilar(s.a, s.aCut).d}`);
  assert.ok(!isSimilar(s.a, s.b).similar, `a vs b d=${isSimilar(s.a, s.b).d}`);
  assert.ok(!isSimilar(s.a, s.aTall).similar, 'different framing (orientation) reads as a different picture');
});

test('only pairs on the SAME spread are reported (even page + following odd page); the same file twice (spread image halves) is not', async () => {
  const sigs = Object.fromEntries(await Promise.all(Object.entries({ 'a.jpg': files.a, 'a-cut.jpg': files.aCut, 'b.jpg': files.b }).map(async ([k, p]) => [k, await imageSignature(p)])));
  const pg = (n, ...f) => ({ n, images: f.map((file) => ({ file })) });
  // spread 12-13: a + a-cut -> reported
  let r = similarOnSpreads([pg(12, 'a.jpg'), pg(13, 'a-cut.jpg', 'b.jpg')], sigs);
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].pages, [12, 13]);
  assert.deepEqual([r[0].a, r[0].b].sort(), ['a-cut.jpg', 'a.jpg']);
  // 13 | 14 are on different spreads -> not reported
  assert.equal(similarOnSpreads([pg(13, 'a.jpg'), pg(14, 'a-cut.jpg')], sigs).length, 0);
  // two similar photos on ONE page -> reported with that page
  r = similarOnSpreads([pg(13, 'a.jpg', 'a-cut.jpg')], sigs);
  assert.deepEqual(r[0].pages, [13]);
  // the same file on both halves of a spread -> not a "similar photo" finding
  assert.equal(similarOnSpreads([pg(4, 'a.jpg'), pg(5, 'a.jpg')], sigs).length, 0);
  // declared intent (a deliberate sequence): skipped
  assert.equal(similarOnSpreads([pg(12, 'a.jpg'), pg(13, 'a-cut.jpg')], sigs, { allowed: (n) => n === 12 || n === 13 }).length, 0);
});

test('intentional_similar without a reason in notes is an error (intent must be explicit)', async () => {
  const { loadIssue } = await import('../scripts/lib/load.mjs');
  const { validateModel } = await import('../scripts/lib/validate-model.mjs');
  const m = loadIssue('test-issue-01');
  const e = m.flatplan.pages.find((p) => p.layout === 'photo-essay');
  Object.assign(e, { intentional_similar: true, notes: '' });
  assert.ok((await validateModel(m)).some((f) => f.code === 'INTENT_NEEDS_NOTE' && /intentional_similar/.test(f.message)));
});
