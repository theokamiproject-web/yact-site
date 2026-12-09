// photo-essay / scatter: photos placed whole (never cropped) as bordered "snaps" with a slight alternating tilt.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PS, clone } from './helpers.mjs';
import { loadRegistry } from '../scripts/lib/registry.mjs';
import { loadIssue } from '../scripts/lib/load.mjs';
import { validateModel } from '../scripts/lib/validate-model.mjs';
import { launch } from '../scripts/lib/browser.mjs';
import { collectMetrics } from '../scripts/lib/metrics.mjs';

const IMG2 = path.join(PS, 'issues/test-issue-02/images');
const SIX = ['grid-1.jpg', 'grid-2.jpg', 'person-a.jpg', 'seq-1.jpg', 'seq-2.jpg', 'shore.jpg']; // portrait, landscape, portrait, landscape, square, panorama
const orient = { 'grid-1.jpg': 'portrait', 'grid-2.jpg': 'landscape', 'person-a.jpg': 'portrait', 'seq-1.jpg': 'landscape', 'seq-2.jpg': 'square', 'shore.jpg': 'landscape' };

function model(files, caption = (f) => `${f} のキャプション`) {
  return {
    issue: { width: 148, height: 210 },
    imageMeta: Object.fromEntries(files.map((f) => [f, { orientation: orient[f] }])),
    captions: Object.fromEntries(files.map((f) => [f, { caption: caption(f) }])),
  };
}
async function render(files, m = model(files)) {
  const c = (await loadRegistry()).components['photo-essay'];
  return c.render({ inputs: { images: files, title: '題', kicker: 'PHOTO' }, variant: 'scatter', model: m, tone: () => ({ top: 'light', bottom: 'light' }) });
}

// ---------- input contract ----------
test('scatter: 2 pages, 4 to 6 photos', async () => {
  const c = (await loadRegistry()).components['photo-essay'];
  assert.equal(c.variants.scatter?.pages, 2);
  assert.equal(c.minImages.scatter, 4);
  assert.equal(c.maxImages?.scatter, 6);
});

test('scatter: validation refuses 3 photos (MISSING_INPUT) and 7 photos (TOO_MANY_IMAGES), accepts 4–6', async () => {
  const base = loadIssue('test-issue-01');
  const run = async (n) => {
    const m = { ...base, issue: clone(base.issue), flatplan: clone(base.flatplan), articles: clone(base.articles), images: { ...base.images }, captions: clone(base.captions), loadErrors: [] };
    const e = m.flatplan.pages.find((p) => p.layout === 'photo-essay');
    e.variant = 'scatter';
    const pool = Object.keys(m.images);
    e.slots = { images: Array.from({ length: n }, (_, i) => pool[i % pool.length]) };
    return (await validateModel(m)).filter((f) => f.level === 'error').map((f) => f.code);
  };
  assert.ok((await run(3)).includes('MISSING_INPUT'));
  assert.ok((await run(7)).includes('TOO_MANY_IMAGES'));
  for (const n of [4, 5, 6]) assert.deepEqual(await run(n), [], `${n} photos`);
});

