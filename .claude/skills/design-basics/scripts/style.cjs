#!/usr/bin/env node
// 様式（53種）を言葉から選び、色と書体を出す。中身は styles.json、使い方の約束は references/styles.md
//   node style.cjs find 静か 懐かしい [--no 暗い] [--top 3] … 印象の言葉から候補。分類と骨格が重ならない組を選ぶ
//   node style.cjs card 18 51                … 見分ける所・向き不向き・似た様式との違い・作り方
//   node style.cjs css 18                    … 色（実測の比つき）と書体の CSS。そのまま原稿の先頭に貼れる
//   node style.cjs tile 3,18,51 見本.png --title '銀河|鉄道の夜' … 同じ題名を様式ごとの書体と色で並べる（依頼主に選んでもらう用）
//   node style.cjs check                     … 全様式の色を測り、文字の組が基準未満のものを出す
//   node style.cjs words                     … 使える印象の言葉
'use strict';
const path = require('path'), C = require('./color.cjs');
const D = require('./styles.json'), by = n => D.find(d => d.n === +n || d.name === n);
const SAME = { 怖い: '暗い', 恐怖: '暗い', 悲劇: '暗い', 夜: '暗い', 不条理: '幻想', 夢: '幻想', 不思議: '幻想', 笑える: '滑稽', 喜劇: '滑稽', 笑い: '滑稽', 昔: '懐かしい', 昭和: '懐かしい', レトロ: '懐かしい', 子ども: '楽しい', にぎやか: '楽しい', ポップ: '楽しい', 祭り: '華やか', 派手: '華やか', 豪華: '華やか', 上品: '格調', 高級: '格調', 古典: '格調', 温かい: 'やさしい', やわらかい: 'やさしい', 手づくり: '素朴', 地域: '素朴', 市民: '素朴', 反骨: '強い', 激しい: '強い', かっこいい: '強い', 実験: '強い', 機械: '未来', SF: '未来', 恋愛: '恋', 甘い: '恋', 冒険: '旅', 列車: '旅', 余白: '静か', 静謐: '静か', 整理: '知的', 社会: '冷たい', 無機質: '冷たい', 春: 'やさしい', 冬: '静か', 絵本: 'かわいい', 上質: '格調', 親しみ: 'やさしい', かわいさ: 'かわいい', 懐かしさ: '懐かしい', 手作り感: '素朴', 手づくり感: '素朴', 人の気配: '素朴', 高級感: '格調', 目立たせたい: '強い', 手作り: '素朴', 目立つ: '強い', 物語: '幻想', 幻想的: '幻想', 先進的: '未来', デジタル: '未来' };
const WORDS = [...new Set(D.flatMap(d => d.w))], norm = w => WORDS.includes(w) ? w : SAME[w];
const lch = a => C.fromLch(...a);

