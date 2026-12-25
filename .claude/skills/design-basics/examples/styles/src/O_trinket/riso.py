import subprocess,numpy as np,json
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
INK=(np.array([0,104,92]),np.array([255,98,78]));PAPER=np.array([238,241,235])
JS='''const {chromium}=require('playwright');const fs=require('fs');(async()=>{const a=JSON.parse(fs.readFileSync('_j.json'));const b=await chromium.launch();
for(let i=0;i<2;i++){const p=await b.newPage({viewport:{width:a.w,height:a.h},deviceScaleFactor:a.s});fs.writeFileSync('_p.html','<style>@font-face{font-family:Dela;src:url(fonts/t.ttf)}body{margin:0}</style>'+a.o[i]);await p.goto('file://'+process.cwd()+'/_p.html');await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'_pl'+i+'.png'});await p.close()}await b.close()})()'''
def dots(cov,cell,ang):
    h,w=cov.shape;y,x=np.mgrid[0:h,0:w].astype('f4');a=np.deg2rad(ang)
    u=(x*np.cos(a)+y*np.sin(a))/cell*2*np.pi;v=(-x*np.sin(a)+y*np.cos(a))/cell*2*np.pi
    t=(np.cos(u)+np.cos(v)+2)/4
    # 閾値を濃さの割合に合わせる
    q=np.quantile(t[:600,:600],np.linspace(0,1,101))
    th=np.interp(1-cov,np.linspace(0,1,101),q)
    out=np.clip((t-th)*cell*.9+.5,0,1)
    return np.where(cov>.97,1,np.where(cov<.03,0,out))
def make(o,w,h,s,out,shift=(2.2,-1.6),cell=5.2,seed=7,paper=PAPER,bleedfix=False):
    json.dump(dict(o=o,w=w,h=h,s=s),open('_j.json','w'));open('_r.js','w').write(JS);subprocess.run(['node','_r.js'],check=True)
    rng=np.random.default_rng(seed);res=None
    for i in(0,1):
        c=1-np.asarray(Image.open(f'_pl{i}.png').convert('L'),'f4')/255
        H,W=c.shape
        if i==1:
            sx,sy=round(shift[0]*s/1.6),round(shift[1]*s/1.6);c=np.roll(np.roll(c,sx,1),sy,0)
            if sy<0:c[sy:]=c[sy-1]
            if sx>0:c[:,:sx]=c[:,sx:sx+1]
        c=dots(c,cell*s/1.6*1.25,[45,75][i])
        n=Image.fromarray((rng.random((H//2+1,W//2+1))*255).astype('u1')).filter(ImageFilter.GaussianBlur(.7)).resize((W,H),Image.BICUBIC)
        n=(np.asarray(n,'f4')/255-.5)
        big=Image.fromarray((rng.random((H//90+2,W//90+2))*255).astype('u1')).resize((W,H),Image.BICUBIC);big=np.asarray(big,'f4')/255-.5
        dens=np.clip(.955+n*.42+big*.07,0,1);dens[n<-.27]*=.45
        T=1-(c*dens)[...,None]*(1-INK[i]/255)
        res=T if res is None else res*T
    img=(res*paper).clip(0,255).astype('u1');Image.fromarray(img).save(out)
