// ロゴの縮小・単色・反転・ぼかしテストを1枚に（ロゴは単色SVG。fill/stroke の色は currentColor か #1d1d1b を想定）
// 使い方: node logo_test.cjs logo.svg out.png
// 合格の目安: 16〜24px で輪郭（シルエット）がすぐ分かる／内側の細部が潰れて黒い塊にならない／
//            反転（濃色地に白）でも形と地の関係が保てる／ぼかしても主な形と内側の空き（抜き）が分かる
const { chromium } = require('playwright'); const fs = require('fs');
const [file, out] = process.argv.slice(2);
let svg = fs.readFileSync(file, 'utf8').replace(/<rect[^>]*\/>/, '');
const vb = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number); const ar = vb[2] / vb[3];
const at = (h, color) => svg.replace('<svg ', `<svg width="${(h * ar).toFixed(0)}" height="${h}" `).replaceAll('#1d1d1b', color);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const sizes = [16, 24, 32, 64, 128];
  const row = (bg, fg, label) => `<div class="row" style="background:${bg};color:${fg}"><span>${label}</span>${sizes.map(h => `<figure>${at(h, fg)}<i>${h}px</i></figure>`).join('')}</div>`;
  await p.setContent(`<style>body{margin:0;font:12px sans-serif;width:max-content}.row{display:flex;align-items:flex-end;gap:28px;padding:18px 24px}.row span{width:90px}figure{margin:0;text-align:center}figure i{display:block;font-style:normal;opacity:.6;margin-top:6px}.blur svg{filter:blur(3px)}</style>
  ${row('#ffffff', '#1d1d1b', '黒1色')}${row('#1d1d1b', '#ffffff', '反転')}
  <div class="row blur" style="background:#fff;color:#1d1d1b"><span>ぼかし3px</span>${[64, 128].map(h => `<figure>${at(h, '#1d1d1b')}<i>${h}px</i></figure>`).join('')}</div>`);
  await (await p.$('body')).screenshot({ path: out }); await b.close();
})();