// 色：地・主・副は styles.json の値から作る。墨は7:1以上、主字・副字は4.5:1以上になるまで明るさだけ動かす
function palette(d) {
  const [g, m, a] = d.c, dark = g[0] < 0.5, bg = lch(g);
  const until = (c, min) => { let [L, ch, h] = c; for (; L > 0 && L < 1; L += dark ? 0.01 : -0.01) { const v = lch([L, ch, h]); if (C.ratio(C.hex2rgb(C.rgb2hex(v)), bg) >= min) return v; } return lch([dark ? 1 : 0, 0, h]); };
  const ink = until([dark ? 0.94 : 0.24, Math.min(0.02, g[1] + 0.004), g[2]], 7), main = lch(m), sub = lch(a);
  const on = c => { const o = [ink, bg].filter(x => C.ratio(x, c) >= 4.6); return (o.length ? o : [[1, 1, 1], [0, 0, 0]]).sort((p, q) => C.ratio(q, c) - C.ratio(p, c))[0]; }; // 墨か地で足りればそれを使い、足りなければ白か黒
  const o = { 地: bg, 墨: ink, 主: main, 副: sub, 主字: until(m, 4.55), 副字: until(a, 4.55), 主の上の字: on(main), 副の上の字: on(sub) };
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, C.rgb2hex(v)]));
}
const VAR = { 地: 'ground', 墨: 'ink', 主: 'main', 副: 'sub', 主字: 'main-text', 副字: 'sub-text', 主の上の字: 'on-main', 副の上の字: 'on-sub' };
const pairs = p => [['墨', '地', 7], ['主字', '地', 4.5], ['副字', '地', 4.5], ['主の上の字', '主', 4.5], ['副の上の字', '副', 4.5]].map(([a, b, min]) => ({ a, b, min, r: C.ratio(C.hex2rgb(p[a]), C.hex2rgb(p[b])) }));
const link = ds => 'https://fonts.googleapis.com/css2?' + [...new Set(ds.flatMap(d => [d.fe, d.fj]))].map(f => 'family=' + f.replace(/ /g, '+')).join('&') + '&display=swap';
const SRC = { 原: '記事の本文を読んで要約（向き不向き・作り方・色は自前）' };

// 記事の「印象から選ぶ」7つ。k のどれかを入れると、記事の3つ（s）が上に来る。hint は記事の助言の要約
const MOOD = [
  { k: ['上質', '高級', '高級感'], s: [17, 18, 14], hint: '色は2〜3色まで、余白を広く' },
  { k: ['親しみ', 'かわいさ'], s: [13, 34, 49], hint: 'キャラクターを1つ決め、チラシからSNSまで同じ顔で通す' },
  { k: ['懐かしさ'], s: [10, 9, 7], hint: '届けたい世代が子どものころに見ていた年代で選ぶ' },
  { k: ['手作り感', '手づくり感', '人の気配'], s: [48, 42, 51], hint: '線のゆがみや版のずれは残し、文字の情報だけは整える' },
  { k: ['目立つ', '目立たせたい'], s: [43, 11, 53], hint: '白黒に1色。見出しを思いきり大きく、要素を減らす' },
  { k: ['幻想的', '物語'], s: [30, 24, 26], hint: '明るく淡い側（24）か、暗く濃い側（30・28）かを先に決める' },
  { k: ['先進的', 'デジタル'], s: [4, 23, 38], hint: '情報の整理は4、空気づくりは23、と役割を分ける' },
];
// 上の7つ以外の言葉の代表3つ（同点のとき番号順にしないため）。演劇向けに自前で決めた
const BEST = { 静か: [1, 27, 52], 自然: [33, 31, 6], 知的: [3, 5, 47], 強い: [43, 53, 47], 冷たい: [43, 38, 3], 楽しい: [8, 49, 50], やさしい: [49, 33, 10], 幻想: [30, 24, 26], 懐かしい: [10, 15, 51], 未来: [38, 23, 12], 華やか: [18, 16, 8], 滑稽: [44, 13, 45], 旅: [18, 25, 12], 格調: [17, 14, 18], 暗い: [27, 28, 53], 恋: [35, 30, 20], 素朴: [49, 48, 42], かわいい: [34, 45, 35] };
// 点数：印象の言葉は styles.json で前にあるほど強い（3・2・1.5…）。言葉そのものが「向く」「見分ける」にあれば+3、「向かない」にあれば−4
function find(words, no, top) {
  const n = no.map(x => norm(x) || x), text = d => d.name + d.see + d.play;
  const s = D.filter(d => !n.some(y => d.w.includes(y) || text(d).includes(y))).map(d => {
    const hit = [], add = (w, v) => { hit.push(w); x.v += v; }, x = { d, hit, v: 0 };
    for (const w of new Set(words)) { if (MOOD.some(m => m.k.includes(w) && m.s.includes(d.n))) { add(w, 9); continue; } const i = d.w.indexOf(norm(w)); if (i >= 0) add(w, ([3, 2, 1.5, 1][i] || 1) + (BEST[norm(w)].includes(d.n) ? 3 : 0)); if (text(d).includes(w)) i >= 0 ? (x.v += 3) : add(w, 3); if (d.no.includes(w)) x.v -= 4; }
    return x; }).filter(x => x.hit.length && x.v > 0);
  const bad = [...words, ...no].filter(w => !norm(w) && !D.some(d => (text(d) + d.no).includes(w)));
  if (bad.length) console.log(`当たる様式がない言葉: ${bad.join('・')}（使える言葉: ${WORDS.join('・')}）`);
  const out = [], pool = [...s], val = x => x.v - out.filter(o => o.d.g === x.d.g).length * 2 - out.filter(o => o.d.f === x.d.f).length; // 分類・骨格が重なる候補は下げる
  while (out.length < top && pool.length) { pool.sort((a, b) => val(b) - val(a) || a.d.n - b.d.n); out.push(pool.shift()); }
  return { out, rest: pool.sort((a, b) => b.v - a.v || a.d.n - b.d.n) };
}
const card = d => `${String(d.n).padStart(2, '0')} ${d.name}（${d.en}）｜${d.g}｜${d.era}
  見分ける　${d.see}
  向く　　　${d.play}
  向かない　${d.no}
  違い　　　${Object.entries(d.near).map(([k, v]) => `${k} ${by(k).name}：${v}`).join('\n  　　　　　')}
  作り方　　${d.how}（骨格 ${d.f}）
  書体　　　${d.fe} ／ ${d.fj}　　探す英語　${d.q}
  根拠　　　${SRC[d.src]}`;

