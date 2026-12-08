#!/usr/bin/env node
// 公演LPの提出前チェック（自動でわかる項目だけ）。目で見る項目は SKILL.md のリストで行う。
// 使い方: node lp_check.cjs page.html [--first "#choose .btns"] [--min-font 17] [--body ".story p,.note"] [--out shots]
//   --first   1画面目に必ず見えている要素（例：公演地の2択ボタン）
//   --body    本文として17px以上を求める要素（既定 "p,li,dd"。注記・キャプションは除外したいとき指定）
//   --out     スクリーンショットの保存先
// 結果: 各項目 OK / NG / 要確認 を表示。NGがあれば終了コード1
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const a = process.argv.slice(2); const file = a[0]; if (!file) { console.error('使い方: node lp_check.cjs page.html [--first sel] [--min-font 17] [--body sel] [--out dir]'); process.exit(2); }
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const FIRST = opt('--first', null), MIN = +opt('--min-font', 17), BODY = opt('--body', 'p,li,dd'), OUT = opt('--out', 'lp_check_out');
fs.mkdirSync(OUT, { recursive: true }); let ng = 0; const say = (ok, msg) => { if (ok === false) ng++; console.log((ok === true ? 'OK   ' : ok === false ? 'NG   ' : '要確認 ') + msg); };
const url = /^https?:/.test(file) ? file : 'file://' + path.resolve(file);
(async () => {
  const b = await chromium.launch();
  // 1. 幅320/375/390 の1画面目・横スクロール
  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(url); await p.evaluate(() => document.fonts && document.fonts.ready); await p.waitForTimeout(600);
    const r = await p.evaluate((sel) => { const sw = document.documentElement.scrollWidth; let fv = null; if (sel) { const e = document.querySelector(sel); if (e) { const rc = e.getBoundingClientRect(); fv = { top: Math.round(rc.top), bottom: Math.round(rc.bottom) }; } } return { sw, fv }; }, FIRST);
    say(r.sw <= w, `${w}x${h} 横スクロール: 文書幅 ${r.sw}px`);
    if (FIRST) say(r.fv ? r.fv.bottom <= h : false, `${w}x${h} 1画面目に「${FIRST}」: ${r.fv ? `下端 ${r.fv.bottom}px / 画面 ${h}px` : '要素が見つからない'}`);
    say(errs.length === 0, `${w}x${h} スクリプトエラー: ${errs.length ? errs.slice(0, 3).join(' / ') : 'なし'}`);
    await p.screenshot({ path: `${OUT}/first_${w}x${h}.png` });
    if (w === 375) await p.screenshot({ path: `${OUT}/full_375.png`, fullPage: true });
    await p.close();
  }
  // 2. 文字の大きさ・コントラスト（375px、動きなし）
  const p = await b.newPage({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' });
  await p.goto(url); await p.evaluate(() => document.fonts && document.fonts.ready); await p.waitForTimeout(400);
  const t = await p.evaluate((BODY) => {
    const rgb = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(',').map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
    const lum = (c) => { const f = (x) => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > .5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
    const small = [], low = [];
    document.querySelectorAll(BODY).forEach((el) => { if (!el.textContent.trim() || el.closest('[aria-hidden="true"]')) return; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return; const fs = parseFloat(cs.fontSize); if (fs < 17) small.push(`${fs}px「${el.textContent.trim().slice(0, 12)}」`); });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) { const el = n.parentElement; if (!n.textContent.trim() || !el || el.closest('[aria-hidden="true"],script,style')) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const fg = rgb(cs.color), bg = bgOf(el); if (!fg) continue; const L1 = lum(fg), L2 = lum(bg), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); const fs = parseFloat(cs.fontSize), big = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700);
      if (cr < (big ? 3 : 4.5)) low.push(`${cr.toFixed(1)}:1 ${fs}px「${n.textContent.trim().slice(0, 12)}」`); }
    const ext = [...document.querySelectorAll('a[href]')].filter((x) => /^https?:/.test(x.getAttribute('href')) && !x.href.startsWith(location.origin));
    const extNoNote = ext.filter((x) => !/外部|↗|新しいタブ/.test(x.textContent + (x.getAttribute('aria-label') || '') + (x.nextElementSibling ? x.nextElementSibling.textContent : '')));
    const placeholder = [...document.querySelectorAll('a[href="#"]')].map((x) => x.textContent.trim().slice(0, 16));
    return { small: [...new Set(small)].slice(0, 8), low: [...new Set(low)].slice(0, 8), ext: ext.length, extNoNote: extNoNote.map((x) => x.textContent.trim().slice(0, 16)), placeholder };
  }, BODY);
  say(t.small.length === 0, `本文 ${MIN}px以上（対象 ${BODY}）: ${t.small.length ? t.small.join('、') : 'すべて満たす'}`);
  say(t.low.length === 0, `文字と背景のコントラスト（4.5:1、大きい文字3:1）: ${t.low.length ? t.low.join('、') : 'すべて満たす'}`);
  say(t.extNoNote.length === 0 ? true : false, `外部サイトへのリンクに「外部サイトに移動」の明示: 外部リンク ${t.ext}件${t.extNoNote.length ? '／明示なし: ' + t.extNoNote.join('、') : ''}`);
  if (t.placeholder.length) say(null, `href="#" のままのリンク（URL未設定）: ${t.placeholder.join('、')}`);
  // 3. 共有・検索・押しやすさ
  const m = await p.evaluate(() => { const g = (q) => { const e = document.querySelector(q); return e ? (e.getAttribute('content') || e.textContent || '').trim() : ''; };
    const btn = [...document.querySelectorAll('a,button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && /予約|チケット|購入|申し込|reserve|ticket/i.test(e.textContent); }).map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 14), h: Math.round(r.height), w: Math.round(r.width) }; });
    let ld = []; document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { try { const j = JSON.parse(s.textContent); (Array.isArray(j) ? j : [j]).forEach((x) => ld.push(x['@type'])); } catch (e) { ld.push('JSONエラー'); } });
    return { title: document.title, desc: g('meta[name="description"]'), ogt: g('meta[property="og:title"]'), ogi: g('meta[property="og:image"]'), ogd: g('meta[property="og:description"]'), tw: g('meta[name="twitter:card"]'), vp: g('meta[name="viewport"]'), btn, ld }; });
  say(!!m.title && !!m.desc, `title・meta description: ${m.title ? 'titleあり' : 'titleなし'}／${m.desc ? 'descriptionあり' : 'descriptionなし'}`);
  say(!!(m.ogt && m.ogi) ? true : null, `OGP（og:title / og:image / og:description、twitter:card）: ${[m.ogt ? 'title' : '', m.ogi ? 'image' : '', m.ogd ? 'description' : '', m.tw ? 'twitter' : ''].filter(Boolean).join('・') || 'なし'}${m.ogt && m.ogi ? '' : '（SNS共有で絵が出ない）'}`);
  if (m.ogi && !/^https:\/\/[^【]+$/.test(m.ogi)) say(null, `og:image が公開URLの絶対パスになっていない: ${m.ogi}`);
  say(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/.test(m.vp), `ピンチ拡大を禁止していない（viewport: ${m.vp || 'なし'}）`);
  const small = m.btn.filter((b) => b.h < 44); say(m.btn.length ? small.length === 0 : null, `予約ボタンの高さ44px以上: ${m.btn.length ? (small.length ? small.map((b) => `${b.h}px「${b.t}」`).join('、') : m.btn.length + '個すべて満たす') : '予約ボタンが見つからない'}`);
  say(m.ld.some((x) => /Event/.test(x)) ? true : null, `構造化データ（TheaterEvent等）: ${m.ld.length ? m.ld.join('、') : 'なし'}`);
  // 4. 動きを減らす設定で、動いている要素が残っていないか
  const rm = await p.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && x.effect && x.effect.getComputedTiming().activeDuration > 1000).map((x) => (x.effect.target && (x.effect.target.className.baseVal ?? x.effect.target.className)) || '?'));
  say(rm.length === 0, `動きを減らす設定で動き続ける要素: ${rm.length ? [...new Set(rm)].slice(0, 6).join('、') : 'なし'}`);
  await b.close();
  console.log(`\n画像: ${OUT}/ （first_*.png は自分の目で見ること）`); console.log(ng ? `NG ${ng}件` : '自動チェックは通過。続けて SKILL.md の「目で見る項目」を行う'); process.exit(ng ? 1 : 0);
})();
