// スクロールの途中で、文字の後ろに動く物（固定の絵・動画・太陽など）が来たときのコントラストを測る
// 使い方: node scroll_contrast.cjs page.html [--w 390 --h 844] [--steps 24] [--ignore ".hero h1"]
// 文字を透明にした画面を撮り、文字の箱の中の最も差の小さい色（端の5%は捨てる）と文字色を比べる。4.5未満（大きい文字は3未満）をNG
const {chromium}=require('playwright'),path=require('path');
const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1]};
(async()=>{const w=+opt('w',390),h=+opt('h',844),steps=+opt('steps',24),ig=opt('ignore','');
const b=await chromium.launch(),p=await b.newPage({viewport:{width:w,height:h}}),q=await b.newPage();
await p.goto(/^https?:/.test(a[0])?a[0]:'file://'+path.resolve(a[0]),{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
const max=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight),bad={};let n=0;
for(let s=0;s<=steps;s++){await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),max*s/steps);await p.waitForTimeout(450);
 const T=await p.evaluate(ig=>{const o=[],W=document.createTreeWalker(document.body,4);let t;while(t=W.nextNode()){const x=t.textContent.trim(),e=t.parentElement;if(!x||/^(SCRIPT|STYLE)$/.test(e.tagName)||(ig&&e.closest(ig)))continue;const c=getComputedStyle(e);if(c.visibility=='hidden'||+c.opacity<.1)continue;const r=document.createRange();r.selectNodeContents(t);for(const b of r.getClientRects()){if(b.width<4||b.top<0||b.bottom>innerHeight||b.left<0||b.right>innerWidth)continue;if([.05,.5,.95].some(k=>{const u=document.elementFromPoint(b.x+b.width/2,b.y+b.height*k);return u&&!(e.contains(u)||u.contains(e))}))continue; /* 固定の帯などに隠れた行は数えない */const fs=parseFloat(c.fontSize);o.push({x:x.slice(0,18),b:[b.x,b.y,b.width,b.height].map(Math.round),c:c.color.match(/[\d.]+/g).map(Number),big:fs>=24||(fs>=18.66&&+c.fontWeight>=700)})}}return o},ig);
 const st=await p.addStyleTag({content:'*{-webkit-text-fill-color:transparent!important;transition:none!important}'});const png=(await p.screenshot()).toString('base64');await st.evaluate(e=>e.remove());
 const R=await q.evaluate(async({png,T})=>{const i=new Image();i.src='data:image/png;base64,'+png;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4},L=(r,g,b)=>.2126*f(r)+.7152*f(g)+.0722*f(b);return T.map(t=>{const d=g.getImageData(t.b[0],t.b[1],Math.max(1,t.b[2]),Math.max(1,t.b[3])).data,l=L(...t.c),v=[];for(let k=0;k<d.length;k+=28){const m=L(d[k],d[k+1],d[k+2]);v.push((Math.max(l,m)+.05)/(Math.min(l,m)+.05))}v.sort((x,y)=>x-y);return v[Math.floor(v.length*.05)]})},{png,T});
 T.forEach((t,i)=>{n++;if(R[i]<(t.big?3:4.5)&&(!bad[t.x]||R[i]<bad[t.x].r))bad[t.x]={r:R[i],at:Math.round(100*s/steps),big:t.big}})}
const K=Object.entries(bad).sort((x,y)=>x[1].r-y[1].r);for(const[t,v]of K)console.log(`NG ${v.r.toFixed(1)}（${v.big?'大きい文字3':'4.5'}以上が必要） 「${t}」 スクロール${v.at}%`);
console.log(`${K.length?'NG '+K.length+'件':'OK'}　${steps+1}か所・のべ${n}行を測定（${w}x${h}）`);await b.close();process.exit(K.length?1:0)})()
