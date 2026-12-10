// Two-colour print (black + one spot colour): theme `two-color` + issue.yaml `inks`, verified on the rendered pages (P36).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as yaml from 'js-yaml';
import { workspace } from './helpers.mjs';
import { inkResidual, pageInks } from '../scripts/lib/inks.mjs';
import { checkSchema } from '../scripts/lib/schema.mjs';

const SPOT = '#1f6e8c';
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

test('decomposition: paper, black, the spot, their tints and black-on-spot are printable with 2 inks; another hue is not', () => {
  const spot = hex(SPOT);
  const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
  const ok = [[255, 255, 255], [0, 0, 0], spot, mix([255, 255, 255], spot, 0.3), [128, 128, 128], mix(spot, [0, 0, 0], 0.5)];
  for (const c of ok) assert.ok(inkResidual(c, spot) < 0.04, `${c} -> ${inkResidual(c, spot)}`);
  for (const c of [[200, 40, 40], [230, 200, 60], [40, 160, 60]]) assert.ok(inkResidual(c, spot) > 0.15, `${c} is a third colour`);
  // regression: a dark purple and a green close to a blue-teal spot looked "near black / near the spot" in RGB and passed
  for (const c of [[58, 47, 74], [47, 111, 94]]) assert.ok(inkResidual(c, spot) > 0.06, `${c} is a third colour (got ${inkResidual(c, spot)})`);
});

test('pageInks: a page made of black + spot passes; a page with a colour photo is reported with its share of off-ink pixels', async () => {
  const w = 200, h = 200;
  const twoInk = await sharp({ create: { width: w, height: h, channels: 3, background: '#ffffff' } })
    .composite([{ input: await sharp({ create: { width: 100, height: 60, channels: 3, background: SPOT } }).png().toBuffer(), top: 10, left: 10 },
      { input: await sharp({ create: { width: 80, height: 80, channels: 3, background: '#555555' } }).png().toBuffer(), top: 100, left: 100 }]).png().toBuffer();
  const colour = await sharp(twoInk).composite([{ input: await sharp({ create: { width: 60, height: 60, channels: 3, background: '#d23c2a' } }).png().toBuffer(), top: 120, left: 10 }]).png().toBuffer();
  assert.ok((await pageInks(twoInk, SPOT)).off < 0.002);
  const r = await pageInks(colour, SPOT);
  assert.ok(r.off > 0.05, `off=${r.off}`);
});

test('issue schema: inks.spot must be a #rrggbb colour; spot_name is free text', () => {
  const base = { id: 'x', title: 'T', issue_number: 1, theme: 'two-color', format: 'A5', width: 148, height: 210, pages: 8, binding: 'saddle-stitch', bleed: 3, language: 'ja' };
  assert.deepEqual(checkSchema('issue', { ...base, inks: { spot: SPOT, spot_name: 'DIC 000' } }), []);
  assert.ok(checkSchema('issue', { ...base, inks: { spot: 'blue' } }).length > 0);
});

// ---------- end to end ----------
const ws = workspace();
test.after(() => ws.cleanup());
const ID = 'test-issue-01';
const setIssue = (mut) => { const f = path.join(ws.issues, ID, 'issue.yaml'); const o = yaml.load(fs.readFileSync(f, 'utf8')); mut(o); fs.writeFileSync(f, yaml.dump(o)); };
const p36 = () => JSON.parse(fs.readFileSync(path.join(ws.output, ID, 'preflight.json'), 'utf8')).items.find((i) => i.code === 'P36');

test('theme two-color with colour theme_overrides -> INKS_OVERRIDE warning (they would replace the ink tints)', () => {
  setIssue((o) => { o.theme = 'two-color'; o.inks = { spot: SPOT }; o.theme_overrides = { '--color-accent': '#2f6f5e' }; });
  const r = ws.run('validate.mjs', ID);
  assert.match(r.stdout + r.stderr, /INKS_OVERRIDE/);
  setIssue((o) => { delete o.theme_overrides; });
});

test('theme two-color without inks.spot is refused by validation', () => {
  setIssue((o) => { o.theme = 'two-color'; delete o.inks; });
  const r = ws.run('validate.mjs', ID);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /INKS_SPOT_MISSING/);
});

test('inks declared but the base (full colour) theme -> P36 FAIL naming pages; theme two-color -> P36 PASS on every rendered page', { timeout: 400000 }, () => {
  setIssue((o) => { o.theme = 'base'; o.inks = { spot: SPOT, spot_name: 'sample spot' }; });
  let a = ws.run('all.mjs', ID);
  assert.equal(p36().status, 'FAIL', a.stdout + a.stderr);
  assert.match(p36().detail, /p\d/);
  setIssue((o) => { o.theme = 'two-color'; });
  a = ws.run('all.mjs', ID);
  assert.ok(a.status === 0, a.stdout + a.stderr);
  assert.equal(p36().status, 'PASS', p36().detail);
});

test('no inks declared -> P36 is not applicable (full colour issue untouched)', () => {
  setIssue((o) => { o.theme = 'base'; delete o.inks; });
  ws.run('preflight.mjs', ID);
  assert.ok(!p36() || /not declared/.test(p36().detail));
});

test('two-color theme writes colours only as black, white or mixes of the two ink tokens (no stray hex colour)', () => {
  const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'themes', 'two-color');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const hexes = [...css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    assert.deepEqual(hexes.filter((h) => !['#000000', '#ffffff', '#000', '#fff'].includes(h)), [], `${f}: ${hexes}`);
    assert.ok(!/rgba?\(|hsla?\(/.test(css), `${f}: colours must come from --ink-k / --ink-spot`);
  }
});
