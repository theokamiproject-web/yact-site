#!/usr/bin/env python3
"""平らに塗った自作の絵を、刺繍・ドット絵・ボクセル（積み木）の見た目に変える。画像生成AIは使わず、計算で描く
使う: python3 craft_look.py 入力.png 出力.png --look 刺繍|ドット|ボクセル [--grid 40] [--colors 6] [--bg '#dfe6e2'] [--depth 5] [--size 1600]
入力: 背景が透明のPNG。色は6色くらいまでの平塗り。グラデーションと写真は不可（色の境目が砕ける）
--paint 'x,y,横,縦,#色;…' ドット・ボクセルで崩れた目や口をマス単位で塗り直す（左上が0,0）
--grid ドット・ボクセルの横のマス数 / --colors 使う色数 / --depth ボクセルの奥行き（マス）/ --bg 地の色（none で透明。刺繍は布目が付く）
"""
import sys,math,cv2,numpy as np
A=sys.argv;opt=lambda k,d:A[A.index('--'+k)+1] if '--'+k in A else d
hexc=lambda h:np.array([int(h[i:i+2],16) for i in(5,3,1)],float)   # BGR
def load(p,size):
    a=cv2.imread(p,cv2.IMREAD_UNCHANGED)
    if a is None or a.ndim<3 or a.shape[2]<4: sys.exit('背景が透明のPNGを渡す')
    ys,xs=np.where(a[...,3]>128)
    if not len(ys): sys.exit('絵が空')
    a=a[ys.min():ys.max()+1,xs.min():xs.max()+1];k=size*.84/max(a.shape[:2])
    a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC);return a[...,:3].astype(np.float32),a[...,3]>128