test('scatter: every photo appears exactly once, with its caption, never cropped, tilts alternate', async () => {
  for (const n of [4, 5, 6]) {
    const files = SIX.slice(0, n);
    const pages = await render(files);
    assert.equal(pages.length, 2);
    const html = pages.map((p) => p.html).join('\n');
    for (const f of files) {
      assert.equal(html.split(`data-image="${f}"`).length - 1, 1, `${n}: ${f} once`);
      assert.equal(html.split(`data-caption-for="${f}"`).length - 1, 1, `${n}: caption for ${f}`);
    }
    assert.ok(!/object-fit\s*:\s*cover/.test(html), 'no cover crop inline');
    const tilts = [...html.matchAll(/data-tilt="(l|r)"/g)].map((m) => m[1]);
    assert.equal(tilts.length, n);
    for (let i = 1; i < tilts.length; i++) assert.notEqual(tilts[i], tilts[i - 1], 'neighbouring snaps tilt the other way');
    const orients = [...html.matchAll(/data-orient="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(orients, files.map((f) => orient[f]), 'width class follows images.yaml orientation');
    assert.ok(pages.every((p) => /class="[^"]*\bfit\b/.test(p.html)), 'each page is a measured frame, so overflow is reported (P19), not hidden');
  }
});

test('scatter CSS never crops: no object-fit cover / fixed image height on snaps', () => {
  const css = fs.readFileSync(path.join(PS, 'layouts/photo-essay/style.css'), 'utf8');
  const rules = css.split("}").filter((r) => /\.pe-sc[^{]*img|pe-sc-img/.test(r));
  assert.ok(rules.length, 'scatter rules exist');
  for (const r of rules) {
    assert.ok(!/object-fit\s*:\s*cover/.test(r), r);
    assert.ok(!/(^|[;{\s])height\s*:/.test(r.split('{')[1] ?? ''), `no fixed height: ${r}`);
  }
});

// ---------- density + overflow (measured in Chromium) ----------
const issue = { width: 148, height: 210, bleed: 3 };
const css = ['tokens', 'typography', 'page', 'grid', 'components'].map((n) => fs.readFileSync(path.join(PS, 'themes/base', `${n}.css`), 'utf8')).join('\n')
  + fs.readdirSync(path.join(PS, 'layouts')).filter((d) => fs.existsSync(path.join(PS, 'layouts', d, 'style.css'))).map((d) => fs.readFileSync(path.join(PS, 'layouts', d, 'style.css'), 'utf8')).join('\n');
async function measure(pages) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-sc-'));
  fs.cpSync(IMG2, path.join(dir, 'images'), { recursive: true });
  const sections = pages.map((p, i) => `<section class="page" data-page="${i + 2}" data-side="${i ? 'right' : 'left'}" data-layout="photo-essay" data-variant="scatter" data-chrome="full">${p.html}<div class="folio">${i + 2}</div></section>`).join('');
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><meta charset="utf-8"><style>${css}</style><body class="book">${sections}</body>`);
  const b = await launch();
  try { return (await collectMetrics(b, dir, issue)).pages; } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

test('scatter density: 4–6 photos fit the spread uncropped, each photo stays a readable size', { timeout: 120000 }, async () => {
  for (const n of [4, 6]) {
    const files = SIX.slice(0, n);
    const ms = await measure(await render(files));
    const imgs = ms.flatMap((m) => m.images);
    assert.equal(imgs.length, n);
    for (const m of ms) {
      assert.deepEqual(m.overflow, [], `${n}: p${m.n} no clipped frame`);
      assert.deepEqual(m.outside, [], `${n}: p${m.n} nothing outside the trim`);
      assert.equal(m.safe_violations, 0, `${n}: p${m.n} captions stay inside the safe area (above the folio)`);
    }
    for (const im of imgs) {
      assert.ok(im.ok, im.file);
      // the measured rect is the axis-aligned box of the TILTED photo: compare with the box an uncropped photo would have
      const t = (2 * Math.PI) / 180, r = im.natural[0] / im.natural[1];
      const shown = im.rect_mm.w / im.rect_mm.h, natural = (r * Math.cos(t) + Math.sin(t)) / (r * Math.sin(t) + Math.cos(t));
      assert.ok(Math.abs(shown / natural - 1) < 0.02, `${n}: ${im.file} aspect kept (shown ${shown.toFixed(3)} vs ${natural.toFixed(3)}) = not cropped`);
      assert.ok(Math.max(im.rect_mm.w, im.rect_mm.h) >= 40, `${n}: ${im.file} long side ${Math.max(im.rect_mm.w, im.rect_mm.h).toFixed(1)}mm >= 40mm (not a thumbnail)`);
    }
  }
});

test('scatter overflow: captions too long for the page are reported as a clipped frame (P19), not silently cut', { timeout: 120000 }, async () => {
  const files = SIX.slice(0, 6);
  const ms = await measure(await render(files, model(files, () => '長いキャプションの文章です。'.repeat(25))));
  assert.ok(ms.some((m) => m.overflow.length > 0), 'overflow is measured');
});