async function tile(ds, out, title) {
  const { chromium } = require('playwright'), b = await chromium.launch(), W = 460;
  const pg = await b.newPage({ viewport: { width: ds.length * (W + 24) + 24, height: 800 }, deviceScaleFactor: 2 });
  const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])), ch = [...title.replace(/\|/g, '')], per = ch.length > 5 ? Math.ceil(ch.length / Math.ceil(ch.length / 4)) : ch.length;
  const rows = title.includes('|') ? title.split('|') : ch.reduce((r, c, i) => { i % per ? r[r.length - 1] += c : r.push(c); return r; }, []); // 改行は「|」で指定（なければ4字以内で折る）
  const fs = Math.min(112, 290 / rows.length / 1.2, (W - 64) / Math.max(...rows.map(r => [...r].length)) * 0.97);
  await pg.setContent(`<meta charset=utf-8><link rel=stylesheet href="${link(ds)}"><style>*{margin:0;box-sizing:border-box}body{background:#d9d9d9;padding:24px;display:flex;gap:24px;font:14px/1.7 'Noto Sans CJK JP',sans-serif;align-items:stretch}
  .c{width:${W}px;display:flex;flex-direction:column;background:#fff}.v{height:430px;padding:32px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}.t{font-size:${fs}px;line-height:1.2;white-space:nowrap}.e{font-size:30px;line-height:1.2}.p{display:flex;height:64px}.p i{flex:1;font-style:normal;font-size:11px;padding:6px 8px;line-height:1.4}.x{padding:16px 20px 20px;flex:1}.x b{font-size:17px}</style>
  ${ds.map(d => { const p = palette(d), on = c => C.ratio(C.hex2rgb('#111111'), C.hex2rgb(c)) > 4.6 ? '#111' : '#fff';
    return `<div class=c><div class=v style="background:${p.地};color:${p.墨}"><div class=e lang=en style="font-family:'${d.fe}';color:${p.主字}">${esc(d.en.split(' / ')[0])}</div><div class=t style="font-family:'${d.fj}','Noto Serif CJK JP'">${rows.map(esc).join('<br>')}</div><div style="font-size:16px"><span style="background:${p.主};color:${p['主の上の字']};padding:4px 12px;margin-right:12px">前売</span><span style="color:${p.副字}">10月3日　19時開演</span></div></div>
    <div class=p>${['地', '墨', '主', '副'].map(k => `<i style="background:${p[k]};color:${on(p[k])}">${k}<br>${p[k]}</i>`).join('')}</div><div class=x><b>${d.n}　${d.name}</b>　${d.era}<br>${d.see.split('／').map(s => '・' + esc(s)).join('<br>')}<br><b style="font-size:14px">向く</b>　${esc(d.play)}<br><b style="font-size:14px">向かない</b>　${esc(d.no)}</div></div>`; }).join('')}`);
  await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(400);
  await pg.screenshot({ path: out, fullPage: true }); await b.close(); console.log('→', out);
}