def palette(rgb,m,n):
    """面積の大きい順に色を拾う。境目の混ざった色は拾わない"""
    er=cv2.erode(m.astype(np.uint8),np.ones((3,3)));p=rgb[er>0];q,c=np.unique((p//8).astype(int),axis=0,return_counts=True);pal=[]
    for i in np.argsort(-c):
        v=p[((p//8).astype(int)==q[i]).all(1)].mean(0)
        if all(np.linalg.norm(v-w)>40 for w in pal): pal.append(v)
        if len(pal)==n or c[i]<c.sum()*.002: break
    pal=np.array(pal);d=np.linalg.norm(rgb[:,:,None]-pal[None,None],axis=3);return pal,np.where(m,d.argmin(2),-1)
def stitch(rgb,m,n,size,bg):
    rng=np.random.default_rng(3);pal,lab=palette(rgb,m,n);H,W=lab.shape;S=size;oy,ox=(S-H)//2,(S-W)//2;L=np.full((S,S),-1);L[oy:oy+H,ox:ox+W]=lab
    if bg=='none': im=np.zeros((S,S,3),np.float32)
    else:      # 布目：縦糸と横糸が2pxずつ交互
        y,x=np.mgrid[:S,:S];im=hexc(bg)[None,None]*(1+.05*np.sin(x*math.pi/3)*np.where((y//6)%2,1,-1)+.035*np.sin(y*math.pi/3)+rng.normal(0,.018,(S,S)))[...,None];im=im.astype(np.float32)
        sh=cv2.GaussianBlur(np.roll((L>=0).astype(np.float32),(9,7),(0,1)),(0,0),7)[...,None];im*=1-.42*sh
    sp,ln,hv=4,34,5;done=np.zeros((S,S),np.uint8)
    def thread(p,q,c,w):
        k=1+rng.normal(0,.05);a=math.atan2(q[1]-p[1],q[0]-p[0]);k*=1+.10*math.cos(2*(a+math.pi/4));f=lambda z:tuple(int(round(v*16)) for v in z)
        base=c*k+(6 if c.mean()<90 else 0);cv2.line(im,f((p[0]+.9,p[1]+1.2)),f((q[0]+.9,q[1]+1.2)),(base*.62).tolist(),w,cv2.LINE_AA,4);cv2.line(im,f(p),f(q),np.minimum(255,base).tolist(),w-1,cv2.LINE_AA,4)
        g=lambda t:(p[0]+(q[0]-p[0])*t-.6,p[1]+(q[1]-p[1])*t-.6);cv2.line(im,f(g(.25)),f(g(.75)),np.minimum(255,base*1.12+16).tolist(),1,cv2.LINE_AA,4);cv2.line(done,f(p),f(q),255,w,cv2.LINE_8,4)
    for i,c in enumerate(pal):   # 面：色ごとに向きを変えた平行の糸
        mk=(L==i).astype(np.uint8)
        if not mk.any(): continue
        im[mk>0]=c*.7;ang=math.radians((18,-34,62,-72,0,40,-10,80)[i%8]);u=np.array([math.cos(ang),math.sin(ang)]);v=np.array([-u[1],u[0]]);r=int(S*.75)
        for j,t in enumerate(range(-r,r,sp)):
            s=np.arange(-r,r,2.);P=S/2+u[None]*s[:,None]+v[None]*t;xi=P.round().astype(int);ok=((xi>=0)&(xi<S)).all(1);on=np.zeros(len(s),bool);on[ok]=mk[xi[ok,1],xi[ok,0]]>0
            e=np.flatnonzero(np.diff(np.r_[0,on.astype(int),0]))
            for a,b in zip(e[::2],e[1::2]):
                k0=s[a];k1=s[b-1];cut=[k0]+[z for z in np.arange(math.floor(k0/ln)*ln+(j%4)*ln/4,k1,ln) if k0+7<z<k1-7]+[k1]
                for x0,x1 in zip(cut,cut[1:]): thread(S/2+u*x0+v*t,S/2+u*x1+v*t,c,hv)
    for i,c in enumerate(pal):   # 縁：輪郭に直角の細かい糸（サテン）
        mk=(L==i).astype(np.uint8);cs,_=cv2.findContours(cv2.medianBlur(mk,7),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        for k in cs:
            k=k[:,0].astype(float);nn=len(k)
            if nn<60: continue
            g=np.vstack([k[-9:],k,k[:9]]);ker=np.ones(9)/9;sm=np.stack([np.convolve(g[:,d],ker,'same') for d in(0,1)],1)[9:-9]
            tg=np.roll(sm,-6,0)-np.roll(sm,6,0);tg/=np.linalg.norm(tg,axis=1,keepdims=True)+1e-6;no=np.stack([-tg[:,1],tg[:,0]],1);ww=8
            for a in range(0,nn,3): thread(sm[a]-no[a]*ww*.35,sm[a]+no[a]*ww*1.05,c,4)
    return im,np.where((L>=0)|(done>0),255,0)
def cells(rgb,m,n,g):
    """マスごとに、いちばん多い色を採る（平均にすると境目が濁る）"""
    pal,lab=palette(rgb,m,n);H,W=lab.shape;s=W/g;h=math.ceil(H/s);C=np.full((h,g),-1)
    for y in range(h):
        for x in range(g):
            b=lab[int(y*s):max(int(y*s)+1,int((y+1)*s)),int(x*s):int((x+1)*s)].ravel();on=b[b>=0]
            if len(on)*2>=len(b) and len(on): C[y,x]=np.bincount(on).argmax()
    for q in filter(None,opt('paint','').split(';')):     # 目・口など小さい所を、マスで塗り直す
        x,y,w,hh,c=q.split(',');x,y,w,hh=map(int,(x,y,w,hh));pal=np.vstack([pal,hexc(c)]);C[y:y+hh,x:x+w]=len(pal)-1
    return pal,C
def dot(rgb,m,n,size,bg,g):
    pal,C=cells(rgb,m,n,g);h,w=C.shape;p=int(size*.84//max(h,w));im=np.zeros((size,size,3),np.float32);al=np.zeros((size,size),np.uint8)
    if bg!='none': im[:]=hexc(bg)
    oy,ox=(size-h*p)//2,(size-w*p)//2
    for y,x in zip(*np.where(C>=0)): im[oy+y*p:oy+y*p+p,ox+x*p:ox+x*p+p]=pal[C[y,x]];al[oy+y*p:oy+y*p+p,ox+x*p:ox+x*p+p]=255
    print(f'{w}×{h}マス、1マス{p}px');return im,al
def voxel(rgb,m,n,size,bg,g,D):
    """正面の絵に厚みをつけ、右上から見下ろす。奥→手前、下→上、左→右の順に描く"""
    pal,C=cells(rgb,m,n,g);h,w=C.shape;ex,ey=.46,-.40;p=size*.84/max(w+D*ex,h-D*ey);im=np.zeros((size,size,3),np.float32);al=np.zeros((size,size),np.uint8)
    if bg!='none': im[:]=hexc(bg)
    ox=(size-(w+D*ex)*p)/2;oy=(size-(h-D*ey)*p)/2-D*ey*p;P=lambda x,y,z:(ox+(x+z*ex)*p,oy+(y+z*ey)*p)
    def face(q,c):
        a=np.array([[int(round(v*16)) for v in k] for k in q]);cv2.fillPoly(im,[a],np.clip(c,0,255).tolist(),cv2.LINE_AA,4);cv2.polylines(im,[a],True,np.clip(c*.86,0,255).tolist(),1,cv2.LINE_AA,4);cv2.fillPoly(al,[a],255,cv2.LINE_8,4)
    on=lambda y,x:0<=y<h and 0<=x<w and C[y,x]>=0
    if bg!='none':   # 足元の影
        sh=np.zeros((size,size),np.float32);xs=np.where(C>=0)[1];cv2.ellipse(sh,(int(ox+(xs.min()+xs.max()+D*ex)/2*p),int(oy+(h+.4)*p)),(int((xs.max()-xs.min())*p*.46),int(p*1.7)),0,0,360,1,-1,cv2.LINE_AA);im*=1-.28*cv2.GaussianBlur(sh,(0,0),p*.8)[...,None]
    for z in range(D-1,-1,-1):
        for y in range(h-1,-1,-1):
            for x in range(w):
                if C[y,x]<0: continue
                c=pal[C[y,x]]*(1+((x*7+y*13+z*5)%5-2)*.012)
                if not on(y-1,x): face([P(x,y,z),P(x+1,y,z),P(x+1,y,z+1),P(x,y,z+1)],c*.86+44)
                if not on(y,x+1): face([P(x+1,y,z),P(x+1,y,z+1),P(x+1,y+1,z+1),P(x+1,y+1,z)],c*.66)
                if z==0: face([P(x,y,0),P(x+1,y,0),P(x+1,y+1,0),P(x,y+1,0)],c)
    print(f'{w}×{h}×{D}、積み木{int((C>=0).sum())*D}個分');return im,al
def main():
    if len(A)<3 or '--look' not in A: return print(__doc__)
    size=int(opt('size',1600));k=opt('look','');n=int(opt('colors',6));bg=opt('bg','#dfe6e2');g=int(opt('grid',40));rgb,m=load(A[1],size)
    if k=='刺繍': im,al=stitch(rgb,m,n,size,bg)
    elif k=='ドット': im,al=dot(rgb,m,n,size,bg,g)
    elif k=='ボクセル': im,al=voxel(rgb,m,n,size,bg,g,int(opt('depth',5)))
    else: sys.exit('--look は 刺繍 / ドット / ボクセル')
    im=np.clip(im,0,255).astype(np.uint8);cv2.imwrite(A[2],np.dstack([im,al.astype(np.uint8)]) if bg=='none' else im);print(A[2])
if __name__=='__main__': main()
