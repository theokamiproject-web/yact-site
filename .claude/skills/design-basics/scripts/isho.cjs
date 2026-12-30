// 意匠書：1つの公演の色・書体・文字の大きさを1枚にまとめ、チラシ・LP・SNS画像が同じ決まりに沿っているかを見る
// node isho.cjs new 元になるページ.html 意匠書.md [--w 390 --h 844]      … 測って下書きを作る（役割と「約束」は人が書く）
// node isho.cjs check 意匠書.md 作ったもの.html|.png [...] [--w --h]     … 決まりにない色・書体を挙げる
//   HTMLは色・書体・「7. 同じに書く言葉」、画像は画素の色だけを見る（画像の文字は見られない）
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const a=process.argv.slice(2),g=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:+a[i+1]},pos=a.filter((x,i)=>!x.startsWith('--')&&!(a[i-1]||'').startsWith('--'));
const lab=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);const l=Math.cbrt(.4122214708*c[0]+.5363325363*c[1]+.0514459929*c[2]),m=Math.cbrt(.2119034982*c[0]+.6806995451*c[1]+.1073969566*c[2]),s=Math.cbrt(.0883024619*c[0]+.2817188376*c[1]+.6299787005*c[2]);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const de=(x,y)=>{const p=lab(x),q=lab(y);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])};
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const con=(x,y)=>{const p=lum(x),q=lum(y);return(Math.max(p,q)+.05)/(Math.min(p,q)+.05)};
const NEAR=.045; // OKLab の距離。これより近い色は同じ色とみなす
function merge(list){const o=[];for(const[c,w]of list.sort((x,y)=>y[1]-x[1])){const f=o.find(t=>de(t[0],c)<NEAR);f?f[1]+=w:o.push([c,w])}return o}
async function html(b,f,W,H){const p=await b.newPage({viewport:{width:W,height:H}});await p.goto('file://'+path.resolve(f),{waitUntil:'networkidle',timeout:30000}).catch(()=>{});await p.evaluate(()=>document.fonts.ready);
const r=await p.evaluate(()=>{const C={},F={},Z={},A=(o,k,v)=>o[k]=(o[k]||0)+v;const hx=s=>{const m=s&&s.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);if(!m||(m[4]!==undefined&&+m[4]<.6))return null;return'#'+[1,2,3].map(i=>Math.round(+m[i]).toString(16).padStart(2,'0')).join('').toUpperCase()};
for(const e of document.querySelectorAll('body,body *')){if(e.closest('defs,symbol,script,style,noscript'))continue;const s=getComputedStyle(e),b=e.getBoundingClientRect();if(s.display=='none'||s.visibility=='hidden'||b.width*b.height<1)continue;const area=b.width*b.height;
 if(e instanceof SVGElement){if(e.namespaceURI&&/^(path|rect|circle|ellipse|polygon|use|text)$/.test(e.tagName)){let q=1;for(let n=e;n instanceof SVGElement;n=n.parentNode)q*=+getComputedStyle(n).opacity;const line=/^M[^A-Za-z]+L[^A-Za-z]+$/.test(e.getAttribute('d')||''),c=!line&&q*s.fillOpacity>=.6&&hx(s.fill);if(c)A(C,c,area*.5);const k=s.stroke!='none'&&q*s.strokeOpacity>=.6&&hx(s.stroke);if(k)A(C,k,(b.width+b.height)*parseFloat(s.strokeWidth))}}
 else{const c=hx(s.backgroundColor);if(c)A(C,c,area)}
 const t=[...e.childNodes].filter(n=>n.nodeType==3).map(n=>n.data.trim()).join('');if(t){const z=parseFloat(s.fontSize),c=hx(e instanceof SVGElement?s.fill:s.color);if(c)A(C,c,t.length*z*z*.3);A(F,s.fontFamily.split(',')[0].replace(/["']/g,'').trim()+' / '+s.fontWeight,t.length);A(Z,Math.round(z),t.length)}}
return{C,F,Z,T:document.body.innerText+[...document.querySelectorAll('[aria-label],[alt]')].map(e=>(e.getAttribute('aria-label')||'')+(e.getAttribute('alt')||'')).join(' '),w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight}});await p.close();return r}
async function img(b,f){const p=await b.newPage();const u='data:image/'+(/jpe?g$/i.test(f)?'jpeg':'png')+';base64,'+fs.readFileSync(f).toString('base64');const r=await p.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas'),k=Math.min(1,500/i.width);c.width=i.width*k;c.height=i.height*k;const x=c.getContext('2d');x.drawImage(i,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data,o={};let n=0;for(let j=0;j<d.length;j+=4){if(d[j+3]<128)continue;n++;const h='#'+[0,1,2].map(q=>Math.min(255,Math.round(d[j+q]/8)*8).toString(16).padStart(2,'0')).join('').toUpperCase();o[h]=(o[h]||0)+1}return{o,n}},u);await p.close();return r}
(async()=>{const[mode,x,...rest]=pos;const b=await chromium.launch(),W=g('w',390),H=g('h',844);
if(mode=='new'){const r=await html(b,x,W,H),out=rest[0]||'意匠書.md',tot=r.w*r.h;const c=merge(Object.entries(r.C)).filter(t=>t[1]/tot>.0004).slice(0,10);
 const F=Object.entries(r.F).sort((p,q)=>q[1]-p[1]).slice(0,6),Z=Object.entries(r.Z).sort((p,q)=>q[0]-p[0]);
 fs.writeFileSync(out,`# 意匠書：${path.basename(x,'.html')}
元: ${path.basename(x)}（幅${W}pxで測定）。数値は測った値、〔 〕は人が書く。

## 1. ひとことで
〔この公演の見た目を1行で。例：軒の内と外。止むまで動けない人たち〕

## 2. 色（ここにない色は使わない。白と黒も、使うなら書く）
| 色 | 役割と、使ってよい所 | 文字にするなら（明暗差4.5以上の地） |
|---|---|---|
${c.map(([h],i)=>`| ${h} | 〔${i?'':'地'}〕 | ${c.slice(0,5).map(([q])=>[q,con(h,q)]).filter(t=>t[1]>=4.5).slice(0,3).map(t=>`${t[0]} の上 ${t[1].toFixed(1)}`).join('、')||'使わない'} |`).join('\n')}

## 3. 書体
| 書体 / 太さ | 使う所 |
|---|---|
${F.map(([k])=>`| ${k} | 〔 〕 |`).join('\n')}
文字の大きさ（この媒体での実測、px）: ${Z.map(z=>z[0]).join('・')}

## 4. 題字
〔確定したデータの場所。変えてよいのは大きさと色だけ、など〕

## 5. 仕掛け（1つ）
〔この公演だけの手法を1つ。媒体ごとの置き換えも書く。例：LPは傘が題名の前後を通る／チラシはガラス越し〕

## 6. しないこと（3つまで）
〔例：黄色を傘以外に使わない〕

## 7. どの媒体にも同じに書く言葉（1行に1つ。題名・日程・会場・料金）
- 〔題名〕
- 〔日程〕
- 〔会場〕
`);console.log(`${out}　色${c.length}・書体${F.length}。〔 〕を埋めてから使う`)}
else if(mode=='check'){const md=fs.readFileSync(x,'utf8');const sec=n=>(md.split(/^## /m).find(s=>s.startsWith(n+'.'))||'');const P=[...new Set((sec(2).match(/#[0-9A-Fa-f]{6}\b/g)||[]).map(s=>s.toUpperCase()))],F=sec(3).split('\n').filter(l=>/^\|/.test(l)&&!/^\|(-|\s*書体)/.test(l)).map(l=>l.split('|')[1].split(' / ')[0].trim());if(!P.length){console.log('意匠書の「2. 色」に色がない');process.exit(1)}
 const hole=(md.match(/〔[^〕]*〕/g)||[]).length;if(hole)console.log(`注意 意匠書に書いていない欄が ${hole} か所`);let ng=0;
 const near=h=>P.map(q=>[q,de(h,q)]).sort((p,q)=>p[1]-q[1])[0];
 for(const f of rest){if(!fs.existsSync(f)){console.log('NG   ファイルがない '+f);ng++;continue}console.log('— '+path.basename(f));
  if(/\.html?$/i.test(f)){const r=await html(b,f,W,H),tot=r.w*r.h;const bad=merge(Object.entries(r.C)).filter(([h,w])=>w/tot>.0004&&near(h)[1]>=NEAR);bad.length?(ng++,console.log('NG   決まりにない色: '+bad.map(([h,w])=>`${h}（面積約${(w/tot*100).toFixed(1)}%、近いのは${near(h)[0]}）`).join('、'))):console.log('OK   色はすべて意匠書のもの');
   const bf=Object.keys(r.F).map(k=>k.split(' / ')[0]).filter((k,i,l)=>l.indexOf(k)==i&&!F.includes(k));bf.length?(ng++,console.log('NG   決まりにない書体: '+bf.join('、'))):console.log('OK   書体はすべて意匠書のもの');
   const nm=t=>t.normalize('NFKC').replace(/[\s—–\-〜~ー]/g,''),W7=sec(7).split('\n').filter(l=>/^- /.test(l)&&!/〔/.test(l)).map(l=>l.slice(2).trim()),ms=W7.filter(t=>!nm(r.T).includes(nm(t)));if(W7.length)ms.length?(ng++,console.log('NG   書かれていない・表記が違う言葉: '+ms.join('、'))):console.log(`OK   同じに書く言葉 ${W7.length}つがそろっている`);
   const un=P.filter(q=>!Object.keys(r.C).some(h=>de(h,q)<NEAR));if(un.length)console.log('参考 使っていない色: '+un.join('、'))}
  else{const r=await img(b,f);
   // 大きい面（12%以上）は意匠書の色そのもの、小さい面は意匠書の2色の中間（影・境目のにじみ）までを認める
   const seg=h=>{const c=lab(h);let m=9;for(const p of P)for(const q of P){const x=lab(p),y=lab(q),d=y.map((v,i)=>v-x[i]),n=d.reduce((k,v)=>k+v*v,0),t=n?Math.max(0,Math.min(1,d.reduce((k,v,i)=>k+v*(c[i]-x[i]),0)/n)):0;m=Math.min(m,Math.hypot(...x.map((v,i)=>v+t*d[i]-c[i])))}return m};
   const m=merge(Object.entries(r.o)).map(([h,n])=>[h,n/r.n]).filter(t=>t[1]>.003);const big=m.filter(t=>t[1]>=.12&&near(t[0])[1]>=NEAR),sm=m.filter(t=>t[1]<.12&&seg(t[0])>=.05),q=sm.reduce((k,t)=>k+t[1],0),viv=sm.filter(t=>Math.hypot(...lab(t[0]).slice(1))>.08&&t[1]>.005);
   const w=l=>l.slice(0,4).map(t=>`${t[0]} ${(t[1]*100).toFixed(1)}%`).join('、');
   if(big.length||viv.length||q>.05){ng++;console.log('NG   決まりにない色:'+(big.length?' 大きい面 '+w(big):'')+(viv.length?' 鮮やかな色 '+w(viv):'')+(q>.05?` 離れた色の合計 ${(q*100).toFixed(1)}%`:''))}else console.log(`OK   画素の色は意匠書の範囲（離れた色 ${(q*100).toFixed(1)}%）`);console.log('要確認 画像の書体・日程・会場は目で見る')}}
 console.log(ng?`NG ${ng}件`:'NG 0件');process.exitCode=ng?1:0}
else console.log('使い方: new 元.html 意匠書.md ／ check 意匠書.md 作ったもの...');await b.close()})()
