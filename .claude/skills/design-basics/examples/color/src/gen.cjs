// 配色の練習：同じチラシの骨組みに、役割（墨・紙・主・副・淡）で色を流し込む
// node gen.cjs → ../a_*.html など。色は color.cjs make で作った値を使う
const fs = require('fs'), path = require('path');
const { make } = require('../../../scripts/color.cjs');
const cases = [
  { id: 'a_toudai', seed: '#1f3a5f', scheme: 'comp', troupe: '劇団ともしび 第7回公演', en: 'TOMOSHIBI No.7', title: '灯台守の娘',
    lead: '消えない光を、<br>さがして。', body: '岬の灯台に、ひとりで暮らす娘がいる。父が残した灯りを、今夜も守りつづける。ある嵐の夜、見知らぬ船乗りが流れ着き、娘の時間が動きはじめる。',
    // 夜の公演：紙と墨を入れ替えて地を暗くする。主は地、灯りの副を題字の一点だけに
    dark: true },
  { id: 'b_yukiakari', seed: '#8e3b2e', scheme: 'mono', troupe: '雪あかり実行委員会', en: 'YUKIAKARI 2027', title: '雪あかり',
    lead: '音のない夜に、<br>ひとつずつ灯す。', body: '雪に埋もれた町で、年に一度だけ道に灯りが並ぶ。祖母の代から続くその夜を、町の人たちが朗読と芝居で語りつぐ。' },
  { id: 'c_hitotsuyane', seed: '#c46a1c', scheme: 'analog', troupe: '劇団ひとつ屋根 旗揚げ公演', en: 'HITOTSUYANE No.1', title: 'ひとつ屋根',
    lead: 'うるさくて、<br>あたたかい。', body: '六人家族が暮らす古い家に、ある日、見知らぬ親戚がもうひとり増えた。台所の取り合いから始まる、にぎやかな一週間の話。' },
];
const tpl = (c, p) => {
  const bg = c.dark ? p['主'] : p['紙'], ink = c.dark ? p['紙'] : p['墨'], line = c.dark ? p['淡'] : p['主'];
  const title = c.dark ? p['紙'] : p['主'];  // 136pxの題字は大きい文字（3以上）で判定
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;600;800&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap"><style>
/* 配色：${JSON.stringify(p)} 基調=${c.seed} scheme=${c.scheme}${c.dark ? ' 地を暗く' : ''} */
html,body{margin:0}body{width:794px;height:1123px;background:${bg};color:${ink};font-family:'Zen Kaku Gothic New';position:relative;overflow:hidden}
.page{position:absolute;left:40px;right:40px;top:48px;bottom:64px;display:grid;grid-template-columns:repeat(6,1fr);column-gap:16px;grid-template-rows:auto 1fr auto}
.head{grid-column:1/7;display:flex;justify-content:space-between;font-size:12px;letter-spacing:.2em;border-top:1px solid ${line};padding-top:8px}
.title{grid-column:4/7;grid-row:2;writing-mode:vertical-rl;font-family:'Shippori Mincho';font-weight:800;font-size:136px;line-height:1;justify-self:end;margin-top:32px;color:${title}}
.title i{font-style:normal;color:${c.dark ? p['副'] : p['墨']}}
.copy{grid-column:1/4;grid-row:2;align-self:end;margin-bottom:64px}
.copy .lead{font-family:'Shippori Mincho';font-size:28px;line-height:1.6;margin:0 0 24px}
.copy p{font-size:16px;line-height:1.85;margin:0;max-width:20em}
.info{grid-column:1/7;grid-row:3;display:grid;grid-template-columns:repeat(6,1fr);column-gap:16px;border-top:1px solid ${line};padding-top:24px}
.info .date{grid-column:1/4;font-family:'Shippori Mincho';font-size:28px;line-height:1.3}
.info small,.info dt{display:block;font-family:'Zen Kaku Gothic New';font-size:12px;letter-spacing:.2em;margin-bottom:8px;color:${c.dark ? p['淡'] : (p['主字'] || p['主'])}}
.info .rest{grid-column:4/7;margin:0;font-size:12px;line-height:1.8}.info dt{margin:8px 0 0}.info dt:first-child{margin-top:0}.info dd{margin:0;font-size:16px}
.mark{position:absolute;right:40px;bottom:24px;width:16px;height:16px;border-radius:50%;background:${p['副']}}
</style><body><div class="page">
<div class="head"><span>${c.troupe}</span><span>${c.en}</span></div>
<div class="title">${c.title.replace(/^(.)/, '<i>$1</i>')}</div>
<div class="copy"><p class="lead">${c.lead}</p><p>${c.body}</p></div>
<div class="info"><div class="date"><small>DATE</small>2027.3.14 日<br>　　　3.15 月</div>
<dl class="rest"><dt>会場</dt><dd>港町市民ホール 小ホール</dd><dt>料金</dt><dd>一般2,500円／学生1,500円</dd><dt>お問い合わせ</dt><dd>000-0000-0000</dd></dl></div>
</div><div class="mark"></div></body>`;
};
for (const c of cases) {
  console.log(`\n=== ${c.id}`);
  const p = make(c.seed, c.scheme);
  // 夜の地（dark）では、灯りの副を明るく鮮やかに上書きする（自動の副はL0.55で濁った）
  if (c.dark) { const { fromLch, rgb2hex, matrix } = require('../../../scripts/color.cjs'); p['副'] = rgb2hex(fromLch(0.82, 0.15, 75)); console.log('副を上書き', p['副']); matrix(Object.values(p), Object.keys(p)); }
  fs.writeFileSync(path.join(__dirname, '..', c.id + '.html'), tpl(c, p));
}
// よくある失敗：彩度いっぱいの赤と青、薄い灰色の小さい文字、赤と緑の区別
const bad = { id: 'x_bad', troupe: '劇団ともしび 第7回公演', en: 'TOMOSHIBI No.7', title: '灯台守の娘', lead: cases[0].lead, body: cases[0].body, seed: '-', scheme: '-' };
fs.writeFileSync(path.join(__dirname, '..', 'x_bad.html'), tpl(bad, { '紙': '#ffffff', '墨': '#9a9a9a', '主': '#0033ff', '副': '#ff0000', '淡': '#00aa00' })
  .replace("color:${title}", '').replace(/(\.title\{[^}]*color:)[^;}]+/, '$1#ff0000').replace(/body\{width:794px;height:1123px;background:[^;]+/, 'body{width:794px;height:1123px;background:#0033ff').replace(/(body\{[^}]*color:)[^;]+/, '$1#9a9a9a'));
