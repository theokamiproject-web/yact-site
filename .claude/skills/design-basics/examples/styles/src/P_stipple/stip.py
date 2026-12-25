import numpy as np
from scipy.spatial import cKDTree
from model import tone,noise
PM=6 # 1mmあたりの画素
W,H=216*PM,303*PM
def field():
    t,m=tone(W,H,130*PM,203*PM,86*PM)
    y,x=np.mgrid[0:H,0:W]/PM
    n=.6*noise((H,W),130,3)+.3*noise((H,W),14,4)
    f=np.clip((268+n*30-y)/52,0,1)**1.3            # 下へ消える
    g=np.clip((214+n*30-x)/56,0,1)                  # 右へ消える
    return np.clip(t,0,1)**1.3*f*g,m
def stipple(t,N,it,seed=1):
    r=np.random.default_rng(seed);ys,xs=np.nonzero(t>.012);w=t[ys,xs]
    P=np.stack([xs,ys],1).astype('f4');pick=r.choice(len(w),N,replace=False,p=w/w.sum());c=P[pick]+r.random((N,2))
    for i in range(it):
        _,k=cKDTree(c).query(P,workers=-1);s=np.bincount(k,w,N);ok=s>0
        for a in(0,1): c[ok,a]=(np.bincount(k,w*P[:,a],N)[ok]/s[ok])
    return c/PM
if __name__=='__main__':
    t,m=field();N=52000;c=stipple(t,N,16)
    r=np.random.default_rng(5)
    v=t[np.clip((c[:,1]*PM).astype(int),0,H-1),np.clip((c[:,0]*PM).astype(int),0,W-1)]
    R0=np.sqrt(.66*t.sum()/PM**2/(N*np.pi));print('R0',R0);rad=R0*(.88+.2*v)+r.normal(0,.008,N)
    # 右下へ散る：端ほど大きく動かす
    d=np.clip((c[:,0]-165)/50,0,1)**2+np.clip((c[:,1]-228)/40,0,1)**2
    far=r.random(N)<d*.55;q=r.exponential(1,N)*far
    c[:,0]+=q*d*r.normal(9,7,N);c[:,1]+=q*d*r.normal(-2,8,N)
    np.save('dots.npy',np.column_stack([c,np.clip(rad,.1,.4)]));print(len(c))
