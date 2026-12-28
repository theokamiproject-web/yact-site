// 手描きの線（シード固定で毎回同じ形）
function rng(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296))}
function wobLine(x1,y1,x2,y2,amp,r){
  const L=Math.hypot(x2-x1,y2-y1),n=Math.max(2,Math.round(L/14));
  const nx=-(y2-y1)/L,ny=(x2-x1)/L;let pts=[];
  let a=(r()-.5)*amp,b=(r()-.5)*amp; // ゆっくり揺れる
  for(let i=0;i<=n;i++){const t=i/n;const o=a*Math.sin(Math.PI*t)+b*Math.sin(2*Math.PI*t)*.5+(r()-.5)*amp*.25;
    pts.push([x1+(x2-x1)*t+nx*o,y1+(y2-y1)*t+ny*o])}
  return pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ')
}
function roughBox(el,{seed=1,color='#1F1D36',w=1.3,amp=2.2,over=3,fill=null}={}){
  const r=rng(seed),W=el.offsetWidth,H=el.offsetHeight,o=over;
  const j=()=>(r()-.5)*2;
  const d=[wobLine(-o+j(),0+j(),W+o+j(),0+j(),amp,r),wobLine(W+j(),-o+j(),W+j(),H+o+j(),amp,r),
           wobLine(W+o+j(),H+j(),-o+j(),H+j(),amp,r),wobLine(0+j(),H+o+j(),0+j(),-o+j(),amp,r)].join(' ');
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('class','rough');s.setAttribute('width',W);s.setAttribute('height',H);
  s.innerHTML=(fill?`<path d="M0 0H${W}V${H}H0Z" fill="${fill}"/>`:'')+`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if(getComputedStyle(el).position==='static')el.style.position='relative';
  el.appendChild(s);
}
function roughUnder(el,{seed=3,color='#E8A33D',w=2.4,amp=2.5,dy=2}={}){
  const r=rng(seed),W=el.offsetWidth,H=el.offsetHeight;
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('class','rough');s.setAttribute('width',W);s.setAttribute('height',H+10);
  s.innerHTML=`<path d="${wobLine(-2,H+dy,W+3,H+dy-1.5,amp,r)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  if(getComputedStyle(el).position==='static')el.style.position='relative';
  el.appendChild(s);
}
// 蛍光ペンの帯（数字の下に敷く）
function marker(el,{seed=5,color='rgba(232,163,61,.9)',h=.42,top=.52}={}){
  const r=rng(seed),W=el.offsetWidth,H=el.offsetHeight,y0=H*top,hh=H*h;
  const p=[[-3+r()*2,y0+r()*2],[W+3,y0-1.5+r()*2],[W+1+r()*2,y0+hh+r()*2],[-2,y0+hh+1.5+r()*1.5]];
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('class','rough');s.style.zIndex='-1';s.setAttribute('width',W);s.setAttribute('height',H);
  s.innerHTML=`<path d="M${p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')}Z" fill="${color}"/>`;
  el.style.position='relative';el.style.zIndex='0';el.style.isolation='isolate';el.prepend(s);
}
// 山の稜線（帯の上辺）。単位mm、幅216
function ridge(svg,{h=16,seed=9}={}){
  const r=rng(seed),pts=[];
  const prof=x=>{ // 0=帯の上端、正の値ほど高い
    const m=Math.max(0,14-Math.abs(x-62)*(x<62?0.34:0.24)); // 主峰（左はやや急）
    const sh=Math.max(0,7.5-Math.abs(x-100)*0.35);           // 右の肩
    const hill=2.2+1.4*Math.sin(x/9)+1.1*Math.sin(x/4.3+1);
    return Math.max(m,sh,hill)};
  for(let x=-2;x<=218;x+=1.5)pts.push([x,h-prof(x)+(r()-.5)*.5]);
  const top=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ');
  svg.setAttribute('viewBox',`0 0 216 ${h}`);svg.style.height=h+'mm';
  svg.innerHTML=`<path d="${top} L218 ${h+1} L-2 ${h+1}Z" fill="#1F1D36"/>`+
    `<path d="${pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+(p[1]-1.1).toFixed(2)).join(' ')}" fill="none" stroke="#E8A33D" stroke-width=".45" stroke-linecap="round" stroke-dasharray="7 1.6 14 2.2"/>`;
}

// 書体が読み込まれてから線を描き、描き終えた印を付ける（書体の前に描くと枠の寸法がずれる。書き出しと点検はこの印を待つ）
function whenReady(fn){document.fonts.ready.then(()=>Promise.all([...document.fonts].map(f=>f.load().catch(()=>0)))).then(()=>{fn();document.documentElement.dataset.ready='1'})}
