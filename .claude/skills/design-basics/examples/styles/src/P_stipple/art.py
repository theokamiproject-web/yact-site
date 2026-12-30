import numpy as np,sys
from draw import draw
s=float(sys.argv[2]);d=np.load('dots.npy');A=(131.5,68.0);AR=1.6
d=d[np.hypot(d[:,0]-A[0],d[:,1]-A[1])>AR+.45]
if sys.argv[1]=='front':
    d=d[~((d[:,1]>256)&((d[:,0]>122)|(d[:,0]<100)))]
    d=d[d[:,1]<262]
    draw(d,s,'art_front.png',(*A,AR))
else:
    Z=22;O=(158,60);b=d.copy();b[:,0]=(d[:,0]-A[0])*Z+O[0];b[:,1]=(d[:,1]-A[1])*Z+O[1];b[:,2]=d[:,2]*Z
    k=np.clip((119-b[:,1])/55,0,1)**.7;b[:,2]*=k
    b=b[(b[:,2]>.6)&(b[:,0]>-9)&(b[:,0]<225)&(b[:,1]>-9)]
    draw(b,s,'art_back.png',(*O,AR*Z))
