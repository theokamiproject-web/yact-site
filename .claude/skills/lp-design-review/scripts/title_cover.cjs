// 題名の前を物が通るとき、字が何%見えなくなるかを1字ずつ測る（動く画面・透ける物にも使える）
// node title_cover.cjs page.html --sel ".kv .title path" [--w 390 --h 844] [--n 24] [--step 0.5] [--max 12]
//   --sel は1要素=1字。頁が window.tick(秒) を持てばその時刻の画面を作って測る。無ければ step 秒ずつ待つ
const {chromium}=require('playwright');const path=require('path');const a=process.argv.slice(2),g=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1]};
(async()=>{const W=+g('w',390),H=+g('h',844),N=+g('n',24),st=+g('step',.5),MX=+g('max',12),sel=g('sel','h1');const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:H}});await p.goto('file://'+path.resolve(a[0]),{waitUntil:'load'});await p.waitForTimeout(400);
const q=await b.newPage();const px=async()=>{const s=(await p.screenshot()).toString('base64');return q.evaluate(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);window.D=x.getImageData(0,0,c.width,c.height).data;window.WW=c.width;return 1},s)};
const has=await p.evaluate(()=>typeof tick=='function');if(has)await p.evaluate(()=>tick(0));
const css=await p.addStyleTag({content:`body *{visibility:hidden!important}${sel.split(',').map(s=>s+','+s+' *').join(',')}{visibility:visible!important;color:#f0f!important;fill:#f0f!important}`});
const box=await p.$$eval(sel,E=>E.map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)}));await px();
await q.evaluate(B=>{window.M=B.map(([l,t,r,b])=>{const m=[],o=[];for(let y=Math.max(0,t);y<b;y+=2)for(let x=Math.max(0,l);x<Math.min(r,WW);x+=2){const i=(y*WW+x)*4;(D[i]>240&&D[i+1]<20&&D[i+2]>240?m:o).push(i)}return{m,o}})},box);await css.evaluate(e=>e.remove());
const R=box.map(()=>[]);for(let k=0;k<N;k++){if(has)await p.evaluate(t=>tick(t),k*st);else await p.waitForTimeout(st*1000);await px();
 (await q.evaluate(()=>{const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},Y=i=>.2126*f(D[i])+.7152*f(D[i+1])+.0722*f(D[i+2]);return M.map(({m,o})=>{const s=o.map(Y).sort((a,b)=>a-b),G=s[s.length>>1];let n=0;for(const i of m){const y=Y(i),c=(Math.max(y,G)+.05)/(Math.min(y,G)+.05);if(c<3)n++}return n/m.length*100})})).forEach((v,i)=>R[i].push(v))}
let ng=0;R.forEach((r,i)=>{const mx=Math.max(...r);if(mx>MX)ng++;console.log(`${mx>MX?'NG':'OK'} ${i+1}字目 見えない割合 最大${mx.toFixed(0)}%（${(r.indexOf(mx)*st).toFixed(1)}秒） 平均${(r.reduce((x,y)=>x+y)/r.length).toFixed(1)}%`)});console.log(`${W}x${H} ${N}時点を測定 上限${MX}% NG ${ng}字`);await b.close()})()
