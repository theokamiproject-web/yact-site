// voices / cards: several people answer the same prompt, one card each (photo uncropped, name line, then the text on a NEW line).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PS, clone } from './helpers.mjs';
import { loadRegistry } from '../scripts/lib/registry.mjs';
import { loadIssue } from '../scripts/lib/load.mjs';
import { validateModel } from '../scripts/lib/validate-model.mjs';
import { checkSchema } from '../scripts/lib/schema.mjs';
import { launch } from '../scripts/lib/browser.mjs';
import { collectMetrics } from '../scripts/lib/metrics.mjs';

const IMG2 = path.join(PS, 'issues/test-issue-02/images');
const people = (n, text = (i) => `稽古場で一番好きな時間は、本読みのあとの雑談です。${'言葉が少しずつ自分のものになっていきます。'.repeat(2)}（${i}）`, img = true) =>
  Array.from({ length: n }, (_, i) => ({ name: `出演者${'ABCD'[i]}`, role: `役名${i + 1}`, ...(img ? { image: ['person-a.jpg', 'grid-1.jpg', 'cover.jpg', 'full-single.jpg'][i] } : {}), text: text(i) }));
const model = { issue: { width: 148, height: 210 }, imageMeta: {}, captions: {} };
async function comp() { return (await loadRegistry()).components.voices; }
async function render(voices) { return (await comp()).render({ inputs: { voices, title: '出演者のことば', kicker: 'VOICES' }, variant: 'cards', model, tone: () => ({ top: 'light', bottom: 'light' }) }); }

// ---------- input contract ----------
test('voices/cards: 1 page, 2 to 4 people', async () => {
  const c = await comp();
  assert.ok(c, 'voices component exists');
  assert.equal(c.variants.cards?.pages, 1);
  assert.deepEqual(c.counts?.cards?.voices, [2, 4]);
  assert.deepEqual(c.required('cards'), ['voices']);
});

function issueWith(voices) {
  const base = loadIssue('test-issue-01');
  const m = { ...base, issue: clone(base.issue), flatplan: clone(base.flatplan), articles: clone(base.articles), images: { ...base.images }, captions: clone(base.captions), loadErrors: [] };
  const e = m.flatplan.pages.find((p) => p.layout === 'quote-page');
  e.layout = 'voices'; e.variant = 'cards';
  m.articles[e.article].meta.type = 'voices';
  m.articles[e.article].meta.voices = voices;
  return m;
}
const findings = async (m) => (await validateModel(m)).map((f) => `${f.level}:${f.code}`);
const pool = ['portrait-hamabe.jpg', 'tide-1.jpg', 'cover-harbor.jpg', 'stage-inline.jpg'];
const v = (n, f = (i) => ({ image: pool[i] })) => Array.from({ length: n }, (_, i) => ({ name: `N${i}`, role: 'r', text: '一言。', ...f(i) }));

test('voices: 1 person -> MISSING_INPUT, 5 -> TOO_MANY_ITEMS, 2-4 clean; a voice without text -> MISSING_INPUT; unknown photo -> MISSING_ASSET', async () => {
  assert.ok((await findings(issueWith(v(1)))).includes('error:MISSING_INPUT'));
  assert.ok((await findings(issueWith(v(5, (i) => ({ image: pool[i % 4] }))))).includes('error:TOO_MANY_ITEMS'));
  for (const n of [2, 3, 4]) assert.deepEqual((await findings(issueWith(v(n)))).filter((x) => x.startsWith('error') || x.startsWith('warning')), [], `${n} people`);
  const noText = v(3); delete noText[1].text;
  assert.ok((await findings(issueWith(noText))).includes('error:MISSING_INPUT'));
  assert.ok((await findings(issueWith(v(2, (i) => ({ image: i ? 'nope.jpg' : pool[0] }))))).includes('error:MISSING_ASSET'));
});

test('voices: some with a photo and some without -> VOICE_IMAGE_MIXED warning (cards stop lining up); all without is fine', async () => {
  assert.ok((await findings(issueWith(v(3, (i) => (i === 1 ? {} : { image: pool[i] }))))).includes('warning:VOICE_IMAGE_MIXED'));
  assert.ok(!(await findings(issueWith(v(3, () => ({}))))).includes('warning:VOICE_IMAGE_MIXED'));
});

test('article schema accepts type voices with a voices list and rejects a voice without a name', () => {
  const ok = { id: 'v', title: 'T', type: 'voices', priority: 2, target_pages: 1, voices: [{ name: 'A', role: 'r', image: 'a.jpg', text: 't' }] };
  assert.deepEqual(checkSchema('article', ok), []);
  assert.ok(checkSchema('article', { ...ok, voices: [{ text: 't' }] }).length > 0);
});

