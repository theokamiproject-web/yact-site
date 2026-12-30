// SNS告知画像の練習：架空公演「灯台守の娘」。配色A（夜）＋2色化した写真（パブリックドメイン「俊寛」）
// node gen.cjs v1|v2 → ../{v}_{fmt}.html
const fs = require('fs'), path = require('path');
const C = { bg: '#1f3a5f', ink: '#f1f4f7', acc: '#fcb442', sub: '#d0d8e4' };
const v = process.argv[2] || 'v2';
const fonts = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@600;800&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap">`;
const base = (w, h, css, body) => `<!doctype html><meta charset="utf-8">${fonts}<style>html,body{margin:0}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background:${C.bg};color:${C.ink};font-family:'Zen Kaku Gothic New'}
.ph{position:absolute;background:url(photo_night.jpg) center/cover}.t{font-family:'Shippori Mincho';font-weight:800;line-height:1}.t i{font-style:normal;color:${C.acc}}${css}</style><body>${body}</body>`;
const info = (cls) => `<div class="${cls}"><div class="d">2027.3.14 日・15 月</div><div class="pl">港町市民ホール 小ホール</div><div class="pr">一般2,500円／学生1,500円　予約はプロフィールのリンクから</div></div>`;
const out = {};
if (v === 'v1') {
  // 1回目：A4チラシの文字の比率をそのまま縮めた（よくある作り方）
  out.ig_feed = base(1080, 1350, `.ph{left:0;top:0;width:1080px;height:1350px}.t{position:absolute;right:20px;top:40px;writing-mode:vertical-rl;font-size:180px}.i{position:absolute;left:40px;bottom:30px;font-size:24px;line-height:1.6}.d{font-size:36px}`,
    `<div class="ph"></div><div class="t"><i>灯</i>台守の娘</div>${info('i')}`);
  out.ig_story = base(1080, 1920, `.ph{left:0;top:0;width:1080px;height:1920px}.t{position:absolute;right:40px;top:120px;writing-mode:vertical-rl;font-size:200px}.i{position:absolute;left:40px;bottom:60px;font-size:28px;line-height:1.6}.d{font-size:40px}`,
    `<div class="ph"></div><div class="t"><i>灯</i>台守の娘</div>${info('i').replace('　予約は', '</div><div class="pr2">予約は')}`);
  out.x = base(1200, 675, `.ph{left:0;top:0;width:1200px;height:675px}.t{position:absolute;right:30px;top:30px;writing-mode:vertical-rl;font-size:120px}.i{position:absolute;left:30px;bottom:24px;font-size:20px;line-height:1.6}.d{font-size:30px}`,
    `<div class="ph"></div><div class="t"><i>灯</i>台守の娘</div>${info('i')}`);
} else {
  // 2回目：表示幅から逆算（スマホで11px以上→原寸で30px以上）。写真は地の暗い所と分け、文字は写真の外か暗い所に
  out.ig_feed = base(1080, 1350, `.ph{left:0;top:0;width:1080px;height:860px}.ph::after{content:'';position:absolute;inset:auto 0 0 0;height:200px;background:linear-gradient(transparent,${C.bg})}
.t{position:absolute;left:90px;top:900px;font-size:150px;letter-spacing:.04em}.i{position:absolute;left:94px;top:1100px;font-size:34px;line-height:1.5}.d{font-size:52px;font-family:'Shippori Mincho';font-weight:600;margin-bottom:6px}.pr{color:${C.sub}}`,
    `<div class="ph"></div><div class="t"><i>灯</i>台守の娘</div>${info('i')}`);
  out.ig_story = base(1080, 1920, `.pr2{color:${C.sub}}.ph{left:0;top:0;width:1080px;height:1100px}.ph::after{content:'';position:absolute;inset:auto 0 0 0;height:300px;background:linear-gradient(transparent,${C.bg})}
.t{position:absolute;left:90px;top:1040px;font-size:170px;letter-spacing:.04em}.i{position:absolute;left:94px;top:1250px;font-size:38px;line-height:1.5}.d{font-size:58px;font-family:'Shippori Mincho';font-weight:600;margin-bottom:6px}.pr{color:${C.sub};width:820px}`,
    `<div class="ph"></div><div class="t"><i>灯</i>台守の娘</div>${info('i').replace('　予約は', '</div><div class="pr2">予約は')}`);
  out.x = base(1200, 675, `.ph{left:0;top:0;width:640px;height:675px;background-position:30% 20%}.ph::after{content:'';position:absolute;inset:0 0 0 auto;width:160px;background:linear-gradient(90deg,transparent,${C.bg})}
.t{position:absolute;left:650px;top:150px;font-size:92px;letter-spacing:.04em;white-space:nowrap}.i{position:absolute;left:664px;top:320px;font-size:44px;line-height:1.45;width:520px}.d{font-size:56px;font-family:'Shippori Mincho';font-weight:600;margin-bottom:8px}`,
    `<div class="ph"></div><div class="t"><i>灯</i>台守の娘</div><div class="i"><div class="d">2027.3.14・15</div><div class="pl">港町市民ホール</div></div>`);
}
for (const [k, html] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, `${v}_${k}.html`), html);
