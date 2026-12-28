// 画像に質感をかける（水・紙・縦溝ガラス・網点・CMYK網点・ディザ）。Paper Shaders（Apache-2.0）を使う
// 準備: 作業用フォルダで npm i @paper-design/shaders
// node texture_filter.cjs 入力.png 出力.png --fx fluted [--width 2480] [--frame 0] [--set size=.5 distortion=.6 colorShadow=#000]
//   --fx: water / paper / fluted / dots / cmyk / dither　 値の名前と範囲は references/texture-filter.md
//   --frame はミリ秒。水だけ変化する（連番で書き出せば動画になる）
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const FX={water:['waterFragmentShader',{colorBack:'#909090',colorHighlight:'#ffffff',highlights:.07,layering:.5,edges:.4,waves:.3,caustic:.1,size:1}],
paper:['paperTextureFragmentShader',{colorBack:'#ffffff',colorPaper:'#ffffff',colorShadow:'#b9b4a8',blending:1,distortion:.35,clip:0,angle:300,seed:4,roughness:.5,roughnessSize:.5,roughnessRows:0,fiber:.4,fiberSize:.5,folds:.5,foldSizeX:1,foldSizeY:1,foldOffsetX:0,foldOffsetY:0,wrinkles:.6,wrinkleSize:.65,crumples:0,crumpleCount:6,drops:.3}],
fluted:['flutedGlassFragmentShader',{colorBack:'#00000000',colorShadow:'#000000',colorHighlight:'#ffffff',shadows:.2,size:.5,angle:0,distortionShape:1,highlights:.1,shape:1,distortion:.5,shift:0,blur:0,edges:0,stretch:0,marginLeft:0,marginRight:0,marginTop:0,marginBottom:0,grainMixer:0,grainOverlay:0}],
dots:['halftoneDotsFragmentShader',{colorBack:'#f2f1e8',colorFront:'#1c1c1c',size:.35,radius:1.25,contrast:.5,originalColors:0,inverted:0,grainMixer:.15,grainOverlay:.1,grainSize:.5,grid:1,type:0}],
cmyk:['halftoneCmykFragmentShader',{colorBack:'#fbfaf5',colorC:'#00a0dc',colorM:'#e6007e',colorY:'#ffdc00',colorK:'#231f20',size:.15,contrast:1,softness:.4,grainSize:.5,grainMixer:0,grainOverlay:0,gridNoise:.1,floodC:0,floodM:0,floodY:0,floodK:0,gainC:.1,gainM:.1,gainY:.1,gainK:0,type:0}],
dither:['imageDitheringFragmentShader',{colorFront:'#f4efe2',colorBack:'#14181d',colorHighlight:'#f4efe2',type:4,pxSize:3,colorSteps:2,originalColors:0,inverted:0}]};
(async()=>{const a=process.argv.slice(2),[inp,out]=a,g=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1]},fx=g('fx','paper');if(!FX[fx])throw Error('fx: '+Object.keys(FX).join(' / '));
const P={...FX[fx][1]};const si=a.indexOf('--set');if(si>0)for(const x of a.slice(si+1)){if(x.startsWith('--'))break;const[k,...v]=x.split('=');if(!(k in P))throw Error(`${fx} に ${k} は無い。使える値: ${Object.keys(P).join(', ')}`);P[k]=v[0].startsWith('#')?v[0]:+v[0]}
const root=path.dirname(require.resolve('@paper-design/shaders',{paths:[process.cwd()]}));
const T={'.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u=='/'){r.setHeader('content-type','text/html');return r.end('<body style="margin:0"><div id=m></div>')}const f=u=='/in'?inp:path.join(root,path.normalize(u));fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[path.extname(f).toLowerCase()]||'application/octet-stream');r.end(d)})});
await new Promise(k=>s.listen(0,'127.0.0.1',k));const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('頁のエラー',e.message));await p.goto(`http://127.0.0.1:${s.address().port}/`);
const r=await p.evaluate(async({n,P,W,F})=>{const M=await import('/index.js');const load=async u=>{const i=new Image();i.src=u;await i.decode();return i};const im=await load('/in');const w=W||im.naturalWidth,h=Math.round(w*im.naturalHeight/im.naturalWidth);const d=document.getElementById('m');d.style.cssText=`width:${w}px;height:${h}px`;
 const U={u_image:im,u_isImage:true,u_fit:2,u_scale:1,u_rotation:0,u_offsetX:0,u_offsetY:0,u_originX:.5,u_originY:.5,u_worldWidth:0,u_worldHeight:0};for(const k in P)U['u_'+k]=/^color(?!Steps)/.test(k)?M.getShaderColorFromString(P[k]):/^(clip|originalColors|inverted)$/.test(k)?!!P[k]:P[k];
 const nt=M.getShaderNoiseTexture();if(nt){if(!nt.complete)await nt.decode();U.u_noiseTexture=nt}
 const m=new M.ShaderMount(d,M[n],U,{preserveDrawingBuffer:true},0,F,1,w*h*1.01,['u_image']);await new Promise(k=>setTimeout(k,900));m.setFrame(F);await new Promise(k=>setTimeout(k,300));const c=m.canvasElement;return{u:c.toDataURL('image/png'),w:c.width,h:c.height}},{n:FX[fx][0],P,W:+g('width',0),F:+g('frame',0)});
fs.writeFileSync(out,Buffer.from(r.u.split(',')[1],'base64'));console.log(`${out} ${r.w}x${r.h} ${fx}`);await b.close();s.close()})().catch(e=>{console.error('NG',e.message);process.exit(1)})
