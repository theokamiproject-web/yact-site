# 母の後ろ姿を距離関数で作り、明るさの図（0〜1）にする
import numpy as np
from PIL import Image,ImageFilter
def ell(p,c,r):
    q=(p-np.array(c,'f4'))/np.array(r,'f4');k=np.linalg.norm(q,axis=-1);return (k-1)*min(r)
def cap(p,a,b,r):
    a=np.array(a,'f4');b=np.array(b,'f4');pa=p-a;ba=b-a
    h=np.clip((pa@ba)/(ba@ba),0,1)[...,None];return np.linalg.norm(pa-h*ba,axis=-1)-r
def sm(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def rot(p,c,ang,ax):
    c=np.array(c,'f4');q=p-c;s,co=np.sin(ang),np.cos(ang);x,y,z=q[...,0],q[...,1],q[...,2]
    if ax=='y':q=np.stack([co*x+s*z,y,-s*x+co*z],-1)
    elif ax=='x':q=np.stack([x,co*y-s*z,s*y+co*z],-1)
    else:q=np.stack([co*x-s*y,s*x+co*y,z],-1)
    return q
HC=(-.02,1.52,-.06)
def headspace(p): return rot(rot(rot(p,HC,.10,'z')+np.array(HC,'f4'),HC,-.42,'y')+np.array(HC,'f4'),HC,-.16,'x')
def parts(p):
    q=headspace(p)
    hair=ell(q,(0,.05,.02),(.355,.42,.40))
    bun=ell(q,(.0,-.03,.46),(.19,.18,.15))
    hair=sm(hair,bun,.05)
    face=ell(q,(0,-.10,-.10),(.29,.40,.33))
    ear=np.minimum(ell(q,(-.335,-.10,-.02),(.045,.105,.065)),ell(q,(.335,-.10,-.02),(.045,.105,.065)))
    neck=cap(p,(0,1.32,-.03),(0,.86,.0),.15)
    skin=sm(sm(face,neck,.10),ear,.03)
    sh=cap(p,(-.52,.64,0),(.52,.64,0),.19)
    trap=cap(p,(0,.86,0),(0,.68,.02),.15)
    tor=sm(ell(p,(0,.12,0),(.60,.80,.32)),ell(p,(0,-1.05,0),(.66,.85,.36)),.30)
    cloth=sm(sm(sh,trap,.24),tor,.22)
    cloth=sm(cloth,cap(p,(-.60,.60,0),(-.80,-.30,-.12),.155),.12)
    cloth=sm(cloth,cap(p,(.60,.60,0),(.80,-.30,-.12),.155),.12)
    collar=np.abs(cap(p,(0,1.0,-.02),(0,.8,-.01),.195))-.022
    collar=np.maximum(collar,np.abs(p[...,1]-.86+.12*p[...,2])-.075)
    cloth=np.minimum(cloth,collar)
    return hair,skin,cloth
def noise(sh,cell,seed):
    r=np.random.default_rng(seed);h,w=sh
    a=Image.fromarray((r.random((h//cell+3,w//cell+3))*255).astype('u1')).resize((w,h),Image.BICUBIC);return np.asarray(a,'f4')/255-.5
def tone(W,H,cx,cy,sc):
    # cx,cy：原点の画素、sc：1単位の画素
    x,y=np.meshgrid((np.arange(W)-cx)/sc,(cy-np.arange(H))/sc);x=x.astype('f4');y=y.astype('f4')
    z=np.full_like(x,1.2);P=np.stack([x,y,z],-1);hit=np.zeros_like(x,bool)
    act=np.ones_like(x,bool)
    for i in range(48):
        idx=np.nonzero(act);d=np.minimum.reduce(parts(P[idx]))
        P[idx[0],idx[1],2]-=d*.85
        h=d<.004;hit[idx[0][h],idx[1][h]]=True
        gone=P[idx[0],idx[1],2]<-1.0
        act[idx[0][h|gone],idx[1][h|gone]]=False
        if not act.any():break
    out=np.zeros_like(x);ids=np.nonzero(hit);p=P[ids]
    e=.006;N=np.stack([np.minimum.reduce(parts(p+np.eye(3,dtype='f4')[k]*e))-np.minimum.reduce(parts(p-np.eye(3,dtype='f4')[k]*e)) for k in range(3)],-1)
    N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9
    ha,sk,cl=parts(p);m=np.argmin(np.stack([ha,sk,cl]),0)
    L=np.array([-.72,.52,.46]);L/=np.linalg.norm(L);nl=np.clip(N@L,0,1)
    # 影：光の側へ進み、さえぎる物を見る
    s=np.ones(len(p),'f4');t=np.full(len(p),.05,'f4')
    for i in range(14):
        d=np.minimum.reduce(parts(p+L.astype('f4')*t[:,None]));s=np.minimum(s,np.clip(10*d/t,0,1));t+=np.clip(d,.03,.14)
    rim=np.clip(1-N[:,2],0,1)**2.2*np.clip(-N[:,0]*.8+N[:,1]*.5+.25,0,1)
    lam=nl*(.25+.75*s)
    q=headspace(p)
    # 髪：束ねたお団子へ向かう筋
    B=np.array([0,-.03,.46]);v=q-B;ang=np.arctan2(v[:,1],v[:,0]);rr=np.linalg.norm(v[:,:2],axis=1)
    inb=np.linalg.norm(v/np.array([.2,.19,.16]),axis=1)<1.12
    st=np.where(inb,np.sin(ang*2+rr*70)*.5+np.sin(ang*5+rr*120)*.3,np.sin(ang*46+np.sin(rr*9)*2)*.45+np.sin(ang*97+1)*.35+np.sin(ang*23)*.3)
    gl=np.clip(N@np.array([-.45,.62,.64]),0,1)**5
    vhair=(.10+.42*lam+.55*gl)*(.62+.55*st)+.5*rim
    vskin=.10+.98*lam+.35*rim
    # 布：しわとエプロンのひも
    X,Y=p[:,0],p[:,1]
    fold=np.sin(X*9+np.sin(Y*5)*1.6+Y*4)*.5+np.sin(X*21-Y*9+np.sin(Y*7))*.25
    vcl=(.05+.62*lam)*(1+.32*fold*np.clip((.78-Y)/.35,0,1))+.4*rim
    def strap(x0,y0,x1,y1,w):
        ax,ay=x1-x0,y1-y0;h=np.clip(((X-x0)*ax+(Y-y0)*ay)/(ax*ax+ay*ay),0,1);return np.hypot(X-x0-h*ax,Y-y0-h*ay)-w
    sa=np.minimum(strap(-.36,.90,.50,-.46,.05),strap(.36,.90,-.50,-.46,.05))
    sa=np.minimum(sa,np.abs(Y+.47+.05*X*X)-.05)
    bow=lambda x0,y0,a,b,g:(lambda u,w:np.hypot(u/a,w/b)*min(a,b)-min(a,b))((X-x0)*np.cos(g)+(Y-y0)*np.sin(g),-(X-x0)*np.sin(g)+(Y-y0)*np.cos(g))
    sa=np.minimum.reduce([sa,bow(-.17,-.49,.17,.085,.45),bow(.17,-.49,.17,.085,-.45),strap(-.02,-.47,-.13,-.85,.04),strap(.02,-.47,.12,-.80,.04)])
    kn=np.minimum(np.hypot(X,Y+.46)-.05,np.minimum(np.abs(bow(-.17,-.49,.17,.085,.45)),np.abs(bow(.17,-.49,.17,.085,-.45)))-.009)
    edge=(sa>0)&(sa<.028)
    vcl=np.where(sa<=0,.16+1.0*lam+.2*rim,np.where(edge,vcl*.12,vcl))
    vcl=np.where((kn<0)&(np.hypot(X,Y+.46)>.05),vcl*.12,vcl)
    vcl=np.where((np.abs(np.hypot(X,Y+.46)-.05)<.012),vcl*.25,vcl)
    out[ids]=np.choose(m,[vhair,vskin,vcl])
    mat=np.full(x.shape,-1);mat[ids]=m
    return np.clip(out,0,1),mat
if __name__=='__main__':
    t,m=tone(432,606,268,424,176);Image.fromarray((t*255).astype('u1')).resize((864,1212)).save('tone.png')
