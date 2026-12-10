import { esc, img, when } from '../_shared.mjs';

// One card per person: photo (whole, never cropped), a name line, then the comment on a NEW line.
// (Origin: a user correction — the name/heading and the comment must not run on in one line.)
const card = (model, v) => `<article class="vc-card${v.image ? '' : ' vc-noimg'}">
${when(v.image, `<div class="vc-ph">${img(model, v.image, 'vc-img')}</div>`)}<div class="vc-body"><p class="vc-head"><strong class="vc-name">${esc(v.name)}</strong>${when(v.role, ` <span class="vc-role">${esc(v.role)}</span>`)}</p>
<p class="vc-text">${esc(v.text)}</p></div></article>`;

export default {
  family: 'voices',
  components: {
    voices: {
      variants: { cards: { pages: 1 } },
      defaultVariant: 'cards',
      required: () => ['voices'],
      optional: ['title', 'kicker', 'deck'],
      counts: { cards: { voices: [2, 4] } },
      captions: false, // the name on the card identifies the photo
      validate(inputs) {
        const out = [];
        const vs = inputs.voices ?? [];
        vs.forEach((v, n) => {
          for (const k of ['name', 'text']) if (!String(v?.[k] ?? '').trim()) out.push({ level: 'error', code: 'MISSING_INPUT', message: `voices[${n}] needs "${k}"` });
        });
        vs.forEach((v, n) => {
          const len = [...String(v?.text ?? '')].length;
          if (len > 150) out.push({ level: 'warning', code: 'VOICE_TEXT_LONG', message: `voices[${n}] (${v.name}) is ${len} characters: the card grows past the photo and the page may overflow (P19). Ask for 60-100 characters per person` });
        });
        const withImg = vs.filter((v) => v?.image).length;
        if (withImg && withImg < vs.length) out.push({ level: 'warning', code: 'VOICE_IMAGE_MIXED', message: `${withImg} of ${vs.length} voices have a photo: cards will not line up. Give everyone a photo, or nobody` });
        return out;
      },
      render({ inputs: i, model }) {
        const vs = i.voices ?? [];
        const head = `<div class="vc-top">${when(i.kicker, `<span class="kicker">${esc(i.kicker)}</span>`)}${when(i.title, `<h2>${esc(i.title)}</h2>`)}${when(i.deck, `<p class="deck">${esc(i.deck)}</p>`)}</div>`;
        return [{ html: `<div class="live vc"><div class="c-all fit vc-frame vc-n${vs.length}">${head}${vs.map((v) => card(model, v)).join('')}</div></div>` }];
      },
    },
  },
};