async function main() {
  const [cmd, ...a] = process.argv.slice(2), opt = {}, rest = [];
  for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? (opt[a[i].slice(2)] = a[++i]) : rest.push(a[i]);
  const get = s => s.join(',').split(',').filter(Boolean).map(n => by(n) || (console.error('番号か名前が違います: ' + n), process.exit(1)));
  if (cmd === 'words') return console.log(WORDS.join('・') + '\n言い換え: ' + Object.entries(SAME).map(([k, v]) => `${k}→${v}`).join('、'));
  if (cmd === 'find' && rest.length) {
    const { out, rest: more } = find(rest, opt.no ? opt.no.split(',') : [], +(opt.top || 3));
    out.forEach(x => console.log(`${x.d.n} ${x.d.name}（合う言葉: ${x.hit.join('・')}／骨格 ${x.d.f}）\n   向く: ${x.d.play}\n   向かない: ${x.d.no}`));
    MOOD.filter(m => m.k.some(k => rest.includes(k))).forEach(m => console.log(`ヒント（${m.k[0]}）: ${m.hint}`));
    if (more.length) console.log('ほかの候補: ' + more.slice(0, 8).map(x => `${x.d.n} ${x.d.name}`).join('、'));
    if (out.length) console.log(`見比べる: node scripts/style.cjs tile ${out.map(x => x.d.n).join(',')} 見本.png --title 題名`);
    return;
  }
  if (cmd === 'card' && rest.length) return console.log(get(rest).map(card).join('\n\n'));
  if (cmd === 'css' && rest.length) return get(rest).forEach(d => { const p = palette(d);
    console.log(`<!-- 様式 ${d.n} ${d.name} -->\n<link rel="stylesheet" href="${link([d])}">\n:root{${Object.entries(p).map(([k, v]) => `--${VAR[k]}:${v}`).join(';')};--latin:'${d.fe}';--ja:'${d.fj}'}\n/* ${pairs(p).map(x => `${x.a}と${x.b} ${x.r.toFixed(1)}`).join('、')} */`); });
  if (cmd === 'tile' && rest.length > 1) return tile(get([rest[0]]), rest[1], opt.title || '銀河鉄道の夜');
  if (cmd === 'check') {
    let ng = 0; for (const d of D) for (const x of pairs(palette(d))) if (x.r < x.min) { ng++; console.log(`NG ${d.n} ${d.name}: ${x.a}と${x.b} ${x.r.toFixed(2)}（${x.min}以上）`); }
    for (const m of MOOD) for (const k of m.k) { const g = find([k], [], 3).out.map(x => x.d.n); if (m.s.some(n => !g.includes(n))) { ng++; console.log(`NG 印象「${k}」: ${g}（記事は ${m.s}）`); } }
    console.log(`${D.length}様式 × 5組 = ${D.length * 5}組と、印象${MOOD.length}つの答え。NG ${ng}`); process.exitCode = ng ? 1 : 0; return;
  }
  console.log(require('fs').readFileSync(__filename, 'utf8').split('\n').slice(1, 9).join('\n').replace(/^\/\/ ?/gm, ''));
}
module.exports = { palette, find, by }; if (require.main === module) main();
