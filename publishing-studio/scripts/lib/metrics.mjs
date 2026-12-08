// DOM/CSS-derived per-page metrics. Runs in Chromium against output/<id>/web/index.html (screen media, fixed-size sheets).
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { safePage } from './browser.mjs';

export async function collectMetrics(browser, webDir, issue) {
  const page = await safePage(browser, { viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(webDir, 'index.html')).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const tokens = await page.evaluate(() => Object.fromEntries(['--columns', '--gutter', '--baseline', '--margin-top', '--margin-bottom', '--margin-inner', '--margin-outer', '--font-body', '--font-heading', '--font-display', '--color-paper', '--color-ink', '--color-accent', '--color-accent-2', '--fs-body', '--fs-caption', '--fs-h1', '--fs-display'].map((k) => [k, getComputedStyle(document.documentElement).getPropertyValue(k).trim()])));
  const pages = await page.evaluate(({ widthMm, heightMm, bleedMm, safeMm }) => {
    const GW = 60, GH = 84;
    const out = [];
    for (const pg of document.querySelectorAll('.page')) {
      const pr = pg.getBoundingClientRect();
      const k = pr.width / widthMm; // px per mm
      const rel = (r) => ({ x: (r.left - pr.left) / k, y: (r.top - pr.top) / k, w: r.width / k, h: r.height / k });
      const inChrome = (n) => !!(n.parentElement && n.parentElement.closest('.folio, .runhead'));
      const m = { n: Number(pg.dataset.page), layout: pg.dataset.layout, variant: pg.dataset.variant, article: pg.dataset.article, chrome: pg.dataset.chrome, spread: pg.dataset.spread ?? null, intentional_blank: pg.dataset.intentionalBlank === 'true', declared_intensity: pg.dataset.intensity ? Number(pg.dataset.intensity) : null };

      // text
      let chars = 0;
      const textRects = [];
      const fonts = new Set();
      const walker = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const t = n.textContent.replace(/\s+/g, '');
        if (!t || inChrome(n)) continue;
        const el = n.parentElement;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        chars += [...t].length;
        fonts.add(cs.fontFamily.split(',')[0].replace(/["']/g, '').trim());
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) textRects.push({ ...rel(r), fs: parseFloat(cs.fontSize) / k });
      }
      m.text_chars = chars;
      m.fonts = [...fonts];
      m.min_font_pt = textRects.length ? +(Math.min(...textRects.map((t) => t.fs)) / 0.3528).toFixed(1) : null;

      // images
      const images = [];
      // visible rect = element rect clipped by ancestors with overflow != visible (below .page; the screen-only .page clip is ignored)
      const visible = (el) => {
        let r = el.getBoundingClientRect();
        let box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        for (let a = el.parentElement; a && a !== pg; a = a.parentElement) {
          if (getComputedStyle(a).overflow === 'visible') continue;
          const ar = a.getBoundingClientRect();
          box = { left: Math.max(box.left, ar.left), top: Math.max(box.top, ar.top), right: Math.min(box.right, ar.right), bottom: Math.min(box.bottom, ar.bottom) };
        }
        return { left: box.left, top: box.top, width: Math.max(0, box.right - box.left), height: Math.max(0, box.bottom - box.top) };
      };
      const bleedShort = [];
      for (const img of pg.querySelectorAll('img')) {
        const r = img.getBoundingClientRect();
        const rr = rel(visible(img));
        const nw = img.naturalWidth, nh = img.naturalHeight;
        const scale = nw ? Math.max(r.width / nw, r.height / nh) : 0; // object-fit: cover
        const file = img.dataset.image ?? img.getAttribute('src');
        images.push({ file, ok: img.complete && nw > 0, natural: [nw, nh], rect_mm: rr, ppi: scale ? Math.round((k * 25.4) / scale) : 0 });
        // an edge that sits on the trim line (not inside the page, not extended into the bleed) is "short". The spine-side edge never needs bleed.
        const spine = pg.dataset.side === 'left' ? 'right' : pg.dataset.side === 'right' ? 'left' : null;
        const e = { left: rr.x, top: rr.y, right: widthMm - (rr.x + rr.w), bottom: heightMm - (rr.y + rr.h) };
        const short = Object.entries(e).filter(([edge, v]) => edge !== spine && v > -bleedMm + 0.5 && v < 0.5).map(([edge]) => edge);
        if (short.length) bleedShort.push({ file, edges: short });
      }
      m.images = images;

      // ink grid (whitespace estimate)
      const cells = new Uint8Array(GW * GH);
      const mark = (x, y, w, h, padX = 0, padY = 0) => {
        const x0 = Math.max(0, Math.floor(((x - padX) / widthMm) * GW)), x1 = Math.min(GW - 1, Math.floor(((x + w + padX) / widthMm) * GW));
        const y0 = Math.max(0, Math.floor(((y - padY) / heightMm) * GH)), y1 = Math.min(GH - 1, Math.floor(((y + h + padY) / heightMm) * GH));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) cells[j * GW + i] = 1;
      };
      for (const t of textRects) mark(t.x, t.y, t.w, t.h, 0.3, 1.2);
      for (const im of images) mark(im.rect_mm.x, im.rect_mm.y, im.rect_mm.w, im.rect_mm.h);
      let shapes = 0;
      for (const el of pg.querySelectorAll('*')) {
        if (el.closest('.folio, .runhead')) continue;
        const cs = getComputedStyle(el);
        const bg = cs.backgroundColor;
        const a = bg.startsWith('rgba') ? parseFloat(bg.split(',')[3]) : bg === 'transparent' ? 0 : 1;
        const hasGrad = cs.backgroundImage !== 'none';
        if ((a > 0.05 || hasGrad) && !el.classList.contains('live')) {
          const rr = rel(el.getBoundingClientRect());
          if (rr.w * rr.h > 4) { mark(rr.x, rr.y, rr.w, rr.h); shapes++; }
        }
        if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') shapes++;
      }
      if (pg.dataset.bg) cells.fill(1);
      let covered = 0;
      for (const c of cells) covered += c;
      // lowest inked row -> how far down the page the content reaches (MEASUREMENT). Relative to the live area when the page has one.
      let lowRow = -1;
      for (let j = GH - 1; j >= 0 && lowRow < 0; j--) for (let i = 0; i < GW; i++) if (cells[j * GW + i]) { lowRow = j; break; }
      const lowY = ((lowRow + 1) / GH) * heightMm;
      const liveEl = pg.querySelector('.live');
      const liveR = liveEl ? rel(liveEl.getBoundingClientRect()) : null;
      m.content_extent = +Math.min(1, lowY / heightMm).toFixed(3);
      m.content_extent_live = liveR && liveR.h > 0 ? +Math.max(0, Math.min(1, (lowY - liveR.y) / liveR.h)).toFixed(3) : m.content_extent;
      m.ink_ratio = +(covered / cells.length).toFixed(3);
      m.whitespace_ratio = +(1 - covered / cells.length).toFixed(3);

      // image ratio (clipped to the trim box)
      let imgArea = 0;
      for (const im of images) {
        const x0 = Math.max(0, im.rect_mm.x), y0 = Math.max(0, im.rect_mm.y);
        const x1 = Math.min(widthMm, im.rect_mm.x + im.rect_mm.w), y1 = Math.min(heightMm, im.rect_mm.y + im.rect_mm.h);
        if (x1 > x0 && y1 > y0) imgArea += (x1 - x0) * (y1 - y0);
      }
      m.image_ratio = +Math.min(1, imgArea / (widthMm * heightMm)).toFixed(3);
      m.bg_fill = pg.dataset.bg ?? null;

      // element counts & type scale
      m.text_blocks = pg.querySelectorAll('p, h1, h2, h3, blockquote, li, dt, dd').length;
      m.visual_elements = images.length + shapes + pg.querySelectorAll('h1, h2, h3, blockquote, .pullquote').length;
      let headPx = 0, bodyPx = 0;
      for (const el of pg.querySelectorAll('h1, h2, h3, .pullquote, .qp-text, .cv-title, .dv-title')) headPx = Math.max(headPx, parseFloat(getComputedStyle(el).fontSize));
      const bp = pg.querySelector('.body');
      bodyPx = bp ? parseFloat(getComputedStyle(bp).fontSize) : 0;
      m.headline_pt = +(headPx * 0.75).toFixed(1);
      m.body_pt = bodyPx ? +(bodyPx * 0.75).toFixed(1) : null; // running text only (.body); null on pages without any

      // typographic orphan lines: a paragraph / title / quote of >= 2 lines whose last line is <= 2 characters wide (MEASUREMENT)
      const orphans = [];
      for (const el of pg.querySelectorAll('.body p, .body li, .qp-text, .pullquote, h1, h2, h3, .deck, .lead')) {
        if (el.closest('.folio, .runhead')) continue;
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        if (!rects.length) continue;
        const fsPx = parseFloat(getComputedStyle(el).fontSize);
        const lines = new Map();
        for (const r of rects) { const key = Math.round(r.top / (fsPx * 0.5)); lines.set(key, (lines.get(key) ?? 0) + r.width); }
        const keys = [...lines.keys()].sort((a, b) => a - b);
        if (keys.length >= 2 && lines.get(keys.at(-1)) < fsPx * 2.2) orphans.push({ text: el.textContent.trim().slice(-10), lines: keys.length });
      }
      m.orphan_lines = orphans;

      // overflow / clipping
      const overflow = [];
      // text frames (.fit): measured geometry, so capacity never depends on constants duplicated in JS
      const frames = [];
      let textLines = 0;
      for (const el of pg.querySelectorAll('.fit')) {
        const cs = getComputedStyle(el);
        const cc = parseInt(cs.columnCount, 10) || 1;
        const auto = el.classList.contains('fit-auto'); // content-sized frame bounded by max-height
        const er = el.getBoundingClientRect();
        const maxH = cs.maxHeight !== 'none' ? parseFloat(cs.maxHeight) : null;
        let lines = 0;
        const w2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = w2.nextNode(); n; n = w2.nextNode()) {
          if (!n.textContent.trim() || n.parentElement.closest('.qm')) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          lines += [...range.getClientRects()].filter((r) => r.width > 0).length;
        }
        const gapPx = cs.columnGap === 'normal' ? 0 : parseFloat(cs.columnGap) || 0;
        const frame = { w: er.width / k, h: (auto && maxH ? maxH : er.height) / k, cols: cc, gap: gapPx / k, fs: parseFloat(cs.fontSize) / k, lh: parseFloat(cs.lineHeight) / k, auto, lines };
        frame.occupancy = frame.h > 0 ? +((lines * frame.lh) / (frame.h * cc)).toFixed(3) : null;
        frames.push(frame);
        textLines += lines;
      }
      m.fit_frames = frames.map((f) => ({ ...f, w: +f.w.toFixed(2), h: +f.h.toFixed(2), gap: +f.gap.toFixed(2), fs: +f.fs.toFixed(3), lh: +f.lh.toFixed(3) }));
      m.text_lines = textLines;
      m.text_occupancy = frames.length ? Math.max(...frames.map((f) => f.occupancy ?? 0)) : null;
      // table of contents capacity (rows that fit inside the live area)
      const tocItems = [...pg.querySelectorAll('.toc-item')];
      m.toc_items = tocItems.length ? { total: tocItems.length, fitting: tocItems.filter((el) => (el.getBoundingClientRect().bottom - pr.top) / k <= heightMm - safeMm).length } : null;
      for (const el of pg.querySelectorAll('.fit')) {
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) {
          overflow.push({ el: el.className, kind: 'content-clipped', scroll: [el.scrollWidth, el.scrollHeight], client: [el.clientWidth, el.clientHeight] });
        }
      }
      const lim = bleedMm + 0.5;
      const outside = [];
      for (const t of textRects) {
        if (t.x < -0.5 || t.y < -0.5 || t.x + t.w > widthMm + 0.5 || t.y + t.h > heightMm + 0.5) outside.push({ kind: 'text-outside-trim', rect: [t.x, t.y, t.w, t.h].map((v) => +v.toFixed(1)) });
      }
      for (const im of images) {
        const r = im.rect_mm;
        if (r.x < -lim || r.y < -lim || r.x + r.w > widthMm + lim || r.y + r.h > heightMm + lim) outside.push({ kind: 'image-beyond-bleed', file: im.file });
      }
      m.bleed_short = bleedShort;
      m.overflow = overflow;
      m.outside = outside;
      // safe area: text closer than safeMm to the trim edge (folio/runhead excluded by construction)
      m.safe_violations = textRects.filter((t) => t.x < safeMm - 0.2 || t.y < safeMm - 0.2 || t.x + t.w > widthMm - safeMm + 0.2 || t.y + t.h > heightMm - safeMm + 0.2).length;

      // folio
      const f = pg.querySelector('.folio');
      m.folio = f ? { text: f.textContent.trim(), expected: f.dataset.folioExpected ?? String(m.n) } : null;
      m.has_runhead = !!pg.querySelector('.runhead');
      out.push(m);
    }
    return out;
  }, { widthMm: issue.width, heightMm: issue.height, bleedMm: issue.bleed, safeMm: 5 });
  await page.close();
  return { pages, tokens };
}

/** Composite 0..100 "visual intensity" from measured values (not from the flatplan). */
export function measuredIntensity(m) {
  const imageScore = Math.min(1, m.image_ratio / 0.6) * 55;
  const headScore = Math.min(1, Math.max(0, (m.headline_pt - 8.5) / 40)) * 25;
  const fillScore = m.bg_fill ? 20 : 0;
  const densityPenalty = Math.min(1, m.text_chars / 1500) * 8;
  return Math.round(Math.max(0, Math.min(100, imageScore + headScore + fillScore - densityPenalty + 6)));
}