// ---------- rendering ----------
test('voices: people in order; the text starts on a new line under the name line; photo never cropped; text escaped', async () => {
  const vs = people(3);
  vs[2].text = '<script>x</script>台詞';
  const [p] = await render(vs);
  const order = [...p.html.matchAll(/class="vc-name">([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(order, vs.map((x) => x.name));
  for (const x of vs) assert.match(p.html, new RegExp(`class="vc-name">${x.name}</[a-z0-9]+>\\s*<span class="vc-role">${x.role}</span></p>\\s*<p class="vc-text`), `${x.name}: name line, then text paragraph`);
  assert.ok(!p.html.includes('<script>x'), 'escaped');
  assert.ok(/class="[^"]*\bfit\b/.test(p.html), 'measured frame (overflow -> P19)');
  const css = fs.readFileSync(path.join(PS, 'layouts/voices/style.css'), 'utf8');
  for (const r of css.split('}').filter((x) => /img/.test(x.split('{')[0] ?? ''))) assert.ok(!/object-fit\s*:\s*cover/.test(r), r);
});

// ---------- density + overflow (measured) ----------
const issue = { width: 148, height: 210, bleed: 3 };
const css = ['tokens', 'typography', 'page', 'grid', 'components'].map((n) => fs.readFileSync(path.join(PS, 'themes/base', `${n}.css`), 'utf8')).join('\n')
  + fs.readdirSync(path.join(PS, 'layouts')).filter((d) => fs.existsSync(path.join(PS, 'layouts', d, 'style.css'))).map((d) => fs.readFileSync(path.join(PS, 'layouts', d, 'style.css'), 'utf8')).join('\n');
async function measure(pages) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-vc-'));
  fs.cpSync(IMG2, path.join(dir, 'images'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><meta charset="utf-8"><style>${css}</style><body class="book">${pages.map((p, i) => `<section class="page" data-page="${i + 3}" data-side="right" data-layout="voices" data-variant="cards" data-chrome="full">${p.html}<div class="folio">${i + 3}</div></section>`).join('')}</body>`);
  const b = await launch();
  try { return (await collectMetrics(b, dir, issue)).pages; } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

test('voices density: 4 people x ~70 chars fit one A5 page; photos uncropped, same height, readable', { timeout: 120000 }, async () => {
  const [m] = await measure(await render(people(4)));
  assert.deepEqual(m.overflow, []);
  assert.deepEqual(m.outside, []);
  assert.equal(m.safe_violations, 0);
  assert.equal(m.images.length, 4);
  for (const im of m.images) {
    assert.ok(Math.abs((im.rect_mm.w / im.rect_mm.h) / (im.natural[0] / im.natural[1]) - 1) < 0.02, `${im.file} not cropped`);
    assert.ok(im.rect_mm.h >= 20, `${im.file} ${im.rect_mm.h.toFixed(1)}mm tall >= 20mm`);
  }
  const hs = m.images.map((i) => i.rect_mm.h);
  assert.ok(Math.max(...hs) - Math.min(...hs) < 0.5, `portraits line up (heights ${hs.map((h) => h.toFixed(1))})`);
});

test('voices overflow: comments too long for the card are reported (P19), not cut', { timeout: 120000 }, async () => {
  const [m] = await measure(await render(people(4, () => '長いコメントです。'.repeat(40))));
  assert.ok(m.overflow.length > 0);
});

test('voices: a comment over 150 characters -> VOICE_TEXT_LONG warning (the card grows past the photo; ask for 60-100 characters)', async () => {
  const vs = v(3); vs[1].text = 'あ'.repeat(151);
  assert.ok((await findings(issueWith(vs))).includes('warning:VOICE_TEXT_LONG'));
  vs[1].text = 'あ'.repeat(150);
  assert.ok(!(await findings(issueWith(vs))).includes('warning:VOICE_TEXT_LONG'));
});

test('voices: cards are as tall as their content (photo or text), so short comments leave the spare space at the page foot, not inside each card', { timeout: 120000 }, async () => {
  const [m] = await measure(await render(people(4, () => '短い一言です。')));
  assert.deepEqual(m.overflow, []);
  const lastBottom = Math.max(...m.images.map((i) => i.rect_mm.y + i.rect_mm.h));
  assert.ok(lastBottom < 210 * 0.8, `content ends at ${lastBottom.toFixed(1)}mm: the spare space is at the foot`);
});
