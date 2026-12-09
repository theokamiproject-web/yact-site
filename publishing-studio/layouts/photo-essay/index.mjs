import { esc, img, captionHtml, when, has } from '../_shared.mjs';

// scatter: whole photo (never cropped) as a bordered snap; width class from images.yaml orientation, tilt alternates l/r
// the first snap is the spread's lead (larger share; not with 6, where the left page already carries head + 3); the last one is pushed to the outer bottom corner so the eye leaves the spread there
const snap = (model, f, i, n) => {
  const o = model.imageMeta?.[f]?.orientation ?? 'landscape';
  const cls = i === 0 && n < 6 ? ' pe-sc-lead' : i === n - 1 ? ' pe-sc-last' : '';
  return `<figure class="pe-sc-snap${cls}" data-orient="${esc(o)}" data-tilt="${i % 2 ? 'r' : 'l'}"><div class="pe-sc-ph">${img(model, f, 'pe-sc-img')}</div>${captionHtml(model, f)}</figure>`;
};
const fig = (model, f, cls = '') => `<figure class="fig pe-fig ${cls}">${img(model, f)}${captionHtml(model, f)}</figure>`;

export default {
  family: 'photo-essay',
  components: {
    'photo-essay': {
      variants: { 'grid-3': { pages: 2 }, 'sequence-4': { pages: 2 }, 'wide-single': { pages: 2 }, scatter: { pages: 2 } },
      defaultVariant: 'grid-3',
      required: (v) => ['images', ...(v === 'grid-3' ? [] : [])],
      optional: ['title', 'kicker'],
      minImages: { 'grid-3': 3, 'sequence-4': 4, 'wide-single': 1, scatter: 4 },
      maxImages: { scatter: 6 },
      captions: true,
      render({ inputs: i, variant, model, tone }) {
        const [a, b, c, d] = i.images;
        const head = `<div class="pe-head c-all">${when(i.kicker, `<span class="kicker">${esc(i.kicker)}</span>`)}<h2>${esc(i.title)}</h2></div>`;
        if (variant === 'grid-3') {
          return [
            { chrome: 'folio', folioOn: tone(a).bottom, html: `<div class="pe-bleed-l">${img(model, a)}</div><div class="pe-capl ${tone(a).bottom === 'dark' ? 'on-dark' : ''}">${captionHtml(model, a)}</div>` },
            { html: `<div class="live pe-r">${head}<div class="c-all pe-r1">${fig(model, b)}</div><div class="c-all pe-r2">${fig(model, c)}</div></div>` },
          ];
        }
        if (variant === 'scatter') {
          // fewer snaps on the left page, which also carries the head (4→2/2, 5→2/3, 6→3/3); global index keeps the tilt alternating across the spread
          const k = Math.floor(i.images.length / 2);
          const n = i.images.length;
          const frame = (files, from, cls, extra = '') => `<div class="live pe-sc"><div class="c-all fit pe-sc-frame ${cls}">${extra}${files.map((f, j) => snap(model, f, from + j, n)).join('')}</div></div>`;
          return [
            { html: frame(i.images.slice(0, k), 0, 'pe-sc-l', head) },
            { html: frame(i.images.slice(k), k, 'pe-sc-r') },
          ];
        }
        if (variant === 'sequence-4') {
          return [
            { html: `<div class="live pe-seq"><div class="c-all">${fig(model, a, 'pe-tall')}</div><div class="c-1-3">${fig(model, b, 'pe-sq')}</div><div class="c-4-6">${fig(model, c, 'pe-sq')}</div></div>` },
            { html: `<div class="live pe-seq">${head}<div class="c-all">${fig(model, d, 'pe-tall')}</div></div>` },
          ];
        }
        return [
          { chrome: 'folio', html: `<div class="pe-wide">${img(model, a)}</div><div class="live pe-widecap"><div class="c-all">${captionHtml(model, a)}</div></div>` },
          { html: `<div class="pe-wide-r">${img(model, a)}</div><div class="live pe-wide-head"><div class="c-all">${head}</div></div>` },
        ];
      },
    },
    'full-bleed-photo': {
      variants: { single: { pages: 1 }, spread: { pages: 2 } },
      defaultVariant: 'single',
      required: () => ['hero_image'],
      optional: [],
      captions: true,
      render({ inputs: i, variant, model, tone }) {
        if (variant === 'single') return [{ chrome: 'folio', folioOn: tone(i.hero_image).bottom, dark: tone(i.hero_image).bottom === 'dark', html: `<div class="bleed">${img(model, i.hero_image)}</div><div class="fp-cap ${tone(i.hero_image).bottom === 'dark' ? 'on-dark' : ''}">${captionHtml(model, i.hero_image)}</div>` }];
        return [
          { chrome: 'folio', folioOn: tone(i.hero_image, 'left').bottom, html: `<div class="fp-sp fp-sp-l">${img(model, i.hero_image)}</div>` },
          { chrome: 'folio', folioOn: tone(i.hero_image, 'right').bottom, html: `<div class="fp-sp fp-sp-r">${img(model, i.hero_image)}</div><div class="fp-cap ${tone(i.hero_image, 'right').bottom === 'dark' ? 'on-dark' : ''}">${captionHtml(model, i.hero_image)}</div>` },
        ];
      },
    },
  },
};
