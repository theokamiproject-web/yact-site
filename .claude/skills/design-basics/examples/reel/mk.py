import json
P=json.load(open('parts.json'))
open('reel.html','w').write('''<!doctype html><meta charset=utf-8><style>*{margin:0}body{width:1080px;height:1920px;overflow:hidden;font-family:"Noto Sans CJK JP"}svg{position:absolute;inset:0}
.t{position:absolute;left:90px;top:330px;font-weight:900;font-size:118px;line-height:1.38;letter-spacing:-.02em;font-feature-settings:"palt"}
#end{position:absolute;left:90px;top:1130px;width:840px}#end b{display:block;font-weight:900;font-size:46px;letter-spacing:.28em}#end p{font-weight:900;font-size:78px;margin-top:34px;font-feature-settings:"palt"}#end p small{font-size:44px;margin:0 .15em}#end i{font-style:normal;font-weight:500;font-size:32px;display:block;margin-top:22px}</style>
<body><svg width=1080 height=1920><g id=w><g id=heads></g><path id=line d="'''+P['line']+'''"/><path id=bar d="M162 38h38v13h-38z"/><path id=kubi d="'''+P['kubi']+'''"/><path id=hana d="'''+P['hana']+'''"/><ellipse id=dot rx=17 ry=17 /></g></svg><div class=t id=t></div><div id=end><b>はなみち</b><p>5.14<small>金</small>—5.16<small>日</small></p><i>架空の公演です（動きの練習）</i></div>
<script>
const $=i=>document.getElementById(i),K='#1B1714',W='#F2F0EA',R='#D9481F',cl=x=>Math.max(0,Math.min(1,x)),out=x=>1-Math.pow(1-cl(x),3),back=x=>{x=cl(x);const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
/* 客席の頭：道の下に2列。S3は1席だけ空いている */
function heads(x0,x1,skip){let h='';for(let r=0;r<10;r++)for(let i=Math.floor(x0/46)-1;i<x1/46+1;i++){const x=i*46+(r%2)*23,y=226+r*44;if(skip!=null&&r==0&&i==skip)continue;h+=`<path d="M${x-19} ${y+60}v-20a14 14 0 0 1 14 -14h10a14 14 0 0 1 14 14v20z M${x-13} ${y+11}a13 13 0 1 0 26 0a13 13 0 1 0 -26 0z"/>`}return h}
const S=[{a:0,b:3.6,bg:W,line:R,dot:K,head:K,tx:K,t:'客席の中に、<br>道がある。',s:3.1,x0:1500,v:-92,cy:1210,ax:.66},
{a:3.6,b:7.6,bg:K,line:R,dot:W,head:'#4A433D',tx:W,t:'歩けるのは、<br>役だけ。',s:1.35,x0:2600,v:-92,cy:1290,ax:.86},
{a:7.6,b:11.4,bg:R,line:W,dot:K,head:K,tx:W,t:'その夜、<br>客が歩いた。',s:4.6,x0:1215,v:-46,cy:1130,ax:.62,skip:26}];
function draw(t){const s=S.find(q=>t<q.b);let sc,tx,ty,dx,dy,rx=17,ry=17,L=130;const vis=(i,v)=>$(i).style.display=v?'':'none';
 if(s){const u=t-s.a,b=(u*2)%1,h=Math.sin(b*Math.PI)*9;dx=s.x0+s.v*(Math.floor(u*2)+out(b))/2;/* 1歩0.5秒＝120BPM */dy=L-h;const q=b<.12?1-b/.12:0;rx=17*(1+.1*q);ry=17*(1-.12*q);dy+=17*.12*q;
  const cam=s.x0+s.v*u;sc=s.s*(1+.02*u);tx=1080*s.ax-cam*sc;ty=s.cy-150*sc;document.body.style.background=s.bg;$('line').setAttribute('fill',s.line);$('dot').setAttribute('fill',s.dot);$('heads').setAttribute('fill',s.head);$('heads').innerHTML=heads(-tx/sc,(1080-tx)/sc,s.skip);
  $('t').innerHTML=s.t;$('t').style.color=s.tx;vis('t',1);vis('bar',0);vis('kubi',0);vis('hana',0);vis('heads',1);$('end').style.opacity=0}
 else{const u=t-11.4;sc=2.5;tx=90;ty=560;document.body.style.background=W;$('line').setAttribute('fill',R);$('dot').setAttribute('fill',R);vis('t',0);vis('heads',0);
  if(u<1){const b=(u*2)%1;dx=338-52*(Math.floor(u*2)+out(b));dy=L-Math.sin(b*Math.PI)*9}else{const j=cl((u-1)/.5);dx=234+(179.5-234)*j;dy=L+(17-L)*j-Math.sin(j*Math.PI)*46;if(u>1.5){const q=cl((u-1.5)/.18),k=Math.sin(q*Math.PI);rx=17*(1+.16*k);ry=17*(1-.16*k);dy=17+17*.16*k}}
  const drop=(i,a)=>{vis(i,u>=a);$(i).setAttribute('transform',`translate(0 ${-70*(1-back((u-a)/.28))})`)};vis('bar',u>=1.5);$('bar').setAttribute('fill',R);drop('kubi',2);drop('hana',2.5);$('kubi').setAttribute('fill',K);$('hana').setAttribute('fill',K);$('end').style.opacity=cl((u-3)/.15);$('end').style.color=K}
 $('w').setAttribute('transform',`translate(${tx} ${ty}) scale(${sc})`);const d=$('dot');d.setAttribute('cx',dx);d.setAttribute('cy',dy);d.setAttribute('rx',rx);d.setAttribute('ry',ry)}
</script>''')
# 音：足音（木の低い音、120BPM）と柝。最後は無音
import numpy as np,wave
sr=44100;a=np.zeros(int(21*sr));rng=np.random.default_rng(3)
def hit(t,fs,dec,amp):
    n=int(.5*sr);x=np.arange(n)/sr;y=sum(np.sin(2*np.pi*f*x+i)*np.exp(-x*dec*(1+.5*i)) for i,f in enumerate(fs))/len(fs)+rng.normal(size=n)*np.exp(-x*400)*.25;i=int(t*sr);a[i:i+n]+=y*amp
for q,b in((0,3.6),(3.6,7.6),(7.6,11.4),(11.4,12.4)):
    k=0
    while q+k*.5+.001<b:hit(q+k*.5+.0,(190,412,655),38,.35);k+=1
for t,m in((12.9,.75),(13.4,.75),(13.9,.95)):hit(t,(1180,2340,3510),22,m)
a=np.clip(a/abs(a).max()*.8,-1,1);w=wave.open('a.wav','wb');w.setparams((1,2,sr,0,'NONE',''));w.writeframes((a*32767).astype('<i2').tobytes())
